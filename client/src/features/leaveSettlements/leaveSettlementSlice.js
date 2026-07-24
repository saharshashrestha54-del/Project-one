import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  settlements: [],
  eligibleEmployees: [],
  summary: null,
  loading: false,
  error: null,
}

const leaveSettlementSlice = createSlice({
  name: 'leaveSettlements',
  initialState,
  reducers: {
    fetchStart: (state) => { state.loading = true; state.error = null; },
    fetchError: (state, action) => { state.loading = false; state.error = action.payload; },
    setSettlements: (state, action) => { state.loading = false; state.settlements = action.payload; },
    setEligibleEmployees: (state, action) => { state.loading = false; state.eligibleEmployees = action.payload; },
    setSummary: (state, action) => { state.loading = false; state.summary = action.payload; },
    updateSettlement: (state, action) => {
      const idx = state.settlements.findIndex(s => s.id === action.payload.id);
      if (idx !== -1) state.settlements[idx] = action.payload;
      else state.settlements.unshift(action.payload);
    },
    removeSettlement: (state, action) => {
      const id = Number(action.payload);
      state.settlements = state.settlements.filter(s => s.id !== id);
      state.eligibleEmployees = state.eligibleEmployees.map(emp => {
        if (emp.existing_settlement?.id === id) {
          return { ...emp, existing_settlement: null };
        }
        return emp;
      });
    },
    clearSettlements: (state) => { state.settlements = []; state.summary = null; state.eligibleEmployees = []; },
  }
})

export const {
  fetchStart, fetchError,
  setSettlements, setEligibleEmployees, setSummary,
  updateSettlement, clearSettlements, removeSettlement
} = leaveSettlementSlice.actions

export default leaveSettlementSlice.reducer
