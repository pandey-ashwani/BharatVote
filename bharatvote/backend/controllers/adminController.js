const { z } = require('zod');
const User = require('../models/User');
const VoterProfile = require('../models/VoterProfile');
const Candidate = require('../models/Candidate');
const Nomination = require('../models/Nomination');
const Election = require('../models/Election');
const Constituency = require('../models/Constituency');
const VotingParticipation = require('../models/VotingParticipation');
const AuditLog = require('../models/AuditLog');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../services/auditService');
const { createAndEmitNotification, getSocketIO } = require('../services/notificationService');
const { getTurnoutStats } = require('../services/votingService');
const {
  computeAndPublishResults,
  buildElectionReport,
} = require('../services/resultService');

const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'pending']),
  suspensionReason: z.string().trim().optional().default(''),
  verificationStatus: z.enum(['pending', 'verified', 'rejected']).optional(),
  constituencyId: z.string().optional(),
});

const verifyCandidateSchema = z.object({
  verificationStatus: z.enum(['pending', 'verified', 'rejected']),
  verificationNotes: z.string().trim().optional().default(''),
  isFeatured: z.boolean().optional(),
  constituencyId: z.string().optional(),
});

const reviewNominationSchema = z.object({
  status: z.enum(['under_review', 'approved', 'rejected']),
  reviewRemarks: z.string().trim().optional().default(''),
  constituencyId: z.string().optional(),
});

const createNotificationSchema = z.object({
  audienceRole: z.enum(['all', 'voter', 'candidate', 'admin']).default('all'),
  title: z.string().trim().min(3),
  message: z.string().trim().min(5),
  type: z.enum(['election', 'nomination', 'result', 'security', 'announcement']).default('announcement'),
  relatedElectionId: z.string().optional().nullable(),
});

const getOverview = asyncHandler(async (_req, res) => {
  const [
    totalVoters,
    verifiedVoters,
    suspendedAccounts,
    totalCandidates,
    pendingCandidates,
    pendingNominations,
    totalElections,
    activeElections,
    totalConstituencies,
    totalVotesCast,
    recentLogs,
  ] = await Promise.all([
    User.countDocuments({ role: 'voter' }),
    VoterProfile.countDocuments({ verificationStatus: 'verified' }),
    User.countDocuments({ status: 'suspended' }),
    Candidate.countDocuments(),
    Candidate.countDocuments({ verificationStatus: 'pending' }),
    Nomination.countDocuments({ status: { $in: ['submitted', 'under_review'] } }),
    Election.countDocuments(),
    Election.countDocuments({ status: 'active' }),
    Constituency.countDocuments(),
    VotingParticipation.countDocuments(),
    AuditLog.find().sort({ createdAt: -1 }).limit(12).lean(),
  ]);

  res.json({
    success: true,
    data: {
      disclaimer:
        'BharatVote Election Commission Simulation Console — Educational demo platform only.',
      metrics: {
        totalVoters,
        verifiedVoters,
        suspendedAccounts,
        totalCandidates,
        pendingCandidates,
        pendingNominations,
        totalElections,
        activeElections,
        totalConstituencies,
        totalVotesCast,
      },
      recentLogs,
    },
  });
});

const listVoters = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const userFilter = { role: 'voter' };
  if (status) userFilter.status = status;
  if (search) {
    userFilter.$or = [
      { fullName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(userFilter).select('-passwordHash').sort({ createdAt: -1 }).lean();
  const profiles = await VoterProfile.find({
    userId: { $in: users.map((u) => u._id) },
  })
    .populate('constituencyId', 'name code state district')
    .lean();

  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
  const combined = users.map((u) => ({
    ...u,
    voterProfile: profileMap.get(u._id.toString()) || null,
  }));

  res.json({
    success: true,
    data: combined,
  });
});

const updateVoterAccount = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { status, suspensionReason, verificationStatus, constituencyId } = req.body;

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  user.status = status;
  user.suspensionReason = status === 'suspended' ? suspensionReason || 'Flagged by Admin' : '';
  await user.save();

  let profile = await VoterProfile.findOne({ userId: user._id });
  if (profile) {
    if (verificationStatus) {
      profile.verificationStatus = verificationStatus;
      profile.verifiedBy = req.user._id;
      profile.verifiedAt = new Date();
    }
    if (constituencyId) {
      const constituency = await Constituency.findById(constituencyId);
      if (!constituency) throw new ApiError(404, 'Constituency not found.');
      profile.constituencyId = constituency._id;
      profile.state = constituency.state;
      profile.district = constituency.district;
    }
    await profile.save();
    profile = await VoterProfile.findById(profile._id).populate('constituencyId');
  }

  await recordAuditLog({
    req,
    actor: req.user,
    action: status === 'suspended' ? 'ACCOUNT_SUSPENDED' : 'VOTER_ACCOUNT_UPDATED',
    resourceType: 'User',
    resourceId: user._id,
    details: { status, verificationStatus },
  });

  res.json({
    success: true,
    message: 'Voter account updated successfully.',
    data: { user, voterProfile: profile },
  });
});

