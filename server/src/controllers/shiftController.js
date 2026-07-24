const shiftService = require('../services/impl/shift.serviceImpl')
const { shiftResponseDto } = require('../dtos/shift.dto')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const NotFoundError = require('../exceptions/NotFoundError')
const logger = require('../utils/logger')

const createShift = asyncHandler(async (req, res) => {
  const shift = await shiftService.createShift(req.user.tenant_id, req.body)
  res.status(201).json(ApiResponse.success('Shift created successfully', { shift: shiftResponseDto(shift) }))
})

const listShifts = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id
  const shifts = await shiftService.listShifts(tenantId, req.user.id, req.user.role)
  res.json(ApiResponse.success('Shifts retrieved successfully', { 
    shifts: shifts.map(shiftResponseDto) 
  }))
})

const updateShift = asyncHandler(async (req, res) => {
  const existing = await shiftService.getShiftById(req.params.id, req.user.tenant_id)
  if (!existing) throw new NotFoundError('Shift not found')

  await shiftService.updateShift(req.params.id, req.user.tenant_id, req.body)
  const updated = await shiftService.getShiftById(req.params.id, req.user.tenant_id)
  
  res.json(ApiResponse.success('Shift updated successfully', { shift: shiftResponseDto(updated) }))
})

const deleteShift = asyncHandler(async (req, res) => {
  const existing = await shiftService.getShiftById(req.params.id, req.user.tenant_id)
  if (!existing) throw new NotFoundError('Shift not found')

  await shiftService.deleteShift(req.params.id, req.user.tenant_id, req.user.id)
  logger.info(`Shift ${req.params.id} deleted by user ${req.user.id}`)
  res.json(ApiResponse.success('Shift deleted successfully'))
})

module.exports = {
  createShift,
  listShifts,
  updateShift,
  deleteShift
}
