import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  allowanceTypes: [],
  loading: false,
  error: null,
}

const allowanceTypeSlice = createSlice({
  name: 'allowanceTypes',
  initialState,
  reducers: {
    fetchStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchSuccess: (state, action) => {
      state.loading = false
      state.allowanceTypes = action.payload
    },
    fetchFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    addSuccess: (state, action) => {
      state.allowanceTypes.unshift(action.payload)
    },
    updateSuccess: (state, action) => {
      const index = state.allowanceTypes.findIndex(t => t.id === action.payload.id)
      if (index !== -1) {
        state.allowanceTypes[index] = action.payload
      }
    },
    deleteSuccess: (state, action) => {
      state.allowanceTypes = state.allowanceTypes.filter(t => t.id !== action.payload)
    },
  },
})

export const {
  fetchStart, fetchSuccess, fetchFailure,
  addSuccess, updateSuccess, deleteSuccess
} = allowanceTypeSlice.actions

export default allowanceTypeSlice.reducer
