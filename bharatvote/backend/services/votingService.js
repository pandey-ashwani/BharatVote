const crypto = require('crypto');
const mongoose = require('mongoose');
const Election = require('../models/Election');
const VoterProfile = require('../models/VoterProfile');
const Candidate = require('../models/Candidate');
const Nomination = require('../models/Nomination');
const VotingParticipation = require('../models/VotingParticipation');
const AnonymousBallot = require('../models/AnonymousBallot');
const { isTransactionSupported } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');
const { recordAuditLog } = require('./auditService');
const { getSocketIO } = require('./notificationService');

/**
 * Generates an opaque participation receipt code that verifies participation
 * without revealing or linking to any candidate selection.
 */
function generateReceiptCode() {
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `BV-RCPT-${datePart}-${random}`;
}

/**
 * Computes aggregate turnout for an election (and optionally a constituency).
 * Never exposes candidate-level counts.
 */
async function getTurnoutStats(electionId, constituencyId = null) {
  const election = await Election.findById(electionId).lean();
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const targetConstituencyIds = constituencyId
    ? [new mongoose.Types.ObjectId(constituencyId)]
    : election.constituencyIds;

  const [totalEligibleVoters, totalVotesCast] = await Promise.all([
    VoterProfile.countDocuments({
      constituencyId: { $in: targetConstituencyIds },
      verificationStatus: 'verified',
    }),
    VotingParticipation.countDocuments({
      electionId: election._id,
      ...(constituencyId ? { constituencyId } : {}),
    }),
  ]);

  const turnoutPercentage =
    totalEligibleVoters > 0
      ? Number(((totalVotesCast / totalEligibleVoters) * 100).toFixed(2))
      : 0;

  return {
    electionId: election._id,
    constituencyId: constituencyId || null,
    totalEligibleVoters,
    totalVotesCast,
    turnoutPercentage,
  };
}

/**
 * Casts an anonymous demo vote with strict server-side validation and atomic separation
 * between voter participation records and anonymous ballots.
 */
async function castDemoVote({ req, user, electionId, candidateId }) {
  if (user.role !== 'voter') {
    throw new ApiError(403, 'Only registered demo voters can cast a vote.');
  }

  const election = await Election.findById(electionId);
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const now = new Date();
  if (election.status !== 'active') {
    throw new ApiError(400, `Voting is not open. Election status is "${election.status}".`);
  }
  if (now < new Date(election.votingStartDate) || now > new Date(election.votingEndDate)) {
    throw new ApiError(400, 'Voting is outside the scheduled election window.');
  }

  const voterProfile = await VoterProfile.findOne({ userId: user._id });
  if (!voterProfile) {
    throw new ApiError(400, 'Please complete your voter profile before voting.');
  }
  if (voterProfile.verificationStatus !== 'verified') {
    throw new ApiError(403, 'Your voter profile is not verified for this demo election.');
  }

  const isConstituencyInElection = election.constituencyIds.some(
    (cid) => cid.toString() === voterProfile.constituencyId.toString()
  );
  if (!isConstituencyInElection) {
    throw new ApiError(
      403,
      'Your assigned constituency is not participating in this demo election.'
    );
  }

  const candidate = await Candidate.findById(candidateId);
  if (!candidate || candidate.verificationStatus !== 'verified') {
    throw new ApiError(404, 'Selected candidate is not verified or does not exist.');
  }

  const nomination = await Nomination.findOne({
    candidateId: candidate._id,
    electionId: election._id,
    constituencyId: voterProfile.constituencyId,
    status: 'approved',
  });

  if (!nomination) {
    throw new ApiError(
      400,
      'Selected candidate does not have an approved nomination in your constituency for this election.'
    );
  }

  // Server-side duplicate vote check
  const existingParticipation = await VotingParticipation.findOne({
    voterId: user._id,
    electionId: election._id,
  });
  if (existingParticipation) {
    throw new ApiError(409, 'You have already participated in this demo election.');
  }

  const receiptCode = generateReceiptCode();
  const ballotToken = crypto.randomBytes(24).toString('hex');

  if (isTransactionSupported()) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await VotingParticipation.create(
          [
            {
              voterId: user._id,
              voterProfileId: voterProfile._id,
              electionId: election._id,
              constituencyId: voterProfile.constituencyId,
              receiptCode,
              participatedAt: new Date(),
            },
          ],
          { session }
        );

        await AnonymousBallot.create(
          [
            {
              electionId: election._id,
              constituencyId: voterProfile.constituencyId,
              candidateId: candidate._id,
              ballotToken,
              castAt: new Date(),
            },
          ],
          { session }
        );
      });
    } catch (err) {
      if (err.code === 11000) {
        throw new ApiError(409, 'Duplicate vote blocked. You have already voted in this election.');
      }
      throw err;
    } finally {
      await session.endSession();
    }
  } else {
    // Atomic unique-index guard + compensating rollback for standalone MongoDB instances
    let participationDoc = null;
    try {
      participationDoc = await VotingParticipation.create({
        voterId: user._id,
        voterProfileId: voterProfile._id,
        electionId: election._id,
        constituencyId: voterProfile.constituencyId,
        receiptCode,
        participatedAt: new Date(),
      });

      await AnonymousBallot.create({
        electionId: election._id,
        constituencyId: voterProfile.constituencyId,
        candidateId: candidate._id,
        ballotToken,
        castAt: new Date(),
      });
    } catch (err) {
      if (participationDoc?._id) {
        await VotingParticipation.deleteOne({ _id: participationDoc._id }).catch(() => {});
      }
      if (err.code === 11000) {
        throw new ApiError(409, 'Duplicate vote blocked. You have already voted in this election.');
      }
      throw err;
    }
  }

  // Record non-identifying participation audit log
  await recordAuditLog({
    req,
    actor: user,
    action: 'DEMO_VOTE_PARTICIPATED',
    resourceType: 'Election',
    resourceId: election._id,
    details: {
      electionTitle: election.title,
      constituencyId: voterProfile.constituencyId.toString(),
      receiptCode,
      note: 'Participation recorded anonymously; candidate choice is unlinked.',
    },
  });

  // Broadcast live aggregate turnout update (no candidate vote totals!)
  const io = getSocketIO();
  if (io) {
    const [overallTurnout, constituencyTurnout] = await Promise.all([
      getTurnoutStats(election._id),
      getTurnoutStats(election._id, voterProfile.constituencyId),
    ]);
    io.emit('election:turnout_updated', {
      electionId: election._id.toString(),
      overallTurnout,
      constituencyTurnout,
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    receiptCode,
    participatedAt: new Date(),
    electionId: election._id,
    electionTitle: election.title,
    constituencyId: voterProfile.constituencyId,
    disclaimer:
      'Demo ballot recorded anonymously. Your identity is never linked to your selected candidate.',
  };
}

module.exports = {
  castDemoVote,
  getTurnoutStats,
};
