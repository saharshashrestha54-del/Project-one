import API from './config'
import toast from 'react-hot-toast'
import {
  fetchAttendanceStart,
  fetchAttendanceSuccess,
  fetchAttendanceFailure,
  clockInSuccess,
  clockOutSuccess,
  updateThresholdSuccess,
  fetchAdminOverviewStart,
  fetchAdminOverviewSuccess,
  fetchAdminOverviewFailure,
  fetchHistoryStart,
  fetchHistorySuccess,
  fetchCalendarHistorySuccess,
  fetchHistoryFailure,
  fetchMatrixStart,
  fetchMatrixSuccess,
  fetchMatrixFailure,
} from '../features/attendance/attendanceSlice'

export const getTodayAttendanceStatus = () => async (dispatch) => {
  dispatch(fetchAttendanceStart())
  try {
    const res = await API.get('/attendance/today')
    dispatch(fetchAttendanceSuccess(res.data))
    return res.data
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to fetch attendance status'
    dispatch(fetchAttendanceFailure(errMsg))
    return null
  }
}

export const clockInEmployee = () => async (dispatch) => {
  dispatch(fetchAttendanceStart())
  try {
    const res = await API.post('/attendance/clock-in')
    dispatch(clockInSuccess(res.data.attendance))
    toast.success('Successfully clocked in for today')
    return true
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to clock in'
    if (errMsg === 'Already clocked in today') {
      dispatch(getTodayAttendanceStatus())
      toast.success('Already clocked in for today')
      return true
    }
    dispatch(fetchAttendanceFailure(errMsg))
    toast.error(errMsg)
    return false
  }
}

export const clockOutEmployee = () => async (dispatch) => {
  dispatch(fetchAttendanceStart())
  try {
    const res = await API.post('/attendance/clock-out')
    dispatch(clockOutSuccess(res.data.attendance))
    toast.success('Successfully clocked out for today')
    return true
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to clock out'
    dispatch(fetchAttendanceFailure(errMsg))
    toast.error(errMsg)
    return false
  }
}

export const updateAttendanceSettings = (clockinStartTime, clockoutThresholdTime, workDays) => async (dispatch) => {
  try {
    const res = await API.put('/attendance/settings', { clockinStartTime, clockoutThresholdTime, workDays })
    dispatch(updateThresholdSuccess(res.data))
    toast.success('Attendance settings updated')
    return true
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to update settings'
    toast.error(errMsg)
    return false
  }
}

export const getAdminAttendanceOverview = (date = null) => async (dispatch) => {
  dispatch(fetchAdminOverviewStart())
  try {
    const params = {}
    if (date) params.date = date
    const res = await API.get('/attendance/admin/overview', { params })
    dispatch(fetchAdminOverviewSuccess(res.data))
    return res.data
  } catch (err) {
    dispatch(fetchAdminOverviewFailure())
    const errMsg = err.response?.data?.message || err.message || 'Failed to fetch attendance overview'
    toast.error(errMsg)
    return null
  }
}

export const getAttendanceHistoryAction = (employeeId, page = 1, limit = 100, startDate = null, endDate = null) => async (dispatch) => {
  dispatch(fetchHistoryStart())
  try {
    const params = { page, limit }
    if (employeeId) params.employeeId = employeeId
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate

    const res = await API.get('/attendance/history', { params })
    dispatch(fetchHistorySuccess(res.data))
    return res.data
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to fetch attendance history'
    dispatch(fetchHistoryFailure(errMsg))
    toast.error(errMsg)
    return null
  }
}

export const getCalendarHistoryAction = (employeeId, startDate = null, endDate = null) => async (dispatch) => {
  try {
    const params = { page: 1, limit: 100 }
    if (employeeId) params.employeeId = employeeId
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate

    const res = await API.get('/attendance/history', { params })
    dispatch(fetchCalendarHistorySuccess(res.data))
    return res.data
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to fetch calendar history'
    toast.error(errMsg)
    return null
  }
}

export const saveManualAttendanceAction = (payload, refreshMatrixParams = null) => async (dispatch) => {
  try {
    await API.post('/attendance/admin/manual', payload)
    toast.success('Attendance adjusted successfully')
    dispatch(getAdminAttendanceOverview())
    if (refreshMatrixParams) {
      dispatch(getAdminMatrixAction(refreshMatrixParams.start, refreshMatrixParams.end))
    }
    return true
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to adjust attendance'
    toast.error(errMsg)
    return false
  }
}

export const getAdminMatrixAction = (startDate, endDate) => async (dispatch) => {
  dispatch(fetchMatrixStart())
  try {
    const res = await API.get('/attendance/admin/matrix', { params: { startDate, endDate } })
    dispatch(fetchMatrixSuccess(res.data))
    return res.data
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || 'Failed to fetch attendance matrix'
    dispatch(fetchMatrixFailure(errMsg))
    toast.error(errMsg)
    return null
  }
}
