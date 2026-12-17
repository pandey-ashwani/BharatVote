const { z } = require('zod');
const Candidate = require('../models/Candidate');
const Constituency = require('../models/Constituency');
const PoliticalParty = require('../models/PoliticalParty');
const Nomination = require('../models/Nomination');
const Election = require('../models/Election');
const VotingParticipation = require('../models/VotingParticipation');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { uploadCandidateImage } = require('../config/cloudinary');
const { recordAuditLog } = require('../services/auditService');

const candidateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  partyId: z.string().min(1, 'Political party is required'),
  constituencyId: z.string().min(1, 'Constituency is required'),
  age: z.coerce.number().int().min(21).max(100).default(35),
  education: z.string().trim().max(200).optional().default('Graduate'),
  experience: z.string().trim().max(500).optional().default(''),
  biography: z.string().trim().min(10, 'Biography must be at least 10 characters').max(2000),
  photoUrl: z.string().trim().optional(),
  manifestoTitle: z.string().trim().max(200).optional().default('Vision for Inclusive Development'),
  manifestoSummary: z.string().trim().max(2000).optional().default(''),
  manifestoDocumentUrl: z.string().trim().optional().default(''),
  manifestoSections: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        summary: z.string().trim().min(1),
        keyPoints: z.array(z.string().trim()).default([]),
      })
    )
    .optional()
    .default([]),
  developmentPlans: z
    .array(
      z.object({
        sector: z.string().trim().min(1),
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        timeline: z.string().trim().optional().default('2026–2028'),
        estimatedImpact: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
});

const listCandidates = asyncHandler(async (req, res) => {
  const { constituencyId, partyId, electionId, search, featured, includePending } = req.query;

  const filter = {};
  if (includePending !== 'true' || req.user?.role !== 'admin') {
    filter.verificationStatus = 'verified';
  }
  if (constituencyId) filter.constituencyId = constituencyId;
  if (partyId) filter.partyId = partyId;
  if (featured === 'true') filter.isFeatured = true;
  if (search) {
    filter.$or = [
      { fullName: { $regex: search, $options: 'i' } },
      { manifestoTitle: { $regex: search, $options: 'i' } },
      { biography: { $regex: search, $options: 'i' } },
    ];
  }

  if (electionId) {
    const approvedNoms = await Nomination.find({
      electionId,
      status: 'approved',
      ...(constituencyId ? { constituencyId } : {}),
    })
      .select('candidateId')
      .lean();
    const candidateIds = approvedNoms.map((n) => n.candidateId);
    filter._id = { $in: candidateIds };
  }

  const candidates = await Candidate.find(filter)
    .populate('partyId', 'name shortName symbolName symbolIcon colorHex')
    .populate('constituencyId', 'name code state district type')
    .sort({ isFeatured: -1, fullName: 1 })
    .lean();

  res.json({
    success: true,
    data: candidates,
  });
});

const compareCandidates = asyncHandler(async (req, res) => {
  const idsParam = (req.query.ids || '').toString();
  const ids = idsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  if (ids.length < 2) {
    throw new ApiError(400, 'Please select at least 2 candidates to compare.');
  }

  const candidates = await Candidate.find({
    _id: { $in: ids },
    verificationStatus: 'verified',
  })
    .populate('partyId')
    .populate('constituencyId')
    .lean();

  res.json({
    success: true,
    data: candidates,
  });
});

const getCandidateById = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.id)
    .populate('partyId')
    .populate('constituencyId')
    .lean();

  if (!candidate) {
    throw new ApiError(404, 'Candidate not found.');
  }

  const nominations = await Nomination.find({ candidateId: candidate._id })
    .populate('electionId', 'title electionType status votingStartDate votingEndDate')
    .lean();

  res.json({
    success: true,
    data: {
      ...candidate,
      nominations,
    },
  });
});

