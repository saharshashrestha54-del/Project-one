const allowanceTypeService = require('../services/impl/allowanceType.serviceImpl');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { asyncHandler } = require('../utils/errorHandler');

const listAllowanceTypes = asyncHandler(async (req, res) => {
  const types = await allowanceTypeService.list(req.user.tenant_id);
  res.json(ApiResponse.success('Allowance types retrieved', { allowance_types: types }));
});

const createAllowanceType = asyncHandler(async (req, res) => {
  const type = await allowanceTypeService.create(req.user.tenant_id, req.body);
  logger.info(`Allowance type "${type.name}" created by user ${req.user.id}`);
  res.status(201).json(ApiResponse.success('Allowance type created', { allowance_type: type }));
});

const updateAllowanceType = asyncHandler(async (req, res) => {
  const type = await allowanceTypeService.update(req.params.id, req.user.tenant_id, req.body);
  logger.info(`Allowance type ${req.params.id} updated by user ${req.user.id}`);
  res.json(ApiResponse.success('Allowance type updated', { allowance_type: type }));
});

const deleteAllowanceType = asyncHandler(async (req, res) => {
  const result = await allowanceTypeService.softDelete(req.params.id, req.user.tenant_id, req.user.id);
  logger.info(`Allowance type ${req.params.id} deleted by user ${req.user.id}`);
  res.json(ApiResponse.success(result.message));
});

module.exports = { listAllowanceTypes, createAllowanceType, updateAllowanceType, deleteAllowanceType };
