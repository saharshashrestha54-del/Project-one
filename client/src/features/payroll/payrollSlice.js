import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  runs: [],
  currentRun: null,
  loading: false,
  error: null,
}

const payrollSlice = createSlice({
  name: 'payroll',
  initialState,
  reducers: {
    fetchRunsStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchRunsSuccess: (state, action) => {
      state.loading = false
      state.runs = action.payload
    },
    fetchRunsFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    setCurrentRun: (state, action) => {
      state.currentRun = action.payload
    },
    addRun: (state, action) => {
      state.runs.push(action.payload)
    },
    updateRun: (state, action) => {
      const index = state.runs.findIndex(r => r.id === action.payload.id)
      if (index !== -1) state.runs[index] = action.payload
    },
  },
})

export const {
  fetchRunsStart,
  fetchRunsSuccess,
  fetchRunsFailure,
  setCurrentRun,
  addRun,
  updateRun,
} = payrollSlice.actions
export default payrollSlice.reducer