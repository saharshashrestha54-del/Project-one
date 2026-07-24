import API from './config'
import toast from 'react-hot-toast'
import {
  fetchStart, fetchSuccess, fetchFailure,
  addSuccess, updateSuccess, deleteSuccess
} from '../features/employees/employeeAllowanceSlice'

export const getEmployeeAllowances = (employeeId) => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get(`/employees/${employeeId}/allowances`)
    dispatch(fetchSuccess(res.data?.employee_allowances || []))
  } catch (err) {
    const msg = err.response?.data?.message || err.message || 'Failed to load allowances'
    dispatch(fetchFailure(msg))
    toast.error(msg)
  }
}

export const assignAllowanceToEmployee = (employeeId, data) => async (dispatch) => {
  try {
    const res = await API.post(`/employees/${employeeId}/allowances`, data)
    dispatch(addSuccess(res.data?.employee_allowance))
    toast.success('Allowance assigned to employee successfully')
    return true
  } catch (err) {
    toast.error(err.response?.data?.message || err.message || 'Failed to assign allowance')
    return false
  }
}

export const updateEmployeeAllowance = (employeeId, id, data) => async (dispatch) => {
  try {
    const res = await API.put(`/employees/${employeeId}/allowances/${id}`, data)
    dispatch(updateSuccess(res.data?.employee_allowance))
    toast.success('Allowance updated successfully')
    return true
  } catch (err) {
    toast.error(err.response?.data?.message || err.message || 'Failed to update allowance')
    return false
  }
}

export const deleteEmployeeAllowance = (employeeId, id) => async (dispatch) => {
  try {
    await API.delete(`/employees/${employeeId}/allowances/${id}`)
    dispatch(deleteSuccess(id))
    toast.success('Allowance deleted successfully')
    return true
  } catch (err) {
    toast.error(err.response?.data?.message || err.message || 'Failed to delete allowance')
    return false
  }
}
