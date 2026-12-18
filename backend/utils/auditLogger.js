const { AuditLog } = require('../models');

/**
 * Persist an audit log entry without blocking the primary request on failure.
 */
async function logAudit({ req, actorId = null, actorRole = 'anonymous', action, resourceType = '', resourceId = '', details = {}, status = 'success' }) {
  try {
    await AuditLog.create({
      actorId: actorId || req?.user?._id || null,
      actorRole: actorRole || req?.user?.role || 'anonymous',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
      status,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit event:', err.message);
  }
}

module.exports = { logAudit };
