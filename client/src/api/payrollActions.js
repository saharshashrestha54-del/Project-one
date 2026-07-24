import API from './config'
import toast from 'react-hot-toast'
import {
  fetchRunsStart,
  fetchRunsSuccess,
  fetchRunsFailure,
  setCurrentRun,
  addRun,
  updateRun,
} from '../features/payroll/payrollSlice'

export const getAllRuns = () => async (dispatch) => {
  dispatch(fetchRunsStart())
  try {
    const res = await API.get('/payroll')
    
    dispatch(fetchRunsSuccess(res.data.data.data || []))
  } catch (err) {
    dispatch(fetchRunsFailure(err.message))
    toast.error('Failed to load payroll runs')
  }
}

export const getRunById = (id) => async (dispatch) => {
  dispatch(fetchRunsStart())
  try {
    const res = await API.get(`/payroll/${id}`)
    dispatch(setCurrentRun(res.data.run))
  } catch (err) {
    dispatch(fetchRunsFailure(err.message))
    toast.error('Failed to load payroll run')
  }
}

export const createRun = (formData) => async (dispatch) => {
  try {
    const res = await API.post('/payroll', formData)
    dispatch(addRun(res.data.run))
    toast.success('Payroll run created successfully')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to create payroll run')
  }
}

export const approveRun = (id) => async (dispatch) => {
  try {
    const res = await API.put(`/payroll/${id}/approve`)
    dispatch(updateRun(res.data.run))
    toast.success('Payroll run approved successfully')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to approve payroll run')
  }
}

export const processRun = (id) => async (dispatch) => {
  try {
    const res = await API.put(`/payroll/${id}/process`)
    dispatch(updateRun(res.data.run))
    toast.success('Payroll processed successfully')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to process payroll')
  }
}

export const getPayrollRunDetails = (id, page = 1, limit = 100) => async (dispatch) => {
  dispatch(fetchRunsStart())
  try {
    const res = await API.get(`/payroll/${id}`, { params: { page, limit } })
    
    const result = res.data.data
    dispatch(setCurrentRun(result))
    return result
  } catch (err) {
    dispatch(fetchRunsFailure(err.message))
    toast.error('Failed to load payroll details')
    return null
  }
}
