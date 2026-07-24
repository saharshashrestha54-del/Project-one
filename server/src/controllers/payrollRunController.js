const payrollService = require('../services/impl/payrollRun.serviceImpl')
const ApiResponse = require('../utils/apiResponse')
const logger = require('../utils/logger')
const { asyncHandler } = require('../utils/errorHandler')
const { normalizePagination } = require('../config/pagination.config')

const getSettings = asyncHandler(async (req, res) => {
  const settings = await payrollService.getPayrollSettings(req.user.tenant_id)
  res.json(ApiResponse.success('Payroll settings retrieved', { settings }))
})

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await payrollService.updatePayrollSettings(req.user.tenant_id, req.body)
  logger.info(`Payroll settings updated by user ${req.user.id}`)
  res.json(ApiResponse.success('Payroll settings updated', { settings }))
})

const generate = asyncHandler(async (req, res) => {
  const { month, year } = req.body
  const run = await payrollService.generatePayrollRun(req.user.tenant_id, month, year, req.user.id)
  res.status(201).json(ApiResponse.success(`Payroll generated for ${month}/${year}`, { run }))
})

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const result = await payrollService.listPayrollRuns(req.user.tenant_id, page, limit)
  res.json(ApiResponse.success('Payroll runs retrieved', result))
})

const getDetails = asyncHandler(async (req, res) => {
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const result = await payrollService.getPayrollRunWithSlips(req.params.id, req.user.tenant_id, page, limit)
  res.json(ApiResponse.success('Payroll run details', result))
})

const updatePayslip = asyncHandler(async (req, res) => {
  const payslip = await payrollService.updatePayslip(req.params.id, req.body, req.user.tenant_id)
  res.json(ApiResponse.success('Payslip updated', { payslip }))
})

const finalize = asyncHandler(async (req, res) => {
  const run = await payrollService.finalizePayrollRun(req.params.id, req.user.tenant_id, req.user.id)
  logger.info(`Payroll run ${req.params.id} finalized by user ${req.user.id}`)
  res.json(ApiResponse.success('Payroll finalized', { run }))
})

const markPaid = asyncHandler(async (req, res) => {
  const run = await payrollService.markPayrollPaid(req.params.id, req.user.tenant_id)
  logger.info(`Payroll run ${req.params.id} marked as paid`)
  res.json(ApiResponse.success('Payroll marked as paid', { run }))
})

const terminate = asyncHandler(async (req, res) => {
  const run = await payrollService.terminatePayrollRun(req.params.id, req.user.tenant_id, req.user.id)
  logger.info(`Payroll run ${req.params.id} terminated by user ${req.user.id}`)
  res.json(ApiResponse.success('Payroll run terminated', { run }))
})

const deleteDraft = asyncHandler(async (req, res) => {
  const result = await payrollService.deletePayrollDraft(req.params.id, req.user.tenant_id, req.user.id)
  logger.info(`Payroll draft ${req.params.id} deleted by user ${req.user.id}`)
  res.json(ApiResponse.success('Payroll draft deleted', result))
})

const getMyPayslips = asyncHandler(async (req, res) => {
  const result = await payrollService.getMyPayslips(req.user.id)
  res.json(ApiResponse.success('My payslips retrieved', result))
})

module.exports = {
  getSettings,
  updateSettings,
  generate,
  list,
  getDetails,
  updatePayslip,
  finalize,
  markPaid,
  terminate,
  deleteDraft,
  getMyPayslips,
}
