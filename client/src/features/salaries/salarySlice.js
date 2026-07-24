import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  salaries: [],
  loading: false,
  error: null,
}

const salarySlice = createSlice({
  name: 'salaries',
  initialState,
  reducers: {
    fetchSalariesStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchSalariesSuccess: (state, action) => {
      state.loading = false
      state.salaries = action.payload
    },
    fetchSalariesFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    addSalary: (state, action) => {
      state.salaries.push(action.payload)
    },
    updateSalary: (state, action) => {
      const index = state.salaries.findIndex(s => s.id === action.payload.id)
      if (index !== -1) state.salaries[index] = action.payload
    },
  },
})

export const {
  fetchSalariesStart,
  fetchSalariesSuccess,
  fetchSalariesFailure,
  addSalary,
  updateSalary,
} = salarySlice.actions
export default salarySlice.reducer
