const { z } = require('zod');
const Election = require('../models/Election');
const VoterProfile = require('../models/VoterProfile');
const Nomination = require('../models/Nomination');
const VotingParticipation = require('../models/VotingParticipation');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { castDemoVote } = require('../services/votingService');

const castVoteSchema = z.object({
  electionId: z.string().min(1, 'Election ID is required'),
  candidateId: z.string().min(1, 'Candidate ID is required'),
});

/**
 * Returns the ballot screen payload for an election:
 * voter's assigned constituency, eligibility, approved candidates, and participation status.
 */
const getVotingBallotInfo = asyncHandler(async (req, res) => {
  const { electionId } = req.params;
  const election = await Election.findById(electionId).lean();
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const voterProfile = await VoterProfile.findOne({ userId: req.user._id })
    .populate('constituencyId')
    .lean();

  if (!voterProfile) {
    throw new ApiError(400, 'Please complete your voter profile before entering the demo polling booth.');
  }

  const constituencyInElection = election.constituencyIds.some(
    (cid) => cid.toString() === voterProfile.constituencyId._id.toString()
  );

  const [existingParticipation, approvedNominations] = await Promise.all([
    VotingParticipation.findOne({
      voterId: req.user._id,
      electionId: election._id,
    })
      .select('receiptCode participatedAt constituencyId')
      .lean(),
    constituencyInElection
      ? Nomination.find({
          electionId: election._id,
          constituencyId: voterProfile.constituencyId._id,
          status: 'approved',
        })
          .populate({
            path: 'candidateId',
            populate: [
              { path: 'partyId', select: 'name shortName symbolName symbolIcon colorHex' },
              { path: 'constituencyId', select: 'name code state district' },
            ],
          })
          .lean()
      : [],
  ]);

  const candidates = approvedNominations
    .filter((n) => n.candidateId && n.candidateId.verificationStatus === 'verified')
    .map((n) => n.candidateId);

  const now = new Date();
  const isWithinWindow =
    election.status === 'active' &&
    now >= new Date(election.votingStartDate) &&
    now <= new Date(election.votingEndDate);

  res.json({
    success: true,
    data: {
      demoLabel: 'DEMO BALLOT — Educational Simulation Only (Not ECI / Not EVM)',
      election,
      constituency: voterProfile.constituencyId,
      voterVerificationStatus: voterProfile.verificationStatus,
      isConstituencyEligible: constituencyInElection,
      canVoteNow:
        Boolean(
          isWithinWindow &&
            constituencyInElection &&
            voterProfile.verificationStatus === 'verified' &&
            !existingParticipation
        ),
      participation: existingParticipation
        ? {
            hasVoted: true,
            receiptCode: existingParticipation.receiptCode,
            participatedAt: existingParticipation.participatedAt,
          }
        : { hasVoted: false },
      candidates,
    },
  });
});

const submitDemoVote = asyncHandler(async (req, res) => {
  const { electionId, candidateId } = req.body;
  const result = await castDemoVote({
    req,
    user: req.user,
    electionId,
    candidateId,
  });

  res.status(201).json({
    success: true,
    message: 'Your anonymous demo vote has been recorded.',
    data: result,
  });
});

module.exports = {
  castVoteSchema,
  getVotingBallotInfo,
  submitDemoVote,
};
