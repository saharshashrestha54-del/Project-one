import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  runs: [],
  currentRun: null,
  settings: null,
  loading: false,
  error: null,
}

const payrollRunSlice = createSlice({
  name: 'payrollRun',
  initialState,
  reducers: {
    fetchStart: (state) => { state.loading = true; state.error = null; },
    fetchError: (state, action) => { state.loading = false; state.error = action.payload; },
    setRuns: (state, action) => { state.loading = false; state.runs = action.payload; },
    setCurrentRun: (state, action) => { state.loading = false; state.currentRun = action.payload; },
    setSettings: (state, action) => { state.loading = false; state.settings = action.payload; },
    updatePayslipInRun: (state, action) => {
      if (state.currentRun?.payslips) {
        const idx = state.currentRun.payslips.findIndex(p => p.id === action.payload.id);
        if (idx !== -1) state.currentRun.payslips[idx] = action.payload;
      }
    },
    updateRunStatus: (state, action) => {
      if (state.currentRun && state.currentRun.id === action.payload?.id) {
        
        state.currentRun = { ...state.currentRun, ...action.payload }
      }
      const idx = state.runs.findIndex(r => r.id === action.payload?.id)
      if (idx !== -1) state.runs[idx] = { ...state.runs[idx], ...action.payload }
    },
    clearCurrentRun: (state) => { state.currentRun = null; },
  }
})

export const {
  fetchStart, fetchError,
  setRuns, setCurrentRun, setSettings,
  updatePayslipInRun, updateRunStatus, clearCurrentRun
} = payrollRunSlice.actions

export default payrollRunSlice.reducer
