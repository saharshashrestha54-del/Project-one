import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  employees: [],
  myProfile: null,
  selectedEmployee: null,
  structure: [],
  groups: [],
  loading: false,
  error: null,
}

const employeeSlice = createSlice({
  name: 'employees',
  initialState,
  reducers: {
    fetchEmployeesStart: (state) => {
      state.loading = true
      state.error = null
    },
    fetchEmployeesSuccess: (state, action) => {
      state.loading = false
      state.employees = action.payload
    },
    fetchEmployeesFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    setMyProfile: (state, action) => {
      state.loading = false
      state.myProfile = action.payload
    },
    setStructure: (state, action) => {
      state.structure = action.payload
    },
    setSelectedEmployee: (state, action) => {
      state.loading = false
      state.selectedEmployee = action.payload
    },
    addEmployee: (state, action) => {
      state.employees.push(action.payload)
    },
    updateEmployee: (state, action) => {
      const index = state.employees.findIndex(e => e.id === action.payload.id)
      if (index !== -1) state.employees[index] = action.payload
    },
    deleteEmployee: (state, action) => {
      state.employees = state.employees.filter(e => e.id !== action.payload)
    },
    setGroups: (state, action) => {
      state.groups = action.payload
    },
    addGroup: (state, action) => {
      state.groups.push(action.payload)
    },
    removeGroup: (state, action) => {
      state.groups = state.groups.filter(g => g.id !== action.payload)
    },
    updateGroup: (state, action) => {
      const index = state.groups.findIndex(g => g.id === action.payload.id)
      if (index !== -1) state.groups[index] = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
  },
})

export const {
  fetchEmployeesStart,
  fetchEmployeesSuccess,
  fetchEmployeesFailure,
  setMyProfile,
  setStructure,
  setSelectedEmployee,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  setGroups,
  addGroup,
  removeGroup,
  updateGroup,
  clearError,
} = employeeSlice.actions
export default employeeSlice.reducer
