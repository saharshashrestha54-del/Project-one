const leaveService = require('../services/impl/leave.serviceImpl')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const { normalizePagination } = require('../config/pagination.config')
const {
  leaveTypeResponseDto,
  leaveGroupResponseDto,
  leaveBalanceResponseDto,
  publicHolidayResponseDto,
  leaveRequestResponseDto
} = require('../dtos/leave.dto')

const listTypes = asyncHandler(async (req, res) => {
  const types = await leaveService.listTypes(req.user.tenant_id)
  res.json(ApiResponse.success('Leave types retrieved successfully', types.map(leaveTypeResponseDto)))
})

const createType = asyncHandler(async (req, res) => {
  const type = await leaveService.createType(req.user.tenant_id, req.body)
  res.status(201).json(ApiResponse.success('Leave type created successfully', leaveTypeResponseDto(type)))
})

const deleteType = asyncHandler(async (req, res) => {
  await leaveService.deleteType(req.params.id, req.user.tenant_id, req.user.id)
  res.json(ApiResponse.success('Leave type deleted successfully', null))
})

const listGroups = asyncHandler(async (req, res) => {
  const groups = await leaveService.listGroups(req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Leave groups retrieved successfully', groups.map(leaveGroupResponseDto)))
})

const createGroup = asyncHandler(async (req, res) => {
  const group = await leaveService.createGroup(req.user.tenant_id, req.body, req.user.id)
  res.status(201).json(ApiResponse.success('Leave group created successfully', leaveGroupResponseDto(group)))
})

const updateGroup = asyncHandler(async (req, res) => {
  const group = await leaveService.updateGroup(req.params.id, req.body, req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Leave group updated successfully', group))
})

const deleteGroup = asyncHandler(async (req, res) => {
  await leaveService.deleteGroup(req.params.id, req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Leave group deleted successfully', null))
})

const addGroupMembers = asyncHandler(async (req, res) => {
  const result = await leaveService.addGroupMembers(
    req.params.id, req.body.employee_ids, req.user.tenant_id, req.user.id, req.user.role
  )
  res.json(ApiResponse.success('Members added successfully', result))
})

const removeGroupMember = asyncHandler(async (req, res) => {
  await leaveService.removeGroupMember(
    req.params.id, req.params.employeeId, req.user.tenant_id, req.user.id, req.user.role
  )
  res.json(ApiResponse.success('Member removed successfully', null))
})

const getAllBalances = asyncHandler(async (req, res) => {
  const { year } = req.query
  const balances = await leaveService.getAllBalances(req.user.tenant_id, year, req.user.id, req.user.role)
  res.json(ApiResponse.success('Leave balances retrieved successfully', balances.map(leaveBalanceResponseDto)))
})

const getMyBalance = asyncHandler(async (req, res) => {
  const { year } = req.query
  const balances = await leaveService.getMyBalance(req.user.id, year)
  res.json(ApiResponse.success('My leave balances retrieved successfully', balances.map(leaveBalanceResponseDto)))
})

const allocateToEmployee = asyncHandler(async (req, res) => {
  const balance = await leaveService.allocateToEmployee(req.user.tenant_id, req.body)
  res.json(ApiResponse.success('Leave allocated to employee successfully', leaveBalanceResponseDto(balance)))
})

const allocateToGroup = asyncHandler(async (req, res) => {
  const result = await leaveService.allocateToGroup(req.user.tenant_id, req.body, req.user.id, req.user.role)
  res.json(ApiResponse.success('Leave allocated to group successfully', result))
})

const listHolidays = asyncHandler(async (req, res) => {
  const { year } = req.query
  const holidays = await leaveService.listHolidays(req.user.tenant_id, year)
  res.json(ApiResponse.success('Public holidays retrieved successfully', holidays.map(publicHolidayResponseDto)))
})

const createHoliday = asyncHandler(async (req, res) => {
  const holiday = await leaveService.createHoliday(req.user.tenant_id, req.body)
  res.status(201).json(ApiResponse.success('Public holiday created successfully', publicHolidayResponseDto(holiday)))
})

const deleteHoliday = asyncHandler(async (req, res) => {
  await leaveService.deleteHoliday(req.params.id, req.user.tenant_id, req.user.id)
  res.json(ApiResponse.success('Public holiday deleted successfully', null))
})

const applyLeave = asyncHandler(async (req, res) => {
  const leave = await leaveService.applyLeave(req.user.id, req.body)
  res.status(201).json(ApiResponse.success('Leave applied successfully', leaveRequestResponseDto(leave)))
})

const listMyLeaves = asyncHandler(async (req, res) => {
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const result = await leaveService.listMyLeaves(req.user.id, page, limit)
  res.json(ApiResponse.success('My leaves retrieved successfully', result))
})

const cancelLeave = asyncHandler(async (req, res) => {
  const leave = await leaveService.cancelLeave(req.params.id, req.user.id, req.user.role, req.user.tenant_id)
  res.json(ApiResponse.success('Leave cancelled successfully', leaveRequestResponseDto(leave)))
})

const listPendingLeaves = asyncHandler(async (req, res) => {
  const leaves = await leaveService.listPendingForReviewer(
    req.user.id, req.user.role, req.user.tenant_id
  )
  res.json(ApiResponse.success('Pending leaves retrieved successfully', leaves.map(leaveRequestResponseDto)))
})

const listAllLeaves = asyncHandler(async (req, res) => {
  const leaves = await leaveService.listAllLeaves(req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('All leaves retrieved successfully', leaves.map(leaveRequestResponseDto)))
})

const deptHeadApprove = asyncHandler(async (req, res) => {
  const { action, note } = req.body
  const leave = await leaveService.deptHeadReview(
    req.params.id, action, note, req.user.id, req.user.tenant_id
  )
  res.json(ApiResponse.success('Department head review completed', leaveRequestResponseDto(leave)))
})

const hrApprove = asyncHandler(async (req, res) => {
  const { action, note } = req.body
  const leave = await leaveService.hrReview(
    req.params.id, action, note, req.user.id, req.user.tenant_id
  )
  res.json(ApiResponse.success('HR review completed', leaveRequestResponseDto(leave)))
})

const grantInstantEmployeeLeave = asyncHandler(async (req, res) => {
  const leave = await leaveService.grantInstantEmployeeLeave(
    req.user.id, req.user.tenant_id, req.body
  )
  res.status(201).json(ApiResponse.success('Instant employee leave granted successfully', leaveRequestResponseDto(leave)))
})

const grantInstantGroupLeave = asyncHandler(async (req, res) => {
  const result = await leaveService.grantInstantGroupLeave(
    req.user.id, req.user.tenant_id, req.body, req.user.role
  )
  res.status(201).json(ApiResponse.success('Instant group leave granted successfully', result))
})

module.exports = {
  listTypes,
  createType,
  deleteType,
  listGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  addGroupMembers,
  removeGroupMember,
  getAllBalances,
  getMyBalance,
  allocateToEmployee,
  allocateToGroup,
  listHolidays,
  createHoliday,
  deleteHoliday,
  applyLeave,
  listMyLeaves,
  cancelLeave,
  listPendingLeaves,
  listAllLeaves,
  deptHeadApprove,
  hrApprove,
  grantInstantEmployeeLeave,
  grantInstantGroupLeave,
}
