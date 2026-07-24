import API from './config'
import toast from 'react-hot-toast'
import {
  fetchShiftsStart,
  fetchShiftsSuccess,
  fetchShiftsFailure,
  addShiftSuccess,
  updateShiftSuccess,
  deleteShiftSuccess
} from '../features/shifts/shiftSlice'

export const getShifts = () => async (dispatch) => {
  dispatch(fetchShiftsStart())
  try {
    const res = await API.get('/shifts')
    dispatch(fetchShiftsSuccess(res.data.shifts || []))
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to load shifts'
    dispatch(fetchShiftsFailure(errMsg))
    toast.error(errMsg)
    return false
  }
}

export const createShift = (shiftData) => async (dispatch) => {
  try {
    const res = await API.post('/shifts', shiftData)
    dispatch(addShiftSuccess(res.data.shift))
    toast.success('Shift created successfully')
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to create shift'
    toast.error(errMsg)
    return false
  }
}

export const editShift = (id, shiftData) => async (dispatch) => {
  try {
    const res = await API.put(`/shifts/${id}`, shiftData)
    dispatch(updateShiftSuccess(res.data.shift))
    toast.success('Shift updated successfully')
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to update shift'
    toast.error(errMsg)
    return false
  }
}

export const deleteShift = (id) => async (dispatch) => {
  try {
    await API.delete(`/shifts/${id}`)
    dispatch(deleteShiftSuccess(id))
    toast.success('Shift deleted successfully')
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to delete shift'
    toast.error(errMsg)
    return false
  }
}
