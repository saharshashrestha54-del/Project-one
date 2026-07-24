import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  attendance: null,
  onLeave: false,
  isHalfDayLeave: false,
  halfDayPeriod: null,
  leaveReason: null,
  leaveType: null,
  clockinStartTime: '09:00',
  clockoutThresholdTime: '14:00',
  thresholdTime: '14:00',
  workDays: [0, 1, 2, 3, 4, 5],
  loading: false,
  error: null,
  adminOverview: null,
  adminLoading: false,
  history: null,
  calendarHistory: null,
  historyLeaves: [],
  historyLoading: false,
  historyError: null,
  historyPagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  adminMatrix: null,
  matrixLoading: false,
  matrixError: null,
}

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    fetchAttendanceStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchAttendanceSuccess: (state, action) => {
      state.loading = false
      state.attendance = action.payload.attendance
      state.onLeave = action.payload.onLeave ?? false
      state.isHalfDayLeave = action.payload.isHalfDayLeave ?? false
      state.halfDayPeriod = action.payload.halfDayPeriod ?? null
      state.leaveReason = action.payload.leaveReason ?? null
      state.leaveType = action.payload.leaveType ?? null
      state.clockinStartTime = action.payload.clockinStartTime || '09:00'
      state.clockoutThresholdTime = action.payload.clockoutThresholdTime || '14:00'
      state.thresholdTime = action.payload.thresholdTime || '14:00'
      state.workDays = action.payload.workDays || state.workDays
    },
    fetchAttendanceFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    clockInSuccess: (state, action) => {
      state.loading = false
      state.attendance = action.payload
    },
    clockOutSuccess: (state, action) => {
      state.loading = false
      state.attendance = action.payload
    },
    updateThresholdSuccess: (state, action) => {
      state.clockinStartTime = action.payload.clockinStartTime || state.clockinStartTime
      state.clockoutThresholdTime = action.payload.clockoutThresholdTime || state.clockoutThresholdTime
      state.thresholdTime = action.payload.thresholdTime || state.thresholdTime
      state.workDays = action.payload.workDays || state.workDays
    },
    fetchAdminOverviewStart: (state) => {
      state.adminLoading = true
    },
    fetchAdminOverviewSuccess: (state, action) => {
      state.adminLoading = false
      state.adminOverview = action.payload
    },
    fetchAdminOverviewFailure: (state) => {
      state.adminLoading = false
    },
    fetchHistoryStart: (state) => {
      state.historyLoading = true
      state.historyError = null
      state.historyLeaves = []
    },
    fetchHistorySuccess: (state, action) => {
      state.historyLoading = false
      state.history = action.payload.history
      state.historyLeaves = action.payload.leaves || []
      state.historyPagination = action.payload.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }
    },
    fetchCalendarHistorySuccess: (state, action) => {
      state.calendarHistory = action.payload.history
    },
    fetchHistoryFailure: (state, action) => {
      state.historyLoading = false
      state.historyError = action.payload
    },
    fetchMatrixStart: (state) => {
      state.matrixLoading = true
      state.matrixError = null
    },
    fetchMatrixSuccess: (state, action) => {
      state.matrixLoading = false
      state.adminMatrix = action.payload
    },
    fetchMatrixFailure: (state, action) => {
      state.matrixLoading = false
      state.matrixError = action.payload
    }
  },
})

export const {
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
} = attendanceSlice.actions

export default attendanceSlice.reducer
