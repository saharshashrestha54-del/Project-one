import { createSlice } from '@reduxjs/toolkit'
import toast from 'react-hot-toast'

const storedUser = (() => {
  try {
    return JSON.parse(sessionStorage.getItem('user') || 'null')
  } catch {
    return null
  }
})()

const initialState = {
  user: storedUser,
  isAuthenticated: !!storedUser,
  loading: false,
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true
      state.error = null
    },
    loginSuccess: (state, action) => {
      state.loading = false
      state.user = action.payload.user
      state.isAuthenticated = true
      sessionStorage.setItem('user', JSON.stringify(action.payload.user))

toast.success(`Welcome back, ${action.payload.user.name}!`)
    },
    loginFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
      toast.error(action.payload)
    },
    registerStart: (state) => {
      state.loading = true
      state.error = null
    },
    registerSuccess: (state, action) => {
      state.loading = false
      
      if (action.payload?.token && action.payload?.user) {
        state.user = action.payload.user
        state.isAuthenticated = true
        sessionStorage.setItem('user', JSON.stringify(action.payload.user))

toast.success(`Welcome, ${action.payload.user.name}!`)
      } else {
        toast.success('Account created! Please sign in.')
      }
    },
    registerFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
      toast.error(action.payload)
    },
    logout: (state) => {
      state.user = null
      state.isAuthenticated = false
      sessionStorage.removeItem('user')
      sessionStorage.removeItem('birthday_alert_dismissed')
      toast.success('Logged out successfully')
    },
    clearError: (state) => {
      state.error = null
    },
    updatePreferencesSuccess: (state, action) => {
      state.user = { 
        ...state.user, 
        date_format: action.payload.user.date_format
      }
      sessionStorage.setItem('user', JSON.stringify(state.user))
    },
  },
})

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  registerStart,
  registerSuccess,
  registerFailure,
  logout,
  clearError,
  updatePreferencesSuccess,
} = authSlice.actions
export default authSlice.reducer
