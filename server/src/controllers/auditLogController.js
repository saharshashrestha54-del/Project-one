const auditLogService = require('../services/impl/auditLog.serviceImpl')
const { auditLogResponseDto } = require('../dtos/auditLog.dto')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const { normalizePagination, buildPaginationMeta } = require('../config/pagination.config')

const getScopedAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const tenantId = req.user.tenant_id || null
  
  const offset = skip

  const logs = await auditLogService.getLogsForUser(
    req.user.id,
    req.user.role,
    tenantId,
    limit,
    offset
  )

  const formatted = logs.map(auditLogResponseDto)
  res.json(ApiResponse.success('Audit logs retrieved successfully', formatted))
})

module.exports = {
  getScopedAuditLogs
}