const listAllCandidatesAdmin = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.query;
  const filter = {};
  if (verificationStatus) filter.verificationStatus = verificationStatus;

  const candidates = await Candidate.find(filter)
    .populate('userId', 'email status fullName')
    .populate('partyId', 'name shortName colorHex symbolName')
    .populate('constituencyId', 'name code state district')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: candidates,
  });
});

const verifyCandidate = asyncHandler(async (req, res) => {
  const { verificationStatus, verificationNotes, isFeatured, constituencyId } = req.body;
  const candidate = await Candidate.findById(req.params.id);
  if (!candidate) {
    throw new ApiError(404, 'Candidate not found.');
  }

  candidate.verificationStatus = verificationStatus;
  if (verificationNotes !== undefined) candidate.verificationNotes = verificationNotes;
  if (isFeatured !== undefined) candidate.isFeatured = isFeatured;
  if (constituencyId) candidate.constituencyId = constituencyId;
  await candidate.save();

  await createAndEmitNotification({
    userId: candidate.userId,
    audienceRole: 'candidate',
    title: `Candidate Verification: ${verificationStatus.toUpperCase()}`,
    message:
      verificationNotes ||
      `Your candidate application status has been updated to "${verificationStatus}".`,
    type: 'nomination',
  });

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'CANDIDATE_VERIFIED',
    resourceType: 'Candidate',
    resourceId: candidate._id,
    details: { verificationStatus },
  });

  res.json({
    success: true,
    message: `Candidate ${verificationStatus}.`,
    data: candidate,
  });
});

const listAllNominationsAdmin = asyncHandler(async (req, res) => {
  const { electionId, status } = req.query;
  const filter = {};
  if (electionId) filter.electionId = electionId;
  if (status) filter.status = status;

  const nominations = await Nomination.find(filter)
    .populate('candidateId', 'fullName photoUrl verificationStatus')
    .populate('electionId', 'title electionType status')
    .populate('constituencyId', 'name code state')
    .populate('partyId', 'name shortName colorHex')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: nominations,
  });
});

const reviewNomination = asyncHandler(async (req, res) => {
  const { status, reviewRemarks, constituencyId } = req.body;
  const nomination = await Nomination.findById(req.params.id).populate('candidateId electionId');
  if (!nomination) {
    throw new ApiError(404, 'Nomination not found.');
  }

  nomination.status = status;
  nomination.reviewRemarks = reviewRemarks || '';
  nomination.reviewedBy = req.user._id;
  nomination.reviewedAt = new Date();
  if (constituencyId) {
    nomination.constituencyId = constituencyId;
  }
  await nomination.save();

  // If approved, also mark candidate verified if still pending
  if (status === 'approved' && nomination.candidateId?.verificationStatus === 'pending') {
    await Candidate.findByIdAndUpdate(nomination.candidateId._id, {
      verificationStatus: 'verified',
      ...(constituencyId ? { constituencyId } : {}),
    });
  }

  if (nomination.candidateId?.userId) {
    await createAndEmitNotification({
      userId: nomination.candidateId.userId,
      audienceRole: 'candidate',
      title: `Nomination ${status.toUpperCase()}`,
      message: `Your nomination for "${nomination.electionId?.title}" was marked as ${status}.${
        reviewRemarks ? ` Remarks: ${reviewRemarks}` : ''
      }`,
      type: 'nomination',
      relatedElectionId: nomination.electionId?._id,
    });
  }

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'NOMINATION_REVIEWED',
    resourceType: 'Nomination',
    resourceId: nomination._id,
    details: { status, electionId: nomination.electionId?._id?.toString() },
  });

  res.json({
    success: true,
    message: `Nomination ${status}.`,
    data: nomination,
  });
});

const createElection = asyncHandler(async (req, res) => {
  const data = req.body;
  const election = await Election.create({
    ...data,
    nominationStartDate: new Date(data.nominationStartDate),
    nominationEndDate: new Date(data.nominationEndDate),
    votingStartDate: new Date(data.votingStartDate),
    votingEndDate: new Date(data.votingEndDate),
    createdBy: req.user._id,
  });

  await createAndEmitNotification({
    audienceRole: 'all',
    title: `New Demo Election Scheduled: ${election.title}`,
    message: `An educational ${election.electionType.replace('_', ' ')} simulation has been scheduled.`,
    type: 'election',
    relatedElectionId: election._id,
  });

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'ELECTION_CREATED',
    resourceType: 'Election',
    resourceId: election._id,
    details: { title: election.title, electionType: election.electionType },
  });

  res.status(201).json({
    success: true,
    message: 'Demo election created successfully.',
    data: election,
  });
});