const getMyCandidateProfile = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ userId: req.user._id })
    .populate('partyId')
    .populate('constituencyId')
    .lean();

  if (!candidate) {
    return res.json({
      success: true,
      data: {
        candidate: null,
        nominations: [],
        publicStats: null,
      },
    });
  }

  const nominations = await Nomination.find({ candidateId: candidate._id })
    .populate('electionId', 'title electionType status nominationStartDate nominationEndDate votingStartDate votingEndDate')
    .populate('constituencyId', 'name code state')
    .sort({ createdAt: -1 })
    .lean();

  // Public election stats ONLY (aggregate turnout, never voter choices!)
  const electionIds = nominations.map((n) => n.electionId?._id).filter(Boolean);
  const turnoutStats = await Promise.all(
    electionIds.map(async (eid) => {
      const totalVotesCast = await VotingParticipation.countDocuments({
        electionId: eid,
        constituencyId: candidate.constituencyId._id,
      });
      return { electionId: eid, constituencyVotesCast: totalVotesCast };
    })
  );

  res.json({
    success: true,
    data: {
      candidate,
      nominations,
      publicStats: turnoutStats,
    },
  });
});

const upsertMyCandidateProfile = asyncHandler(async (req, res) => {
  const data = req.body;
  const [party, constituency] = await Promise.all([
    PoliticalParty.findById(data.partyId),
    Constituency.findById(data.constituencyId),
  ]);

  if (!party || !constituency) {
    throw new ApiError(400, 'Selected political party or constituency is invalid.');
  }

  let candidate = await Candidate.findOne({ userId: req.user._id });

  if (candidate) {
    // Enforce nomination deadline if candidate already has an active/closed nomination
    const activeOrClosedNominations = await Nomination.find({
      candidateId: candidate._id,
      status: { $in: ['submitted', 'under_review', 'approved'] },
    }).populate('electionId');

    const now = new Date();
    for (const nom of activeOrClosedNominations) {
      if (nom.electionId && now > new Date(nom.electionId.nominationEndDate) && nom.electionId.status !== 'draft') {
        throw new ApiError(
          400,
          `Cannot modify profile or manifesto after the nomination deadline for "${nom.electionId.title}".`
        );
      }
    }

    Object.assign(candidate, {
      fullName: data.fullName,
      partyId: party._id,
      constituencyId: constituency._id,
      age: data.age,
      education: data.education,
      experience: data.experience,
      biography: data.biography,
      ...(data.photoUrl ? { photoUrl: data.photoUrl } : {}),
      manifestoTitle: data.manifestoTitle,
      manifestoSummary: data.manifestoSummary,
      manifestoDocumentUrl: data.manifestoDocumentUrl,
      manifestoSections: data.manifestoSections,
      developmentPlans: data.developmentPlans,
    });
    await candidate.save();
  } else {
    candidate = await Candidate.create({
      userId: req.user._id,
      fullName: data.fullName,
      partyId: party._id,
      constituencyId: constituency._id,
      age: data.age,
      education: data.education,
      experience: data.experience,
      biography: data.biography,
      photoUrl: data.photoUrl || '',
      manifestoTitle: data.manifestoTitle,
      manifestoSummary: data.manifestoSummary,
      manifestoDocumentUrl: data.manifestoDocumentUrl,
      manifestoSections: data.manifestoSections,
      developmentPlans: data.developmentPlans,
      verificationStatus: 'pending',
    });
  }

  const populated = await Candidate.findById(candidate._id)
    .populate('partyId')
    .populate('constituencyId');

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'CANDIDATE_PROFILE_SAVED',
    resourceType: 'Candidate',
    resourceId: candidate._id,
    details: { constituencyId: constituency._id.toString(), partyId: party._id.toString() },
  });

  res.json({
    success: true,
    message: 'Candidate profile and manifesto saved successfully.',
    data: populated,
  });
});

const uploadCandidatePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach an image file.');
  }

  const uploaded = await uploadCandidateImage(req.file.buffer, req.file.mimetype);
  const candidate = await Candidate.findOne({ userId: req.user._id });
  if (candidate) {
    candidate.photoUrl = uploaded.url;
    candidate.photoPublicId = uploaded.publicId;
    await candidate.save();
  }

  res.json({
    success: true,
    message: 'Candidate photo uploaded.',
    data: uploaded,
  });
});

module.exports = {
  candidateProfileSchema,
  listCandidates,
  compareCandidates,
  getCandidateById,
  getMyCandidateProfile,
  upsertMyCandidateProfile,
  uploadCandidatePhoto,
};
