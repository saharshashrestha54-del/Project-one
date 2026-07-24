import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { getScopedAuditLogsAction } from '../api/auditLogActions'
import { Calendar, Search, RefreshCw, FileText, Activity, TrendingUp, ShieldCheck } from 'lucide-react'

function KpiCard({ icon, label, value, accentColor, sub }) {
  return (
    <div className="kpi-stat-card">
      <div className="kpi-card-accent" style={{ background: accentColor }} />
      <div className="kpi-card-icon" style={{ background: `${accentColor}22` }}>{icon}</div>
      <div className="kpi-main-value" style={{ backgroundImage: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)` }}>{value}</div>
      <div className="kpi-label">{label}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  )
}

function AuditLogs() {
  const dispatch = useDispatch()
  const { logs, loading } = useSelector((state) => state.auditLogs)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')

  useEffect(() => {
    dispatch(getScopedAuditLogsAction())
  }, [dispatch])

  const formatActionName = (action) => {
    if (!action) return '—'
    return action
      .replace(/_/g, ' ')
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  const getActionBadgeClass = (action) => {
    if (action?.includes('APPROVE')) return 'badge-green'
    if (action?.includes('REJECT')) return 'badge-red'
    if (action?.includes('ATTENDANCE')) return 'badge-blue'
    if (action === 'SALARY_INCREMENT') return 'badge-green'
    return 'badge-gray'
  }

  const getLogDetails = (log) => {
    const meta = log.metadata || {}
    const action = log.action || ''

    if (action.includes('ATTENDANCE')) {
      const statusText = action.includes('ABSENT') ? 'Absent' : action.includes('CLOCKED_IN') ? 'Clocked In' : 'Clocked Out'
      let details = `Set ${meta.employeeName || `Employee #${meta.employeeId}`} to ${statusText}`
      if (meta.date) details += ` on ${meta.date}`
      if (meta.clockInTime) details += ` (In: ${meta.clockInTime}`
      if (meta.clockOutTime) details += `, Out: ${meta.clockOutTime})`
      else if (meta.clockInTime) details += ')'
      return details
    }

    if (action.includes('LEAVE')) {
      const verb = action.includes('APPROVE') ? 'Approved' : 'Rejected'
      let details = `${verb} leave request for ${meta.employeeName || `Employee #${meta.employeeId}`}`
      if (meta.leaveType) details += ` (${meta.leaveType})`
      if (meta.startDate && meta.endDate) {
        details += ` from ${meta.startDate.split('T')[0]} to ${meta.endDate.split('T')[0]}`
      }
      return details
    }

    if (action === 'SALARY_INCREMENT') {
      let details = `Increased basic salary of ${meta.employeeName || `Employee #${meta.employeeId}`} from NRs ${Number(meta.previousSalary || 0).toLocaleString()} to NRs ${Number(meta.newSalary || 0).toLocaleString()}`
      if (meta.reason) details += ` (Reason: ${meta.reason})`
      return details
    }

    return JSON.stringify(meta) !== '{}' ? JSON.stringify(meta) : 'No details available'
  }

  const getFilteredLogs = () => {
    return logs.filter(log => {
      const term = search.toLowerCase()
      const performerName = log.users?.name?.toLowerCase() || ''
      const performerEmail = log.users?.email?.toLowerCase() || ''
      const performerRole = log.users?.role?.toLowerCase() || ''
      const details = getLogDetails(log).toLowerCase()
      const action = formatActionName(log.action).toLowerCase()

      const matchesSearch = 
        performerName.includes(term) ||
        performerEmail.includes(term) ||
        performerRole.includes(term) ||
        details.includes(term) ||
        action.includes(term)

      const matchesAction = !actionFilter || log.action === actionFilter

      return matchesSearch && matchesAction
    })
  }

  const actionTypes = Array.from(new Set(logs.map(l => l.action))).filter(Boolean)

  return (
    <DashboardLayout isNonScrollable={true}>
      <div className='topbar'>
        <div className='topbar-title'>Audit Logs</div>
        <button 
          className='btn btn-outline btn-sm' 
          onClick={() => dispatch(getScopedAuditLogsAction())} 
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className='page-content page-content-viewport-locked'>
        {}
        <div className='stats-grid mb-20'>
          <KpiCard
            icon={<Activity size={18} color="#A78BFA" />}
            label="Total Events"
            value={logs.length}
            accentColor="#7C3AED"
            sub="All recorded audit actions"
          />
          <KpiCard
            icon={<TrendingUp size={18} color="#34D399" />}
            label="Salary Increments"
            value={logs.filter(l => l.action === 'SALARY_INCREMENT').length}
            accentColor="#10B981"
            sub="Salary changes logged"
          />
          <KpiCard
            icon={<ShieldCheck size={18} color="#60A5FA" />}
            label="Leave Actions"
            value={logs.filter(l => l.action?.includes('LEAVE')).length}
            accentColor="#3B82F6"
            sub="Approvals & rejections"
          />
          <KpiCard
            icon={<FileText size={18} color="#FCD34D" />}
            label="Attendance Events"
            value={logs.filter(l => l.action?.includes('ATTENDANCE')).length}
            accentColor="#F5A623"
            sub="Clock-in/out adjustments"
          />
        </div>

        <div className="section-label">Filters</div>
        {}
        <div className='card mb-20'>
          <div className='card-body flex-align-center-gap-8' style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div className='flex-align-center-gap-8' style={{ flex: '1', minWidth: '280px' }}>
              <div className='search-input-wrapper' style={{ width: '100%', position: 'relative' }}>
                <Search size={16} className='search-icon' style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type='text'
                  className='input'
                  placeholder='Search by performer name, email, action or details...'
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ width: '100%', paddingLeft: '36px' }}
                />
              </div>
            </div>

            <div className='flex-align-center-gap-8' style={{ minWidth: '200px' }}>
              <select
                className='input'
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                style={{ width: '100%' }}
              >
                <option value=''>All Action Types</option>
                {actionTypes.map(type => (
                  <option key={type} value={type}>{formatActionName(type)}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {}
        <div className='card'>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th>Performer</th>
                  <th>Action</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {getFilteredLogs().map((log) => {
                  const resolvedPerformerRole = log.users?.role ? log.users.role.replace(/_/g, ' ') : 'System'
                  return (
                    <tr key={log.id}>
                      <td>
                        <div className="flex-align-center-gap-8">
                          <div className="bg-avatar-gray attn-avatar text-semibold">
                            {log.users?.name?.charAt(0).toUpperCase() || 'S'}
                          </div>
                          <div>
                            <div className="text-semibold text-xs text-main">{log.users?.name || 'System'}</div>
                            <div className="text-xxs text-muted">{resolvedPerformerRole}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${getActionBadgeClass(log.action)}`}>
                          {formatActionName(log.action)}
                        </span>
                      </td>
                      <td style={{ maxWeight: '400px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                        <div className="text-xs text-main">{getLogDetails(log)}</div>
                      </td>
                      <td>
                        <div className="flex-align-center-gap-8 text-xxs text-muted">
                          <Calendar size={12} />
                          {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                        </div>
                      </td>
                    </tr>
                  )
                })}

                {getFilteredLogs().length === 0 && !loading && (
                  <tr>
                    <td colSpan='4' className='text-center text-muted padding-48'>
                      <FileText size={24} style={{ marginBottom: '8px', color: 'var(--text-muted)' }} />
                      <div>No audit log activities found matching the criteria.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default AuditLogs
