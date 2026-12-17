const mongoose = require('mongoose');
const Election = require('../models/Election');
const ElectionResult = require('../models/ElectionResult');
const AnonymousBallot = require('../models/AnonymousBallot');
const Nomination = require('../models/Nomination');
const VoterProfile = require('../models/VoterProfile');
const Constituency = require('../models/Constituency');
const { ApiError } = require('../middleware/errorHandler');
const { getTurnoutStats } = require('./votingService');

/**
 * Tally anonymous ballots for every constituency in an election and optionally publish them.
 */
async function computeAndPublishResults({ electionId, adminUserId, publish = true }) {
  const election = await Election.findById(electionId);
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  if (publish && election.status === 'active') {
    throw new ApiError(400, 'End the election before publishing results.');
  }

  const results = [];

  for (const constituencyId of election.constituencyIds) {
    const [eligibleCount, ballotsAgg, approvedNominations] = await Promise.all([
      VoterProfile.countDocuments({
        constituencyId,
        verificationStatus: 'verified',
      }),
      AnonymousBallot.aggregate([
        {
          $match: {
            electionId: new mongoose.Types.ObjectId(election._id),
            constituencyId: new mongoose.Types.ObjectId(constituencyId),
          },
        },
        {
          $group: {
            _id: '$candidateId',
            votesCount: { $sum: 1 },
          },
        },
      ]),
      Nomination.find({
        electionId: election._id,
        constituencyId,
        status: 'approved',
      })
        .populate({
          path: 'candidateId',
          select: 'fullName partyId',
          populate: { path: 'partyId', select: 'name shortName colorHex' },
        })
        .lean(),
    ]);

    const voteMap = new Map(ballotsAgg.map((b) => [b._id.toString(), b.votesCount]));
    const totalVotesCast = ballotsAgg.reduce((sum, item) => sum + item.votesCount, 0);

    const tallies = approvedNominations
      .filter((n) => n.candidateId)
      .map((nom) => {
        const cand = nom.candidateId;
        const party = cand.partyId;
        const votesCount = voteMap.get(cand._id.toString()) || 0;
        const voteSharePercentage =
          totalVotesCast > 0 ? Number(((votesCount / totalVotesCast) * 100).toFixed(2)) : 0;

        return {
          candidateId: cand._id,
          candidateName: cand.fullName,
          partyId: party?._id || null,
          partyName: party?.name || 'Independent',
          partyShortName: party?.shortName || 'IND',
          partyColor: party?.colorHex || '#142B4A',
          votesCount,
          voteSharePercentage,
          isWinner: false,
        };
      })
      .sort((a, b) => b.votesCount - a.votesCount);

    let winningCandidateId = null;
    if (tallies.length > 0 && totalVotesCast > 0) {
      tallies[0].isWinner = true;
      winningCandidateId = tallies[0].candidateId;
    }

    const turnoutPercentage =
      eligibleCount > 0 ? Number(((totalVotesCast / eligibleCount) * 100).toFixed(2)) : 0;

    const saved = await ElectionResult.findOneAndUpdate(
      { electionId: election._id, constituencyId },
      {
        totalEligibleVoters: eligibleCount,
        totalVotesCast,
        turnoutPercentage,
        candidateTallies: tallies,
        winningCandidateId,
        isPublished: publish,
        publishedBy: publish ? adminUserId : null,
        publishedAt: publish ? new Date() : null,
      },
      { upsert: true, new: true }
    )
      .populate('constituencyId', 'name code state district type')
      .populate('winningCandidateId', 'fullName photoUrl');

    results.push(saved);
  }

  if (publish) {
    election.status = 'results_published';
    election.resultsPublishedAt = new Date();
    await election.save();
  }

  return results;
}

/**
 * Returns results for an election respecting visibility rules:
 * - While active/upcoming, NEVER expose candidate tallies; return turnout-only stats if allowed.
 * - After results_published (or for admin preview when ended), return full tallies.
 */
