const superAdminService = require("../services/impl/superAdmin.serviceImpl")
const ApiResponse = require("../utils/apiResponse")
const { asyncHandler } = require("../utils/errorHandler")
const {
  tenantResponseDto,
  auditLogResponseDto,
  analyticsResponseDto,
  employeeListResponseDto,
} = require("../dtos/superAdmin.dto")

const getAnalytics = asyncHandler(async (req, res) => {
  const data = await superAdminService.getAnalytics()
  res.json(
    ApiResponse.success("Analytics retrieved successfully", analyticsResponseDto(data))
  )
})

const getTenants = asyncHandler(async (req, res) => {
  const tenants = await superAdminService.getTenants()
  res.json(
    ApiResponse.success(
      "Tenants retrieved successfully",
      tenants.map(tenantResponseDto)
    )
  )
})

const getEmployees = asyncHandler(async (req, res) => {
  const employees = await superAdminService.getEmployees()
  res.json(
    ApiResponse.success(
      "Employees retrieved successfully",
      employees.map(employeeListResponseDto)
    )
  )
})

const getSettings = asyncHandler(async (req, res) => {
  const settings = await superAdminService.getSettings()
  res.json(ApiResponse.success("Settings retrieved successfully", settings))
})

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await superAdminService.updateSettings(req.body, req.user.id)
  res.json(
    ApiResponse.success("Settings updated successfully", { settings })
  )
})

const toggleTenantStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { is_active } = req.body
  const updatedUser = await superAdminService.toggleTenantStatus(id, is_active, req.user.id)
  res.json(
    ApiResponse.success(
      "Tenant status updated successfully",
      tenantResponseDto(updatedUser)
    )
  )
})

const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await superAdminService.getAuditLogs(req.query.limit, req.query.offset)
  res.json(
    ApiResponse.success(
      "Audit logs retrieved successfully",
      logs.map(auditLogResponseDto)
    )
  )
})

module.exports = {
  getAnalytics,
  getTenants,
  getEmployees,
  getSettings,
  updateSettings,
  toggleTenantStatus,
  getAuditLogs,
}
