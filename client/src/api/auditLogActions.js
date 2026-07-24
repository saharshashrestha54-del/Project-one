import API from './config'
import {
  fetchLogsStart,
  fetchLogsSuccess,
  fetchLogsFailure,
} from '../features/auditLogs/auditLogSlice'

export const getScopedAuditLogsAction = () => async (dispatch) => {
  dispatch(fetchLogsStart())
  try {
    const res = await API.get('/audit-logs')
    dispatch(fetchLogsSuccess(res.data || []))
    return true
  } catch (err) {
    const errMsg = err.message || 'Failed to load audit logs'
    dispatch(fetchLogsFailure(errMsg))
    return false
  }
}
