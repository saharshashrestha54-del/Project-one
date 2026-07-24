import API from './config'
import toast from 'react-hot-toast'
import {
  fetchStart, fetchError,
  setMyLeaves, addLeave, updateLeave,
  setMyBalance, setAllBalances, updateBalance,
  setLeaveTypes, addLeaveType, removeLeaveType,
  setGroups, addGroup, removeGroup,
  setPublicHolidays, addPublicHoliday, removePublicHoliday,
  setPendingLeaves, setAllLeaves
} from '../features/leaves/leaveSlice'

export const getMyLeaves = (page = 1, limit = 100) => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leaves/me', { params: { page, limit } })
    dispatch(setMyLeaves(res.data))
  } catch (err) {
    dispatch(fetchError(err.message))
    toast.error('Failed to load leave history')
  }
}

export const getMyBalance = (year) => async (dispatch) => {
  try {
    const res = await API.get('/leaves/my-balance', { params: { year } })
    dispatch(setMyBalance(res.data))
  } catch {
    
  }
}

export const applyLeave = (formData) => async (dispatch) => {
  try {
    const res = await API.post('/leaves/apply', formData)
    dispatch(addLeave(res.data))
    toast.success('Leave application submitted successfully')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to apply for leave')
    return false
  }
}

export const cancelLeave = (id) => async (dispatch) => {
  try {
    const res = await API.patch(`/leaves/${id}/cancel`)
    dispatch(updateLeave(res.data))
    if (res.data.status === 'CANCELLATION_PENDING') {
      toast.success('Leave cancellation request submitted for approval')
    } else {
      toast.success('Leave request cancelled successfully')
    }
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to cancel leave')
    return false
  }
}

export const getPublicHolidays = (year) => async (dispatch) => {
  try {
    const res = await API.get('/leaves/public-holidays', { params: { year } })
    dispatch(setPublicHolidays(res.data))
  } catch {  }
}

export const getPendingLeaves = () => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leaves/pending')
    dispatch(setPendingLeaves(res.data))
  } catch (err) {
    dispatch(fetchError(err.message))
    toast.error('Failed to load pending leaves')
  }
}

export const getAllLeaves = () => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leaves/all')
    dispatch(setAllLeaves(res.data))
  } catch (err) {
    dispatch(fetchError(err.message))
  }
}

export const deptHeadReview = (id, action, note, isCancellation = false) => async (dispatch) => {
  try {
    const res = await API.patch(`/leaves/${id}/dept-review`, { action, note })
    dispatch(updateLeave(res.data))
    const subject = isCancellation ? 'Leave cancellation request' : 'Leave request'
    const statusText = action === 'approve' ? 'approved' : 'rejected'
    toast.success(`${subject} ${statusText} (step 1)`)
    return true
  } catch (err) {
    toast.error(err.message || 'Action failed')
    return false
  }
}

export const hrReview = (id, action, note, isCancellation = false) => async (dispatch) => {
  try {
    const res = await API.patch(`/leaves/${id}/hr-review`, { action, note })
    dispatch(updateLeave(res.data))
    const subject = isCancellation ? 'Leave cancellation request' : 'Leave request'
    const statusText = action === 'approve'
      ? (isCancellation ? 'finally approved (leave cancelled)' : 'finally approved')
      : 'rejected'
    toast.success(`${subject} ${statusText}`)
    return true
  } catch (err) {
    toast.error(err.message || 'Action failed')
    return false
  }
}

export const getLeaveTypes = () => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leaves/types')
    dispatch(setLeaveTypes(res.data))
  } catch (err) {
    dispatch(fetchError(err.message))
  }
}

export const createLeaveType = (data) => async (dispatch) => {
  try {
    const res = await API.post('/leaves/types', data)
    dispatch(addLeaveType(res.data))
    toast.success('Leave type created')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to create leave type')
    return false
  }
}

export const deleteLeaveType = (id) => async (dispatch) => {
  try {
    await API.delete(`/leaves/types/${id}`)
    dispatch(removeLeaveType(id))
    toast.success('Leave type deleted')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to delete leave type')
    return false
  }
}

export const getLeaveGroups = () => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leaves/groups')
    dispatch(setGroups(res.data))
  } catch (err) {
    dispatch(fetchError(err.message))
  }
}

export const createLeaveGroup = (data) => async (dispatch) => {
  try {
    const res = await API.post('/leaves/groups', data)
    dispatch(addGroup(res.data))
    toast.success('Group created')
    return res.data
  } catch (err) {
    toast.error(err.message || 'Failed to create group')
    return null
  }
}

export const deleteLeaveGroup = (id) => async (dispatch) => {
  try {
    await API.delete(`/leaves/groups/${id}`)
    dispatch(removeGroup(id))
    toast.success('Group deleted')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to delete group')
    return false
  }
}

export const addGroupMembers = (groupId, employeeIds) => async (dispatch) => {
  try {
    await API.post(`/leaves/groups/${groupId}/members`, { employee_ids: employeeIds })
    toast.success('Members added to group')
    
    const res = await API.get('/leaves/groups')
    dispatch(setGroups(res.data))
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to add members')
    return false
  }
}

export const removeGroupMember = (groupId, employeeId) => async (dispatch) => {
  try {
    await API.delete(`/leaves/groups/${groupId}/members/${employeeId}`)
    const res = await API.get('/leaves/groups')
    dispatch(setGroups(res.data))
    toast.success('Member removed')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to remove member')
    return false
  }
}

export const getAllBalances = (year) => async (dispatch) => {
  dispatch(fetchStart())
  try {
    const res = await API.get('/leaves/balances', { params: { year } })
    dispatch(setAllBalances(res.data))
  } catch (err) {
    dispatch(fetchError(err.message))
  }
}

export const allocateToEmployee = (data) => async (dispatch) => {
  try {
    const res = await API.post('/leaves/balances/allocate', data)
    dispatch(updateBalance(res.data))
    toast.success('Leave balance allocated')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to allocate')
    return false
  }
}

export const allocateToGroup = (data) => async () => {
  try {
    await API.post('/leaves/balances/allocate-group', data)
    toast.success(`Leave balance allocated to group (${data.total_allocated} days each)`)
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to allocate to group')
    return false
  }
}

export const createPublicHoliday = (data) => async (dispatch) => {
  try {
    const res = await API.post('/leaves/public-holidays', data)
    dispatch(addPublicHoliday(res.data))
    toast.success('Public holiday added')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to add holiday')
    return false
  }
}

export const deletePublicHoliday = (id) => async (dispatch) => {
  try {
    await API.delete(`/leaves/public-holidays/${id}`)
    dispatch(removePublicHoliday(id))
    toast.success('Holiday deleted')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to delete holiday')
    return false
  }
}

export const grantInstantEmployeeLeave = (data) => async () => {
  try {
    await API.post('/leaves/instant-employee', data)
    toast.success('Instant leave granted successfully')
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to grant instant leave')
    return false
  }
}

export const grantInstantGroupLeave = (data) => async () => {
  try {
    const res = await API.post('/leaves/instant-group', data)
    toast.success(`Instant leave granted to ${res.data?.count || 0} group members`)
    return true
  } catch (err) {
    toast.error(err.message || 'Failed to grant instant group leave')
    return false
  }
}