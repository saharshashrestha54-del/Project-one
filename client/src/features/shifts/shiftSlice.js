import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  shifts: [],
  loading: false,
  error: null,
}

const shiftSlice = createSlice({
  name: 'shifts',
  initialState,
  reducers: {
    fetchShiftsStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchShiftsSuccess: (state, action) => {
      state.loading = false
      state.shifts = action.payload
    },
    fetchShiftsFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    addShiftSuccess: (state, action) => {
      state.shifts.unshift(action.payload)
    },
    updateShiftSuccess: (state, action) => {
      const index = state.shifts.findIndex(s => s.id === action.payload.id)
      if (index !== -1) {
        state.shifts[index] = action.payload
      }
    },
    deleteShiftSuccess: (state, action) => {
      state.shifts = state.shifts.filter(s => s.id !== action.payload)
    }
  }
})

export const {
  fetchShiftsStart,
  fetchShiftsSuccess,
  fetchShiftsFailure,
  addShiftSuccess,
  updateShiftSuccess,
  deleteShiftSuccess
} = shiftSlice.actions

export default shiftSlice.reducer
