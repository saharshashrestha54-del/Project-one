import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  allowances: [],
  loading: false,
  error: null
}

const employeeAllowanceSlice = createSlice({
  name: 'employeeAllowances',
  initialState,
  reducers: {
    fetchStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchSuccess: (state, action) => {
      state.loading = false
      state.allowances = action.payload
    },
    fetchFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    addSuccess: (state, action) => {
      state.allowances.push(action.payload)
    },
    updateSuccess: (state, action) => {
      const index = state.allowances.findIndex(a => a.id === action.payload.id)
      if (index !== -1) state.allowances[index] = action.payload
    },
    deleteSuccess: (state, action) => {
      state.allowances = state.allowances.filter(a => a.id !== action.payload)
    }
  }
})

export const {
  fetchStart,
  fetchSuccess,
  fetchFailure,
  addSuccess,
  updateSuccess,
  deleteSuccess
} = employeeAllowanceSlice.actions

export default employeeAllowanceSlice.reducer
