import API from './config'
import toast from 'react-hot-toast'
import logger from '../utils/logger'
import { AuthError, UnexpectedError } from '../exceptions/ClientExceptions'
import {
  loginStart,
  loginSuccess,
  loginFailure,
  registerStart,
  registerSuccess,
  registerFailure,
  logout,
  updatePreferencesSuccess,
} from '../features/auth/authSlice'

export const loginUser = (formData) => async (dispatch) => {
  dispatch(loginStart())
  try {
    const res = await API.post('/auth/login', formData)

if (res.data?.otp_required) {
      dispatch(registerSuccess(res.data)) 
      return { otp_required: true, email: res.data.email }
    }

if (res.data?.token) {
      const token = res.data.token
      sessionStorage.setItem('token', token)
      sessionStorage.setItem('auth_token', token)
    }
    dispatch(loginSuccess(res.data))
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Invalid credentials'
    const authErr = new AuthError(errMsg, err)
    logger.error('Authentication failed during login', authErr)
    dispatch(loginFailure(errMsg))
    return false
  }
}

export const registerUser = (formData) => async (dispatch) => {
  dispatch(registerStart())
  try {
    const res = await API.post('/auth/register', formData)
    
    dispatch(registerSuccess(res.data))
    toast.success('Verification OTP sent to your email!')
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Something went wrong'
    const authErr = new AuthError(errMsg, err)
    logger.error('Authentication failed during registration', authErr)
    dispatch(registerFailure(errMsg))
    return false
  }
}

export const verifyOtpUser = (email, otp) => async (dispatch) => {
  dispatch(registerStart())
  try {
    const res = await API.post('/auth/register/verify', { email, otp })
    const data = res.data 
    if (data?.token) {
      const token = data.token
      sessionStorage.setItem('token', token)
      sessionStorage.setItem('auth_token', token)
    }
    dispatch(registerSuccess(data))
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Invalid or expired OTP'
    const authErr = new AuthError(errMsg, err)
    logger.error('Authentication failed during OTP verification', authErr)
    dispatch(registerFailure(errMsg))
    return false
  }
}

export const verifyEmployeeOtpUser = (email, otp) => async (dispatch) => {
  dispatch(registerStart())
  try {
    const res = await API.post('/auth/login/verify', { email, otp })
    const data = res.data
    if (data?.token) {
      const token = data.token
      sessionStorage.setItem('token', token)
      sessionStorage.setItem('auth_token', token)
    }
    dispatch(loginSuccess(data)) 
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Invalid or expired OTP'
    const authErr = new AuthError(errMsg, err)
    logger.error('Authentication failed during employee activation OTP verification', authErr)
    dispatch(registerFailure(errMsg))
    return false
  }
}

export const logoutUser = () => async (dispatch) => {
  try {
    await API.post('/auth/logout')
  } catch (err) {
    const unexpectedErr = new UnexpectedError('Logout failed', err)
    logger.error('User logout encountered an error', unexpectedErr)
  } finally {
    
    sessionStorage.removeItem('token')
    localStorage.removeItem('token')
    sessionStorage.removeItem('auth_token')
    localStorage.removeItem('auth_token')
    dispatch(logout())
  }
}

export const updateDateFormat = (dateFormat) => async (dispatch) => {
  try {
    const res = await API.put('/auth/preferences', { date_format: dateFormat })
    const data = res.data
    if (data) {
      dispatch(updatePreferencesSuccess({ user: data }))
      toast.success('Calendar preference updated successfully')
      return true
    }
    return false
  } catch (err) {
    const errMsg = err.message || 'Failed to update preferences'
    const unexpectedErr = new UnexpectedError(errMsg, err)
    logger.error('Failed to update calendar preferences', unexpectedErr)
    toast.error(errMsg)
    return false
  }
}

export const fetchCurrentUser = () => async (dispatch) => {
  try {
    const res = await API.get('/auth/me')
    const data = res.data 
    if (data && data.user) {
      dispatch(updatePreferencesSuccess({ user: data.user }))
      return data.user
    }
    return null
  } catch (err) {
    logger.error('Failed to fetch current user profile', err)
    return null
  }
}
