import API from './config'
import toast from 'react-hot-toast'
import {
  fetchSalariesStart,
  fetchSalariesSuccess,
  fetchSalariesFailure,
  addSalary,
  updateSalary,
} from '../features/salaries/salarySlice'

export const getAllSalaries = () => async (dispatch) => {
  dispatch(fetchSalariesStart())
  try {
    const res = await API.get('/salaries')
    dispatch(fetchSalariesSuccess(res.data.payments || []))
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to load salaries'
    dispatch(fetchSalariesFailure(errMsg))
    toast.error(errMsg)
  }
}

export const getMySalaries = () => async (dispatch) => {
  dispatch(fetchSalariesStart())
  try {
    const res = await API.get('/salaries/me')
    dispatch(fetchSalariesSuccess(res.data.payments || []))
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to load salaries'
    dispatch(fetchSalariesFailure(errMsg))
    toast.error(errMsg)
  }
}

export const createSalary = (formData) => async (dispatch) => {
  try {
    const res = await API.post('/salaries', formData)
    dispatch(addSalary(res.data.payment))
    toast.success('Salary payment added')
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to add salary payment'
    toast.error(errMsg)
    return false
  }
}

export const updateSalaryStatus = (id, status) => async (dispatch) => {
  try {
    const res = await API.patch(`/salaries/${id}/status`, { status })
    dispatch(updateSalary(res.data.payment))
    toast.success('Status updated')
    return true
  } catch (err) {
    const errMsg = err.message || err.response?.data?.message || 'Failed to update status'
    toast.error(errMsg)
    return false
  }
}
