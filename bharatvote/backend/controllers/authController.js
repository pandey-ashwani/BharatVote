const bcrypt = require('bcryptjs');
const { z } = require('zod');
const User = require('../models/User');
const VoterProfile = require('../models/VoterProfile');
const Candidate = require('../models/Candidate');
const Constituency = require('../models/Constituency');
const PoliticalParty = require('../models/PoliticalParty');
const env = require('../config/env');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { signAccessToken } = require('../utils/jwt');
const { recordAuditLog } = require('../services/auditService');

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  phone: z.string().trim().optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['voter', 'candidate', 'admin']).optional().default('voter'),
  adminPasscode: z.string().trim().optional(),
  // Optional voter fields at registration
  dateOfBirth: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional(),
  address: z.string().trim().optional(),
  constituencyId: z.string().optional(),
  // Optional candidate fields at registration
  partyId: z.string().optional(),
  biography: z.string().trim().optional(),
  education: z.string().trim().optional(),
  age: z.coerce.number().int().min(21).max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

function generateDemoVoterId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `BV-DEMO-${randomDigits}`;
}

const register = asyncHandler(async (req, res) => {
  const data = req.body;
  if (data.role === 'admin' && data.adminPasscode !== env.adminSetupCode) {
    throw new ApiError(
      403,
      'Invalid Admin Setup Code. Use the demo Election Commission code to create an Admin account.'
    );
  }

  const existing = await User.findOne({ email: data.email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    passwordHash,
    role: data.role,
    status: 'active',
    lastLoginAt: new Date(),
  });

  let voterProfile = null;
  let candidateProfile = null;

  if (data.role === 'voter' && data.constituencyId) {
    const constituency = await Constituency.findById(data.constituencyId);
    if (!constituency) {
      await User.deleteOne({ _id: user._id });
      throw new ApiError(400, 'Selected constituency was not found.');
    }

    voterProfile = await VoterProfile.create({
      userId: user._id,
      voterIdNumber: generateDemoVoterId(),
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : new Date('1998-01-15'),
      gender: data.gender || 'Prefer not to say',
      address: data.address || `${constituency.district}, ${constituency.state} (Demo Address)`,
      state: constituency.state,
      district: constituency.district,
      constituencyId: constituency._id,
      verificationStatus: 'verified',
      verifiedAt: new Date(),
    });
  }

  if (data.role === 'candidate' && data.constituencyId && data.partyId) {
    const [constituency, party] = await Promise.all([
      Constituency.findById(data.constituencyId),
      PoliticalParty.findById(data.partyId),
    ]);
    if (!constituency || !party) {
      await User.deleteOne({ _id: user._id });
      throw new ApiError(400, 'Valid constituency and political party are required for candidate registration.');
    }

    candidateProfile = await Candidate.create({
      userId: user._id,
      fullName: data.fullName,
      partyId: party._id,
      constituencyId: constituency._id,
      age: data.age || 35,
      education: data.education || 'Graduate',
      biography:
        data.biography ||
        'Committed civic leader participating in the BharatVote educational election simulation.',
      verificationStatus: 'pending',
    });
  }

  const token = signAccessToken(user);

  await recordAuditLog({
    req,
    actor: user,
    action: 'USER_REGISTERED',
    resourceType: 'User',
    resourceId: user._id,
    details: { role: user.role },
  });

  res.status(201).json({
    success: true,
    message: 'Demo account registered successfully.',
    data: {
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        avatarUrl: user.avatarUrl,
      },
      voterProfile,
      candidateProfile,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    await recordAuditLog({
      req,
      action: 'LOGIN_FAILED',
      resourceType: 'User',
      details: { email, reason: 'User not found' },
      status: 'failure',
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status === 'suspended') {
    throw new ApiError(
      403,
      `Account suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '.'}`
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    await recordAuditLog({
      req,
      actor: user,
      action: 'LOGIN_FAILED',
      resourceType: 'User',
      resourceId: user._id,
      details: { reason: 'Incorrect password' },
      status: 'failure',
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const [voterProfile, candidateProfile] = await Promise.all([
    user.role === 'voter'
      ? VoterProfile.findOne({ userId: user._id }).populate('constituencyId')
      : null,
    user.role === 'candidate'
      ? Candidate.findOne({ userId: user._id })
          .populate('partyId')
          .populate('constituencyId')
      : null,
  ]);

  const token = signAccessToken(user);

  await recordAuditLog({
    req,
    actor: user,
    action: 'USER_LOGGED_IN',
    resourceType: 'User',
    resourceId: user._id,
    details: { role: user.role },
  });

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        avatarUrl: user.avatarUrl,
      },
      voterProfile,
      candidateProfile,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const [voterProfile, candidateProfile] = await Promise.all([
    user.role === 'voter'
      ? VoterProfile.findOne({ userId: user._id }).populate('constituencyId')
      : null,
    user.role === 'candidate'
      ? Candidate.findOne({ userId: user._id })
          .populate('partyId')
          .populate('constituencyId')
      : null,
  ]);

  res.json({
    success: true,
    data: {
      user,
      voterProfile,
      candidateProfile,
    },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  await recordAuditLog({
    req,
    actor: user,
    action: 'PASSWORD_CHANGED',
    resourceType: 'User',
    resourceId: user._id,
  });

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  register,
  login,
  getMe,
  changePassword,
};
