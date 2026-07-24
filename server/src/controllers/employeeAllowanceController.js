const employeeAllowanceService = require('../services/impl/employeeAllowance.serviceImpl');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { asyncHandler } = require('../utils/errorHandler');

const getEmployeeAllowances = asyncHandler(async (req, res) => {
  const allowances = await employeeAllowanceService.list(req.params.employeeId, req.user.tenant_id);
  res.json(ApiResponse.success('Employee allowances retrieved', { employee_allowances: allowances }));
});

const assignAllowanceToEmployee = asyncHandler(async (req, res) => {
  const allowance = await employeeAllowanceService.create(req.params.employeeId, req.user.tenant_id, req.body);
  logger.info(`Allowance type ${req.body.allowance_type_id} assigned to employee ${req.params.employeeId} by user ${req.user.id}`);
  res.status(201).json(ApiResponse.success('Allowance assigned to employee successfully', { employee_allowance: allowance }));
});

const updateEmployeeAllowance = asyncHandler(async (req, res) => {
  const allowance = await employeeAllowanceService.update(req.params.id, req.params.employeeId, req.user.tenant_id, req.body);
  logger.info(`Employee allowance assignment ${req.params.id} updated by user ${req.user.id}`);
  res.json(ApiResponse.success('Employee allowance assignment updated successfully', { employee_allowance: allowance }));
});

const deleteEmployeeAllowance = asyncHandler(async (req, res) => {
  const result = await employeeAllowanceService.delete(req.params.id, req.params.employeeId, req.user.tenant_id);
  logger.info(`Employee allowance assignment ${req.params.id} deleted by user ${req.user.id}`);
  res.json(ApiResponse.success(result.message));
});

module.exports = {
  getEmployeeAllowances,
  assignAllowanceToEmployee,
  updateEmployeeAllowance,
  deleteEmployeeAllowance
};
