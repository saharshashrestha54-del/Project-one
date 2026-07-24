import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  
  leaves: [],
  myBalance: [],
  leavesPagination: null,
  
  leaveTypes: [],
  groups: [],
  allBalances: [],
  publicHolidays: [],
  pendingLeaves: [],
  allLeaves: [],
  loading: false,
  error: null,
}

const leaveSlice = createSlice({
  name: 'leaves',
  initialState,
  reducers: {
    fetchStart: (state) => { state.loading = true; state.error = null; },
    fetchError: (state, action) => { state.loading = false; state.error = action.payload; },

    setMyLeaves: (state, action) => { 
      state.loading = false
      if (action.payload.pagination) {
        state.leaves = action.payload.data || [];
        state.leavesPagination = action.payload.pagination;
      } else {
        
        state.leaves = action.payload;
      }
    },
    addLeave: (state, action) => { state.leaves.unshift(action.payload); },
    updateLeave: (state, action) => {
      const idx = state.leaves.findIndex(l => l.id === action.payload.id);
      if (idx !== -1) state.leaves[idx] = action.payload;
      const pidx = state.pendingLeaves.findIndex(l => l.id === action.payload.id);
      if (pidx !== -1) state.pendingLeaves.splice(pidx, 1);
      const aidx = state.allLeaves.findIndex(l => l.id === action.payload.id);
      if (aidx !== -1) state.allLeaves[aidx] = action.payload;
    },

    setMyBalance: (state, action) => { state.loading = false; state.myBalance = action.payload; },
    setAllBalances: (state, action) => { state.loading = false; state.allBalances = action.payload; },
    updateBalance: (state, action) => {
      const idx = state.allBalances.findIndex(b => b.id === action.payload.id);
      if (idx !== -1) state.allBalances[idx] = action.payload;
      else state.allBalances.push(action.payload);
    },

    setLeaveTypes: (state, action) => { state.loading = false; state.leaveTypes = action.payload; },
    addLeaveType: (state, action) => { state.leaveTypes.push(action.payload); },
    removeLeaveType: (state, action) => {
      state.leaveTypes = state.leaveTypes.filter(t => t.id !== action.payload);
    },

    setGroups: (state, action) => { state.loading = false; state.groups = action.payload; },
    addGroup: (state, action) => { state.groups.push(action.payload); },
    updateGroup: (state, action) => {
      const idx = state.groups.findIndex(g => g.id === action.payload.id);
      if (idx !== -1) state.groups[idx] = action.payload;
    },
    removeGroup: (state, action) => {
      state.groups = state.groups.filter(g => g.id !== action.payload);
    },

    setPublicHolidays: (state, action) => { state.loading = false; state.publicHolidays = action.payload; },
    addPublicHoliday: (state, action) => { state.publicHolidays.push(action.payload); },
    removePublicHoliday: (state, action) => {
      state.publicHolidays = state.publicHolidays.filter(h => h.id !== action.payload);
    },

    setPendingLeaves: (state, action) => { state.loading = false; state.pendingLeaves = action.payload; },
    setAllLeaves: (state, action) => { state.loading = false; state.allLeaves = action.payload; },
    setLeavesPagination: (state, action) => { state.leavesPagination = action.payload; },
    clearError: (state) => { state.error = null; },
  }
})

export const {
  fetchStart, fetchError,
  setMyLeaves, addLeave, updateLeave,
  setMyBalance, setAllBalances, updateBalance,
  setLeaveTypes, addLeaveType, removeLeaveType,
  setGroups, addGroup, updateGroup, removeGroup,
  setPublicHolidays, addPublicHoliday, removePublicHoliday,
  setPendingLeaves, setAllLeaves,
  setLeavesPagination, clearError
} = leaveSlice.actions

export default leaveSlice.reducer
