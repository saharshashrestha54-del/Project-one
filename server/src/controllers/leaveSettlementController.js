const settlementService = require('../services/impl/leaveSettlement.serviceImpl')
const leaveService = require('../services/impl/leave.serviceImpl')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const { settlementResponseDto } = require('../dtos/leaveSettlement.dto')

const getEligibleEmployees = asyncHandler(async (req, res) => {
  const { fiscal_year, month } = req.query
  if (!fiscal_year) return res.status(400).json(ApiResponse.error('fiscal_year is required'))

  const employees = await settlementService.getEligibleEmployees(
    req.user.tenant_id, fiscal_year, req.user.id, req.user.role, month || 'YEARLY'
  )
  res.json(ApiResponse.success('Eligible employees retrieved', { employees }))
})

const createSettlement = asyncHandler(async (req, res) => {
  const settlement = await settlementService.createOrUpdateSettlement(
    req.user.tenant_id, req.body, req.user.id, req.user.role
  )
  res.status(201).json(ApiResponse.success(
    'Settlement submitted successfully',
    { settlement: settlementResponseDto(settlement) }
  ))
})

const listSettlements = asyncHandler(async (req, res) => {
  const { fiscal_year, month, status, action, employee_id } = req.query
  const settlements = await settlementService.listSettlements(
    req.user.tenant_id,
    { fiscal_year, month: month || 'YEARLY', status, action, employee_id },
    req.user.id,
    req.user.role
  )
  res.json(ApiResponse.success(
    'Settlements retrieved successfully',
    { settlements: settlements.map(settlementResponseDto) }
  ))
})

const approveSettlement = asyncHandler(async (req, res) => {
  const settlement = await settlementService.approveSettlement(
    req.params.id, req.user.id, req.user.role, req.user.tenant_id
  )
  res.json(ApiResponse.success('Settlement approved', { settlement: settlementResponseDto(settlement) }))
})

const bulkApprove = asyncHandler(async (req, res) => {
  const { fiscal_year, month } = req.body
  if (!fiscal_year) return res.status(400).json(ApiResponse.error('fiscal_year is required'))

  const result = await settlementService.bulkApprove(
    req.user.tenant_id, fiscal_year, req.user.id, req.user.role, month || 'YEARLY'
  )
  res.json(ApiResponse.success(`Bulk approved ${result.approved} settlements`, result))
})

const rejectSettlement = asyncHandler(async (req, res) => {
  const { note } = req.body || {}
  const settlement = await settlementService.rejectSettlement(
    req.params.id, req.user.id, req.user.role, note, req.user.tenant_id
  )
  res.json(ApiResponse.success('Settlement rejected', { settlement: settlementResponseDto(settlement) }))
})

const processSettlements = asyncHandler(async (req, res) => {
  const { fiscal_year, month } = req.body
  const result = await settlementService.processSettlements(
    req.user.tenant_id, fiscal_year, req.user.id, req.user.role, month || 'YEARLY'
  )
  res.json(ApiResponse.success(
    `Processed ${result.processed} settlements successfully`,
    result
  ))
})

const getSettlementSummary = asyncHandler(async (req, res) => {
  const { fiscal_year, month } = req.query
  if (!fiscal_year) return res.status(400).json(ApiResponse.error('fiscal_year is required'))

  const summary = await settlementService.getSettlementSummary(
    req.user.tenant_id, fiscal_year, req.user.id, req.user.role, month || 'YEARLY'
  )
  res.json(ApiResponse.success('Settlement summary retrieved', { summary }))
})

const updateLeaveTypePolicy = asyncHandler(async (req, res) => {
  const { id } = req.params
  const updated = await leaveService.updateLeaveTypePolicy(id, req.user.tenant_id, req.body)
  res.json(ApiResponse.success('Leave type policy updated', { leave_type: updated }))
})

const resetSettlement = asyncHandler(async (req, res) => {
  const result = await settlementService.resetSettlement(
    req.params.id, req.user.id, req.user.role, req.user.tenant_id
  )
  res.json(ApiResponse.success('Settlement reset successfully. You can now choose a new action.', result))
})

module.exports = {
  getEligibleEmployees,
  createSettlement,
  listSettlements,
  approveSettlement,
  bulkApprove,
  rejectSettlement,
  processSettlements,
  getSettlementSummary,
  updateLeaveTypePolicy,
  resetSettlement,
}
