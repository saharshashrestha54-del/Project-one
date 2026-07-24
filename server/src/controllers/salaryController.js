const logger = require('../utils/logger')
const { salaryResponseDto } = require('../dtos/salary.dto')
const salaryService = require('../services/impl/salary.serviceImpl')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')

const createSalaryPayment = asyncHandler(async (req, res) => {
  const payment = await salaryService.createSalaryPayment(req.body, req.user.id, req.user.role, req.user.tenant_id)
  logger.info(`Salary payment created for employee ${req.body.employee_id} - ${req.body.month}/${req.body.year}`)
  res.status(201).json(ApiResponse.success('Salary payment created successfully', { payment: salaryResponseDto(payment) }))
})

const listSalaryPayments = asyncHandler(async (req, res) => {
  const filters = {}
  const { getUserScope } = require('../utils/authScope')
  const scope = await getUserScope(req.user.id, req.user.role)
  if (scope.scope === 'BRANCH') {
    filters.branchId = scope.branchId
  } else if (scope.scope === 'DEPARTMENT') {
    filters.branchId = scope.branchId
    filters.departmentId = scope.departmentId
  }
  const payments = await salaryService.listSalaryPayments(req.user.tenant_id, filters)
  res.json(ApiResponse.success('Salary payments retrieved successfully', { payments: payments.map(salaryResponseDto) }))
})

const updateSalaryPayment = asyncHandler(async (req, res) => {
  const payment = await salaryService.updateSalaryPayment(req.params.id, req.body, req.user.id, req.user.role, req.user.tenant_id)
  logger.info(`Salary payment ${req.params.id} updated`)
  res.json(ApiResponse.success('Salary payment updated successfully', { payment: salaryResponseDto(payment) }))
})

const setSalaryStatus = asyncHandler(async (req, res) => {
  const payment = await salaryService.setSalaryStatus(req.params.id, req.body.status, req.user.id, req.user.role, req.user.tenant_id)
  logger.info(`Salary payment ${req.params.id} status set to ${req.body.status}`)
  res.json(ApiResponse.success('Salary status updated successfully', { payment: salaryResponseDto(payment) }))
})

const listMySalaryPayments = asyncHandler(async (req, res) => {
  const payments = await salaryService.listMySalaryPayments(req.user.id)
  res.json(ApiResponse.success('My salary payments retrieved successfully', { payments: payments.map(salaryResponseDto) }))
})

module.exports = {
  createSalaryPayment,
  listSalaryPayments,
  updateSalaryPayment,
  setSalaryStatus,
  listMySalaryPayments
}

