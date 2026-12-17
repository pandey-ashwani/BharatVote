const Election = require('../models/Election');
const { asyncHandler } = require('../middleware/errorHandler');
const { getPublicElectionResults } = require('../services/resultService');
const { getTurnoutStats } = require('../services/votingService');

const listResultsOverview = asyncHandler(async (_req, res) => {
  const elections = await Election.find({
    status: { $in: ['active', 'ended', 'results_published'] },
  })
    .populate('constituencyIds', 'name code state')
    .sort({ votingEndDate: -1 })
    .lean();

  const summaries = await Promise.all(
    elections.map(async (election) => {
      const turnout = await getTurnoutStats(election._id);
      return {
        election,
        isPublished: election.status === 'results_published',
        turnout,
      };
    })
  );

  res.json({
    success: true,
    data: summaries,
  });
});

const getElectionResults = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin' && req.query.preview === 'true';
  const payload = await getPublicElectionResults(req.params.electionId, {
    includeUnpublishedForAdmin: isAdmin,
  });

  res.json({
    success: true,
    data: payload,
  });
});

module.exports = {
  listResultsOverview,
  getElectionResults,
};