async function getPublicElectionResults(electionId, { includeUnpublishedForAdmin = false } = {}) {
  const election = await Election.findById(electionId)
    .populate('constituencyIds', 'name code state district type')
    .lean();

  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const isPublished = election.status === 'results_published';

  if (!isPublished && !includeUnpublishedForAdmin) {
    if (!election.allowLiveTurnout) {
      return {
        election,
        isPublished: false,
        turnoutOnly: true,
        message: 'Results and live turnout are hidden until the election concludes.',
        overallTurnout: null,
        constituencyTurnouts: [],
        results: [],
      };
    }

    const overallTurnout = await getTurnoutStats(election._id);
    const constituencyTurnouts = await Promise.all(
      (election.constituencyIds || []).map(async (c) => {
        const stats = await getTurnoutStats(election._id, c._id);
        return {
          constituency: c,
          ...stats,
        };
      })
    );

    return {
      election,
      isPublished: false,
      turnoutOnly: true,
      message:
        election.status === 'active'
          ? 'Election in progress: only aggregate turnout statistics are visible. Candidate totals remain sealed.'
          : 'Results have not been published yet by the Election Commission.',
      overallTurnout,
      constituencyTurnouts,
      results: [],
    };
  }

  const results = await ElectionResult.find({ electionId: election._id })
    .populate('constituencyId', 'name code state district type')
    .populate('winningCandidateId', 'fullName photoUrl partyId')
    .lean();

  const totalEligibleVoters = results.reduce((sum, r) => sum + r.totalEligibleVoters, 0);
  const totalVotesCast = results.reduce((sum, r) => sum + r.totalVotesCast, 0);
  const overallTurnoutPercentage =
    totalEligibleVoters > 0
      ? Number(((totalVotesCast / totalEligibleVoters) * 100).toFixed(2))
      : 0;

  return {
    election,
    isPublished,
    turnoutOnly: false,
    overallTurnout: {
      totalEligibleVoters,
      totalVotesCast,
      turnoutPercentage: overallTurnoutPercentage,
    },
    results,
  };
}

/**
 * Generates an aggregated administrative report for an election.
 */
async function buildElectionReport(electionId) {
  const data = await getPublicElectionResults(electionId, { includeUnpublishedForAdmin: true });
  const constituenciesCount = data.election.constituencyIds?.length || 0;
  const totalNominations = await Nomination.countDocuments({ electionId });
  const approvedNominations = await Nomination.countDocuments({
    electionId,
    status: 'approved',
  });

  const csvRows = [
    [
      'Election',
      'Constituency',
      'State',
      'Candidate',
      'Party',
      'Votes',
      'Vote Share (%)',
      'Winner',
    ].join(','),
  ];

  for (const r of data.results) {
    const cName = r.constituencyId?.name || 'Unknown';
    const cState = r.constituencyId?.state || '';
    for (const t of r.candidateTallies || []) {
      csvRows.push(
        [
          `"${data.election.title.replace(/"/g, '""')}"`,
          `"${cName.replace(/"/g, '""')}"`,
          `"${cState.replace(/"/g, '""')}"`,
          `"${t.candidateName.replace(/"/g, '""')}"`,
          `"${t.partyShortName}"`,
          t.votesCount,
          t.voteSharePercentage,
          t.isWinner ? 'YES' : 'NO',
        ].join(',')
      );
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    disclaimer:
      'BharatVote Educational Demo Report — Simulated data only; not an official ECI document.',
    summary: {
      electionId: data.election._id,
      title: data.election.title,
      electionType: data.election.electionType,
      status: data.election.status,
      constituenciesCount,
      totalNominations,
      approvedNominations,
      ...data.overallTurnout,
    },
    constituencyResults: data.results,
    csv: csvRows.join('\n'),
  };
}

module.exports = {
  computeAndPublishResults,
  getPublicElectionResults,
  buildElectionReport,
};
