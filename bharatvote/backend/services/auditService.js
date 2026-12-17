const AuditLog = require('../models/AuditLog');

/**
 * Record an audit log entry. Never log candidate selections for voting actions.
 */
async function recordAuditLog({
  req = null,
  actor = null,
  action,
  resourceType,
  resourceId = '',
  details = {},
  status = 'success',
}) {
  try {
    const safeDetails = { ...details };
    // Defense-in-depth: strip any accidental vote choice keys
    delete safeDetails.candidateId;
    delete safeDetails.selectedCandidate;
    delete safeDetails.ballotToken;

    await AuditLog.create({
      actorId: actor?._id || req?.user?._id || null,
      actorRole: actor?.role || req?.user?.role || 'system',
      actorEmail: actor?.email || req?.user?.email || '',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      details: safeDetails,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      status,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit entry:', err.message);
  }
}

module.exports = {
  recordAuditLog,
};
