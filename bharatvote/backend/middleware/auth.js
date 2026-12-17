const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { ApiError } = require('./errorHandler');

/**
 * Verifies the Bearer JWT token and attaches the active user to req.user.
 */
async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required. Please provide a valid token.'));
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwtSecret);

    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (!user) {
      return next(new ApiError(401, 'Account not found or no longer exists.'));
    }

    if (user.status === 'suspended') {
      return next(
        new ApiError(
          403,
          `This demo account has been suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '.'}`
        )
      );
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Session expired. Please sign in again.'));
    }
    return next(new ApiError(401, 'Invalid authentication token.'));
  }
}

/**
 * Populates req.user if a valid token is present without blocking anonymous guests.
 */
async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return next();
    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (user && user.status !== 'suspended') {
      req.user = user;
    }
  } catch (_err) {
    // Ignore optional auth failures
  }
  return next();
}

module.exports = {
  requireAuth,
  optionalAuth,
};
