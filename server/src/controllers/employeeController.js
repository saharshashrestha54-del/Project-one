const logger = require('../utils/logger')
const { employeeResponseDto } = require('../dtos/employee.dto')
const employeeService = require('../services/impl/employee.serviceImpl')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const { normalizePagination } = require('../config/pagination.config')

const createEmployee = asyncHandler(async (req, res) => {
  logger.info(`Creating new employee: ${req.body.email}`)
  const input = {
    ...req.body,
    tenant_id: req.user.tenant_id
  }
  const { user, employee } = await employeeService.createEmployee(input, req.user.id, req.user.role)
  res.status(201).json(ApiResponse.success('Employee created successfully', {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    employee: employeeResponseDto(employee)
  }))
})

const listEmployees = asyncHandler(async (req, res) => {
  const filters = {}
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const { getUserScope } = require('../utils/authScope')
  const scope = await getUserScope(req.user.id, req.user.role)
  if (scope.scope === 'BRANCH') {
    filters.branchId = scope.branchId
  } else if (scope.scope === 'DEPARTMENT') {
    filters.branchId = scope.branchId
    filters.departmentId = scope.departmentId
  }
  filters.page = page
  filters.limit = limit
  const result = await employeeService.listEmployees(req.user.tenant_id, filters)
  res.json(ApiResponse.success('Employees retrieved successfully', result))
})

const updateEmployee = asyncHandler(async (req, res) => {
  const updated = await employeeService.updateEmployee(req.params.id, req.body, req.user.tenant_id, req.user.id, req.user.role)
  logger.info(`Updated employee: ${req.params.id}`)
  res.json(ApiResponse.success('Employee updated successfully', { employee: employeeResponseDto(updated) }))
})

const terminateEmployee = asyncHandler(async (req, res) => {
  const { reason, termination_date } = req.body
  const employee = await employeeService.terminateEmployee(req.params.id, reason, termination_date, req.user.tenant_id, req.user.id, req.user.role)
  logger.info(`Terminated employee: ${req.params.id} for reason: ${reason || 'N/A'}, date: ${termination_date || 'N/A'}`)
  res.json(ApiResponse.success('Employee terminated successfully', { employee: employeeResponseDto(employee) }))
})

const getMyEmployeeProfile = asyncHandler(async (req, res) => {
  const employee = await employeeService.getMyEmployeeProfile(req.user.id)
  res.json(ApiResponse.success('Profile retrieved successfully', { employee: employeeResponseDto(employee) }))
})

const updateMyEmployeeProfile = asyncHandler(async (req, res) => {
  const updated = await employeeService.updateMyEmployeeProfile(req.user.id, req.body)
  logger.info(`Employee profile updated for user ID: ${req.user.id}`)
  res.json(ApiResponse.success('Profile updated successfully', { employee: employeeResponseDto(updated) }))
})

const listActiveEmployees = asyncHandler(async (req, res) => {
  const filters = {}
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const { getUserScope } = require('../utils/authScope')
  const scope = await getUserScope(req.user.id, req.user.role)
  if (scope.scope === 'BRANCH') {
    filters.branchId = scope.branchId
  } else if (scope.scope === 'DEPARTMENT') {
    filters.branchId = scope.branchId
    filters.departmentId = scope.departmentId
  }
  filters.page = page
  filters.limit = limit
  const result = await employeeService.listActiveEmployees(req.user.tenant_id, filters)
  res.json(ApiResponse.success('Active employees retrieved successfully', result))
})

const getTenantStructure = asyncHandler(async (req, res) => {
  const branches = await employeeService.getTenantStructure(req.user.tenant_id)
  res.json(ApiResponse.success('Tenant structure retrieved successfully', { branches }))
})

const assignShiftToGroup = asyncHandler(async (req, res) => {
  const { group_id, shift_id, confirm_overwrite } = req.body
  const tenantId = req.user.tenant_id
  const employeeGroupService = require('../services/impl/employeeGroup.serviceImpl')

  const result = await employeeGroupService.assignShiftToGroup(
    group_id,
    shift_id,
    tenantId,
    req.user.id,
    req.user.role,
    confirm_overwrite
  )

  if (result.warning) {
    return res.json(ApiResponse.success('Warning: Overwrite confirmation required', {
      warning: true,
      count: result.count,
      names: result.names,
      message: result.message
    }))
  }

  res.json(ApiResponse.success(result.count > 0 ? `Shift successfully assigned to ${result.count} group members` : 'Shift successfully assigned to group', { count: result.count }))
})

const getBirthdayAlerts = asyncHandler(async (req, res) => {
  const { getUserScope } = require('../utils/authScope')
  const scope = await getUserScope(req.user.id, req.user.role)
  
  let filters = {}
  if (scope.scope === 'DEPARTMENT') {
    filters.branchId = scope.branchId
    filters.departmentId = scope.departmentId
  } else if (scope.scope === 'BRANCH') {
    filters.branchId = scope.branchId
  }

  const { birthdays, upcoming } = await employeeService.getTodayBirthdays(
    req.user.id, 
    req.user.tenant_id, 
    req.user.role,
    filters
  )
  res.json(ApiResponse.success("Today's and upcoming birthdays retrieved successfully", { birthdays, upcoming }))
})

const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await employeeService.getEmployeeById(req.params.id, req.user.tenant_id);
  res.json(ApiResponse.success('Employee retrieved successfully', { employee: employeeResponseDto(employee) }));
})

const getSalaryHistory = asyncHandler(async (req, res) => {
  const history = await employeeService.getSalaryHistory(req.params.id, req.user.tenant_id);
  res.json(ApiResponse.success('Salary history retrieved successfully', { history }));
})

module.exports = {
  createEmployee,
  listEmployees,
  updateEmployee,
  terminateEmployee,
  getMyEmployeeProfile,
  updateMyEmployeeProfile,
  listActiveEmployees,
  getTenantStructure,
  assignShiftToGroup,
  getBirthdayAlerts,
  getEmployeeById,
  getSalaryHistory
}

