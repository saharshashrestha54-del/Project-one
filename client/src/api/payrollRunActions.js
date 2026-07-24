import API from './config'
import toast from 'react-hot-toast'
import {
  fetchStart, fetchError,
  setRuns, setCurrentRun, setSettings,
  updatePayslipInRun, updateRunStatus
} from '../features/payrollRun/payrollRunSlice'

export const getPayrollSettings = () => async (dispatch) => {
  try {
    const res = await API.get('/payroll-runs/settings')
    dispatch(setSettings(res.data?.settings || null))
  } catch (err) {
    toast.error(err.message || 'Failed to load payroll settings')
  }
}

export const updatePayrollSettings = (data) => async (dispatch) => {
  try {
    const res = await API.put('/payroll-runs/settings', data)
    dispatch(setSettings(res.data?.settings || null))
    toast.success('Payroll settings updated')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to update settings')
    return false
  }
}

export const getPayrollRuns = (page = 1, limit = 100) => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/payroll-runs', { params: { page, limit } })

dispatch(setRuns(res.data?.data ?? []))
  } catch (err) {
    dispatch(fetchError(err.message))
    toast.error(err.message || 'Failed to load payroll runs')
  }
}

export const generatePayrollRun = (month, year) => async () => {
  try {
    const res = await API.post('/payroll-runs/generate', { month, year })
    
    toast.success('Payroll generated')
    return res.data?.run
  } catch (err) {
    toast.error(err.message || 'Failed to generate payroll')
    return null
  }
}

export const getPayrollRunDetails = (id, slipPage = 1, slipLimit = 50) => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get(`/payroll-runs/${id}`, { params: { page: slipPage, limit: slipLimit } })
    
    const { run, payslips, pagination } = res.data
    dispatch(setCurrentRun({ ...run, payslips, pagination }))
  } catch (err) {
    dispatch(fetchError(err.message))
    toast.error(err.message || 'Failed to load payroll details')
  }
}

export const updatePayslipAction = (payslipId, data) => async (dispatch) => {
  try {
    const res = await API.patch(`/payroll-runs/payslips/${payslipId}`, data)
    
    dispatch(updatePayslipInRun(res.data?.payslip))
    toast.success('Payslip updated')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to update payslip')
    return false
  }
}

export const finalizePayrollRun = (runId) => async (dispatch) => {
  try {
    const res = await API.post(`/payroll-runs/${runId}/finalize`)
    
    dispatch(updateRunStatus(res.data?.run))
    toast.success('Payroll finalized')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to finalize')
    return false
  }
}

export const markPayrollPaid = (runId) => async (dispatch) => {
  try {
    const res = await API.post(`/payroll-runs/${runId}/mark-paid`)
    
    dispatch(updateRunStatus(res.data?.run))
    toast.success('Payroll marked as paid')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to mark as paid')
    return false
  }
}

export const terminatePayrollRun = (runId) => async (dispatch) => {
  try {
    const res = await API.post(`/payroll-runs/${runId}/terminate`)
    
    dispatch(updateRunStatus(res.data?.run))
    toast.success('Payroll run terminated')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to terminate')
    return false
  }
}

export const deletePayrollDraft = (runId) => async (dispatch) => {
  try {
    await API.delete(`/payroll-runs/${runId}/draft`)
    toast.success('Payroll draft deleted')
    dispatch(getPayrollRuns())
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to delete draft')
    return false
  }
}