const updateElection = asyncHandler(async (req, res) => {
  const election = await Election.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }
  res.json({
    success: true,
    message: 'Election updated.',
    data: election,
  });
});

const startElection = asyncHandler(async (req, res) => {
  const election = await Election.findById(req.params.id);
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }
  if (election.status === 'results_published') {
    throw new ApiError(400, 'Cannot restart an election whose results are already published.');
  }

  const now = new Date();
  if (new Date(election.votingStartDate) > now) {
    election.votingStartDate = now;
  }
  if (new Date(election.votingEndDate) <= now) {
    election.votingEndDate = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  }
  election.status = 'active';
  await election.save();

  await createAndEmitNotification({
    audienceRole: 'voter',
    title: `Voting Now Open: ${election.title}`,
    message: 'Demo polling booths are open! Open BharatVote to cast your anonymous demo ballot.',
    type: 'election',
    relatedElectionId: election._id,
  });

  const io = getSocketIO();
  if (io) {
    io.emit('election:status_changed', {
      electionId: election._id.toString(),
      status: 'active',
    });
  }

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'ELECTION_STARTED',
    resourceType: 'Election',
    resourceId: election._id,
    details: { title: election.title },
  });

  res.json({
    success: true,
    message: 'Election started and polling is now open.',
    data: election,
  });
});

const endElection = asyncHandler(async (req, res) => {
  const election = await Election.findById(req.params.id);
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }
  if (election.status === 'results_published') {
    throw new ApiError(400, 'Election has already ended and results are published.');
  }

  election.status = 'ended';
  election.votingEndDate = new Date();
  await election.save();

  const io = getSocketIO();
  if (io) {
    io.emit('election:status_changed', {
      electionId: election._id.toString(),
      status: 'ended',
    });
  }

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'ELECTION_ENDED',
    resourceType: 'Election',
    resourceId: election._id,
    details: { title: election.title },
  });

  res.json({
    success: true,
    message: 'Election ended. You can now tally and publish results.',
    data: election,
  });
});

const getLiveTurnoutMonitor = asyncHandler(async (req, res) => {
  const election = await Election.findById(req.params.id)
    .populate('constituencyIds', 'name code state district')
    .lean();

  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const overallTurnout = await getTurnoutStats(election._id);
  const constituencyTurnouts = await Promise.all(
    (election.constituencyIds || []).map(async (c) => ({
      constituency: c,
      ...(await getTurnoutStats(election._id, c._id)),
    }))
  );

  res.json({
    success: true,
    data: {
      election,
      overallTurnout,
      constituencyTurnouts,
    },
  });
});

const publishResults = asyncHandler(async (req, res) => {
  const results = await computeAndPublishResults({
    electionId: req.params.id,
    adminUserId: req.user._id,
    publish: true,
  });

  const election = await Election.findById(req.params.id).lean();

  await createAndEmitNotification({
    audienceRole: 'all',
    title: `Results Published: ${election.title}`,
    message: 'Official demo election results and constituency winners are now available.',
    type: 'result',
    relatedElectionId: election._id,
  });

  const io = getSocketIO();
  if (io) {
    io.emit('election:results_published', {
      electionId: election._id.toString(),
    });
  }

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'RESULTS_PUBLISHED',
    resourceType: 'Election',
    resourceId: election._id,
    details: { constituenciesCount: results.length },
  });

  res.json({
    success: true,
    message: 'Demo election results computed and published.',
    data: results,
  });
});

const getElectionReport = asyncHandler(async (req, res) => {
  const report = await buildElectionReport(req.params.id);

  if (req.query.format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="bharatvote-report-${req.params.id}.csv"`
    );
    return res.send(report.csv);
  }

  return res.json({
    success: true,
    data: report,
  });
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json({
    success: true,
    data: logs,
  });
});

const broadcastNotification = asyncHandler(async (req, res) => {
  const notification = await createAndEmitNotification(req.body);
  await recordAuditLog({
    req,
    actor: req.user,
    action: 'NOTIFICATION_BROADCAST',
    resourceType: 'Notification',
    resourceId: notification._id,
    details: { audienceRole: req.body.audienceRole, title: req.body.title },
  });

  res.status(201).json({
    success: true,
    message: 'Notification broadcast sent.',
    data: notification,
  });
});

module.exports = {
  updateUserStatusSchema,
  verifyCandidateSchema,
  reviewNominationSchema,
  createNotificationSchema,
  getOverview,
  listVoters,
  updateVoterAccount,
  listAllCandidatesAdmin,
  verifyCandidate,
  listAllNominationsAdmin,
  reviewNomination,
  createElection,
  updateElection,
  startElection,
  endElection,
  getLiveTurnoutMonitor,
  publishResults,
  getElectionReport,
  getAuditLogs,
  broadcastNotification,
};
