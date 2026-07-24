import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  logs: [],
  loading: false,
  error: null,
}

const auditLogSlice = createSlice({
  name: 'auditLogs',
  initialState,
  reducers: {
    fetchLogsStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchLogsSuccess: (state, action) => {
      state.loading = false
      state.logs = action.payload
    },
    fetchLogsFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
  },
})

export const {
  fetchLogsStart,
  fetchLogsSuccess,
  fetchLogsFailure,
} = auditLogSlice.actions

export default auditLogSlice.reducer
