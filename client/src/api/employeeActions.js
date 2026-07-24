import API from './config'
import toast from 'react-hot-toast'
import logger from '../utils/logger'
import { ValidationError, UnexpectedError } from '../exceptions/ClientExceptions'
import {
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
} from '../features/employees/employeeSlice'

const wrapError = (err, fallbackMessage) => {
  const errMsg = err.message || err.response?.data?.message || fallbackMessage
  if (err.name === 'ValidationError' || err.status === 400) {
    return new ValidationError(errMsg, err)
  }
  return new UnexpectedError(errMsg, err)
}

export const getMyProfile = () => async (dispatch) => {
  dispatch(fetchEmployeesStart())
  try {
    const res = await API.get('/employees/me')
    dispatch(setMyProfile(res.data.employee))
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to load profile')
    logger.error(errorInstance.message, errorInstance)
    dispatch(fetchEmployeesFailure(errorInstance.message))
    toast.error(errorInstance.message)
    return false
  }
}

export const updateMyProfile = (formData) => async (dispatch) => {
  try {
    const res = await API.put('/employees/me', formData)
    dispatch(setMyProfile(res.data.employee))
    toast.success('Profile updated successfully')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to update profile')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const getAllEmployees = (page = 1, limit = 100) => async (dispatch) => {
  dispatch(fetchEmployeesStart())
  try {
    const res = await API.get('/employees', { params: { page, limit } })
    
    dispatch(fetchEmployeesSuccess(res.data.data || []))
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to load employees')
    logger.error(errorInstance.message, errorInstance)
    dispatch(fetchEmployeesFailure(errorInstance.message))
    toast.error(errorInstance.message)
    return false
  }
}

export const getActiveEmployees = (page = 1, limit = 100) => async (dispatch) => {
  dispatch(fetchEmployeesStart())
  try {
    const res = await API.get('/employees/active', { params: { page, limit } })
    
    dispatch(fetchEmployeesSuccess(res.data.data || []))
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to load active employees')
    logger.error(errorInstance.message, errorInstance)
    dispatch(fetchEmployeesFailure(errorInstance.message))
    toast.error(errorInstance.message)
    return false
  }
}

export const getEmployeeById = (id) => async (dispatch) => {
  dispatch(fetchEmployeesStart())
  try {
    const res = await API.get(`/employees/${id}`)
    dispatch(setSelectedEmployee(res.data.employee))
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to load employee')
    logger.error(errorInstance.message, errorInstance)
    dispatch(fetchEmployeesFailure(errorInstance.message))
    toast.error(errorInstance.message)
    return false
  }
}

export const createEmployee = (formData) => async (dispatch) => {
  try {
    const res = await API.post('/employees', formData)
    dispatch(addEmployee(res.data.employee))
    toast.success('Employee added successfully')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to add employee')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const editEmployee = (id, formData) => async (dispatch) => {
  try {
    const res = await API.put(`/employees/${id}`, formData)
    dispatch(updateEmployee(res.data.employee))
    toast.success('Employee updated successfully')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to update employee')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const terminateEmployee = (id, reason, terminationDate) => async (dispatch) => {
  try {
    const res = await API.patch(`/employees/${id}/terminate`, { reason, termination_date: terminationDate })
    dispatch(updateEmployee(res.data.employee))
    toast.success('Employee terminated')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to terminate employee')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const removeEmployee = (id) => async (dispatch) => {
  try {
    await API.delete(`/employees/${id}`)
    dispatch(deleteEmployee(id))
    toast.success('Employee removed successfully')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to remove employee')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const getTenantStructure = () => async (dispatch) => {
  try {
    const res = await API.get('/employees/structure')
    dispatch(setStructure(res.data.branches || []))
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to load structure')
    logger.error(errorInstance.message, errorInstance)
    return false
  }
}

export const assignShiftToGroupAction = (groupId, shiftId, confirmOverwrite = false) => async () => {
  try {
    const payload = {
      group_id: Number(groupId),
      confirm_overwrite: confirmOverwrite
    }

if (shiftId !== undefined && shiftId !== null) {

payload.shift_id = shiftId === '' ? null : Number(shiftId)
    }
    
    const res = await API.put('/employees/assign-shift-group', payload)
    
    if (res?.data && res.data.warning) {
      return { warning: true, message: res.data.message, count: res.data.count, names: res.data.names }
    }
    
    toast.success('Shift assigned to group successfully')
    return { success: true }
  } catch (err) {
    toast.error(err.response?.data?.message || err.message || 'Failed to assign shift to group')
    return { error: true }
  }
}

export const getEmployeeGroups = () => async (dispatch) => {
  try {
    const res = await API.get('/employee-groups')
    dispatch(setGroups(res.data || []))
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to fetch groups')
    logger.error(errorInstance.message, errorInstance)
    return false
  }
}

export const createEmployeeGroup = (groupData) => async (dispatch) => {
  try {
    const res = await API.post('/employee-groups', groupData)
    dispatch(addGroup(res.data))
    toast.success('Group created successfully')
    return res.data
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to create group')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return null
  }
}

export const deleteEmployeeGroup = (id) => async (dispatch) => {
  try {
    await API.delete(`/employee-groups/${id}`)
    dispatch(removeGroup(id))
    toast.success('Group deleted successfully')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to delete group')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const addEmployeeGroupMembers = (groupId, employeeIds) => async (dispatch) => {
  try {
    const res = await API.post(`/employee-groups/${groupId}/members`, { employee_ids: employeeIds })
    dispatch(updateGroup(res.data))
    dispatch(getAllEmployees())
    toast.success('Members added to group successfully')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to add group members')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const removeEmployeeGroupMember = (groupId, employeeId) => async (dispatch) => {
  try {
    await API.delete(`/employee-groups/${groupId}/members/${employeeId}`)
    dispatch(getEmployeeGroups())
    toast.success('Member removed from group')
    return true
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to remove group member')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return false
  }
}

export const getBirthdayAlerts = () => async () => {
  try {
    const res = await API.get('/employees/birthdays')
    return {
      birthdays: res.data.birthdays || [],
      upcoming: res.data.upcoming || []
    }
  } catch (err) {
    logger.error('Failed to load birthday alerts', err)
    return { birthdays: [], upcoming: [] }
  }
}

export const getEmployeeSalaryHistory = (id) => async () => {
  try {
    const res = await API.get(`/employees/${id}/salary-history`)
    return res.data.history || []
  } catch (err) {
    const errorInstance = wrapError(err, 'Failed to load salary history')
    logger.error(errorInstance.message, errorInstance)
    toast.error(errorInstance.message)
    return []
  }
}
