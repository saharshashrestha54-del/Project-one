import API from './config'
import toast from 'react-hot-toast'
import {
  fetchStart, fetchError,
  setSettlements, setSummary,
  updateSettlement, setEligibleEmployees, removeSettlement
} from '../features/leaveSettlements/leaveSettlementSlice'

export const getEligibleEmployees = (fiscalYear, month = 'YEARLY') => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leave-settlements/eligible', { params: { fiscal_year: fiscalYear, month } })
    dispatch(setEligibleEmployees(res.data.employees || []))
  } catch (err) {
    const msg = err.message || 'Failed to load eligible employees'
    dispatch(fetchError(msg))
    toast.error(msg)
  }
}

export const getSettlements = (filters = {}) => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leave-settlements', { params: filters })
    dispatch(setSettlements(res.data.settlements || []))
  } catch (err) {
    const msg = err.message || 'Failed to load settlements'
    dispatch(fetchError(msg))
    toast.error(msg)
  }
}

export const getSettlementSummary = (fiscalYear, month = 'YEARLY') => async (dispatch) => {
  try {
    const res = await API.get('/leave-settlements/summary', { params: { fiscal_year: fiscalYear, month } })
    dispatch(setSummary(res.data.summary || null))
  } catch {  }
}

export const createSettlement = (data) => async (dispatch) => {
  try {
    const res = await API.post('/leave-settlements', data)
    dispatch(updateSettlement(res.data.settlement))
    toast.success('Settlement submitted')
    return res.data.settlement
  } catch (err) {
    toast.error(err.message || 'Failed to submit settlement')
    return null
  }
}

export const approveSettlement = (id) => async (dispatch) => {
  try {
    const res = await API.patch(`/leave-settlements/${id}/approve`)
    dispatch(updateSettlement(res.data.settlement))
    toast.success('Settlement approved')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to approve settlement')
    return false
  }
}

export const bulkApproveSettlements = (fiscalYear, month = 'YEARLY') => async () => {
  try {
    const res = await API.post('/leave-settlements/bulk-approve', { fiscal_year: fiscalYear, month })
    toast.success(res.data.message || 'All settlements approved')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to bulk approve')
    return false
  }
}

export const rejectSettlement = (id, note) => async (dispatch) => {
  try {
    const res = await API.patch(`/leave-settlements/${id}/reject`, { note })
    dispatch(updateSettlement(res.data.settlement))
    toast.success('Settlement rejected')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to reject settlement')
    return false
  }
}

export const processSettlements = (fiscalYear, month = 'YEARLY') => async () => {
  try {
    const res = await API.post('/leave-settlements/process', { fiscal_year: fiscalYear, month })
    toast.success(res.data.message || 'Settlements processed')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to process settlements')
    return false
  }
}

export const updateLeaveTypePolicy = (leaveTypeId, policyData) => async () => {
  try {
    await API.patch(`/leave-settlements/types/${leaveTypeId}/policy`, policyData)
    toast.success('Leave type policy updated')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to update policy')
    return false
  }
}

export const resetSettlement = (id) => async (dispatch) => {
  try {
    await API.delete(`/leave-settlements/${id}/reset`)
    dispatch(removeSettlement(id))
    toast.success('Settlement reset — choose a new action')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to reset settlement')
    return false
  }
}
