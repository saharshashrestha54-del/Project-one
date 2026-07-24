import API from './config'
import toast from 'react-hot-toast'
import {
  fetchStart, fetchSuccess, fetchFailure,
  addSuccess, updateSuccess, deleteSuccess
} from '../features/allowanceTypes/allowanceTypeSlice'

export const getAllowanceTypes = () => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/allowance-types')
    dispatch(fetchSuccess(res.data?.allowance_types || []))
  } catch (err) {
    const msg = err.message || 'Failed to load allowance types'
    dispatch(fetchFailure(msg))
    toast.error(msg)
  }
}

export const createAllowanceType = (data) => async (dispatch) => {
  try {
    const res = await API.post('/allowance-types', data)
    dispatch(addSuccess(res.data?.allowance_type))
    toast.success('Allowance type created')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to create allowance type')
    return false
  }
}

export const updateAllowanceType = (id, data) => async (dispatch) => {
  try {
    const res = await API.put(`/allowance-types/${id}`, data)
    dispatch(updateSuccess(res.data?.allowance_type))
    toast.success('Allowance type updated')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to update allowance type')
    return false
  }
}

export const deleteAllowanceType = (id) => async (dispatch) => {
  try {
    await API.delete(`/allowance-types/${id}`)
    dispatch(deleteSuccess(id))
    toast.success('Allowance type deleted')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to delete allowance type')
    return false
  }
}
