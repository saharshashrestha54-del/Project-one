const { employeeGroupResponseDto } = require('../dtos/employeeGroup.dto')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const employeeGroupService = require('../services/impl/employeeGroup.serviceImpl')

const listGroups = asyncHandler(async (req, res) => {
  const groups = await employeeGroupService.listGroups(req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Groups retrieved successfully', groups.map(employeeGroupResponseDto)))
})

const createGroup = asyncHandler(async (req, res) => {
  const group = await employeeGroupService.createGroup(req.user.tenant_id, req.body, req.user.id)
  res.status(201).json(ApiResponse.success('Group created successfully', employeeGroupResponseDto(group)))
})

const updateGroup = asyncHandler(async (req, res) => {
  const updated = await employeeGroupService.updateGroup(req.params.id, req.body, req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Group updated successfully', updated))
})

const deleteGroup = asyncHandler(async (req, res) => {
  await employeeGroupService.deleteGroup(req.params.id, req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Group deleted successfully', null))
})

const addGroupMembers = asyncHandler(async (req, res) => {
  const { employee_ids } = req.body
  const updatedGroup = await employeeGroupService.addGroupMembers(req.params.id, employee_ids, req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Members added successfully', employeeGroupResponseDto(updatedGroup)))
})

const removeGroupMember = asyncHandler(async (req, res) => {
  await employeeGroupService.removeGroupMember(req.params.id, req.params.employeeId, req.user.tenant_id, req.user.id, req.user.role)
  res.json(ApiResponse.success('Member removed successfully', null))
})

module.exports = {
  listGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  addGroupMembers,
  removeGroupMember,
}
