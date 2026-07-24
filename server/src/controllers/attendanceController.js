const attendanceService = require('../services/impl/attendance.serviceImpl')
const { attendanceOverviewResponseDto, attendanceHistoryRecordDto } = require('../dtos/attendance.dto')
const ApiResponse = require('../utils/apiResponse')
const { asyncHandler } = require('../utils/errorHandler')
const { normalizePagination } = require('../config/pagination.config')

const getTodayStatus = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || 'default'
  const result = await attendanceService.getTodayStatus(req.user.id, tenantId)
  res.json(ApiResponse.success('Today\'s status retrieved successfully', result))
})

const clockIn = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || 'default'
  const record = await attendanceService.clockIn(req.user.id, tenantId)
  res.status(201).json(ApiResponse.success('Clocked in successfully', { attendance: record }))
})

const clockOut = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || 'default'
  const record = await attendanceService.clockOut(req.user.id, tenantId)
  res.json(ApiResponse.success('Clocked out successfully', { attendance: record }))
})

const updateSettings = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || 'default'
  const settings = await attendanceService.updateSettings(tenantId, req.body)
  res.json(ApiResponse.success('Clock settings updated successfully', settings))
})

const getAdminOverview = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || null
  const { date } = req.query
  const data = await attendanceService.getAdminTodayOverview(tenantId, req.user.id, req.user.role, date)
  res.json(ApiResponse.success('Attendance overview retrieved', attendanceOverviewResponseDto(data)))
})

const getTodayOverview = asyncHandler(async (req, res) => {
  const { date } = req.query
  const tenantId = req.user.tenant_id || 'default'
  const overview = await attendanceService.getTodayOverview(tenantId, date)
  res.json(ApiResponse.success('Attendance overview retrieved successfully', overview))
})

const getAttendanceHistory = asyncHandler(async (req, res) => {
  const { employeeId, startDate, endDate } = req.query
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const result = await attendanceService.getAttendanceHistory(
    req.user.id,
    req.user.role,
    req.user.tenant_id,
    employeeId,
    startDate,
    endDate,
    page,
    limit
  )
  res.json(ApiResponse.success('Attendance history retrieved successfully', {
    history: result.records.map(attendanceHistoryRecordDto),
    leaves: result.leaves || [],
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages
    }
  }))
})

const getMyAttendanceHistory = asyncHandler(async (req, res) => {
  const { start_date, end_date } = req.query
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const result = await attendanceService.getMyAttendanceHistory(
    req.user.id,
    { page, limit, start_date, end_date }
  )
  res.json(ApiResponse.success('Attendance history retrieved successfully', result))
})

const getAdminMatrix = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || null
  const { startDate, endDate } = req.query
  const data = await attendanceService.getAdminMatrix(tenantId, startDate, endDate, req.user.id, req.user.role)
  res.json(ApiResponse.success('Attendance matrix retrieved successfully', data))
})

const manualAttendance = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenant_id || null
  const result = await attendanceService.manualAttendance(tenantId, req.body, req.user.id)
  res.status(201).json(ApiResponse.success('Attendance adjusted successfully', result))
})

const getAttendanceSummary = asyncHandler(async (req, res) => {
  const { start_date, end_date, branch_id, department_id } = req.query
  const tenantId = req.user.tenant_id || null
  
  const summary = await attendanceService.getAttendanceSummary(
    tenantId,
    {
      start_date,
      end_date,
      branch_id,
      department_id,
    },
    req.user.id,
    req.user.role
  )
  res.json(ApiResponse.success('Attendance summary retrieved successfully', summary))
})

const markAttendance = asyncHandler(async (req, res) => {
  const { employee_id, date, status } = req.body
  const tenantId = req.user.tenant_id || 'default'
  
  const record = await attendanceService.markAttendance(employee_id, date, status, tenantId)
  res.json(ApiResponse.success('Attendance marked successfully', { attendance: record }))
})

const getEmployeeAttendance = asyncHandler(async (req, res) => {
  const { employeeId } = req.params
  const { start_date, end_date } = req.query
  const { page, limit, skip } = normalizePagination(req.query.page, req.query.limit)
  const tenantId = req.user.tenant_id || 'default'
  
  const result = await attendanceService.getEmployeeAttendance(
    employeeId,
    tenantId,
    { page, limit, start_date, end_date }
  )
  res.json(ApiResponse.success('Employee attendance retrieved successfully', result))
})

module.exports = {
  getTodayStatus,
  clockIn,
  clockOut,
  updateSettings,
  getAdminOverview,
  getTodayOverview,
  getAttendanceHistory,
  getMyAttendanceHistory,
  getAdminMatrix,
  manualAttendance,
  getAttendanceSummary,
  markAttendance,
  getEmployeeAttendance,
}
