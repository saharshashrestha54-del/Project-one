

class AuditLogService {

async logAction(userId, action, entity, entityId = null, metadata = {}) {
    throw new Error('Not implemented');
  }

async getLogs(limit = 100, offset = 0) {
    throw new Error('Not implemented');
  }

async getLogsForUser(userId, role, tenantId, limit = 100, offset = 0) {
    throw new Error('Not implemented');
  }
}

module.exports = AuditLogService;

