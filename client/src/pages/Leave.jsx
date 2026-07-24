import { useEffect, useState, useMemo, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import DashboardLayout from '../components/layout/DashboardLayout'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'
import NepaliDate from 'nepali-date-converter'
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, Info, Palmtree, HeartPulse, Compass, Baby, Sun, SunDim } from 'lucide-react'
import ConfirmationModal from '../components/ConfirmationModal'
import { getMyLeaves, applyLeave, cancelLeave, getMyBalance, getLeaveTypes, getPublicHolidays } from '../api/leaveActions'
import { getActiveEmployees } from '../api/employeeActions'
import { formatDate } from '../utils/dateHelper'

const initialForm = {
  start_date: null,
  end_date: null,
  reason: '',
  leave_type_id: '',
  duration_type: 'FULL_DAY',
  half_day_period: 'FIRST_HALF',
  handover_to_employee_id: '',
  handover_notes: ''
}

const STATUS_STYLES = {
  PENDING:                    { cls: 'badge-amber',  icon: <Clock size={12} /> },
  CANCELLATION_PENDING:       { cls: 'badge-amber',  icon: <Clock size={12} /> },
  DEPT_APPROVED:              { cls: 'badge-blue',   icon: <CheckCircle size={12} /> },
  CANCELLATION_DEPT_APPROVED: { cls: 'badge-blue',   icon: <CheckCircle size={12} /> },
  APPROVED:                   { cls: 'badge-green',  icon: <CheckCircle size={12} /> },
  REJECTED:                   { cls: 'badge-red',    icon: <XCircle size={12} /> },
  CANCELLED:                  { cls: 'badge-gray',   icon: <AlertCircle size={12} /> },
}

function getLeaveTypeTheme(name) {
  const lowercase = (name || '').toLowerCase();
  if (lowercase.includes('sick')) {
    return {
      icon: <HeartPulse size={22} />,
      colorClass: 'sick-theme',
      gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(239, 68, 68, 0.02))',
      border: 'rgba(239, 68, 68, 0.25)',
      indicator: '#ef4444'
    };
  }
  if (lowercase.includes('casual')) {
    return {
      icon: <Compass size={22} />,
      colorClass: 'casual-theme',
      gradient: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(59, 130, 246, 0.02))',
      border: 'rgba(59, 130, 246, 0.25)',
      indicator: '#3b82f6'
    };
  }
  if (lowercase.includes('annual') || lowercase.includes('vacation')) {
    return {
      icon: <Palmtree size={22} />,
      colorClass: 'annual-theme',
      gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(16, 185, 129, 0.02))',
      border: 'rgba(16, 185, 129, 0.25)',
      indicator: '#10b981'
    };
  }
  if (lowercase.includes('maternity') || lowercase.includes('paternity') || lowercase.includes('parental')) {
    return {
      icon: <Baby size={22} />,
      colorClass: 'parental-theme',
      gradient: 'linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(139, 92, 246, 0.02))',
      border: 'rgba(139, 92, 246, 0.25)',
      indicator: '#8b5cf6'
    };
  }
  return {
    icon: <Calendar size={22} />,
    colorClass: 'default-theme',
    gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(245, 158, 11, 0.02))',
    border: 'rgba(245, 158, 11, 0.25)',
    indicator: 'var(--gold, #d4af37)'
  };
}

function statusBadge(status) {
  const s = STATUS_STYLES[status] || { cls: 'badge-gray', icon: null }
  let label = status
  if (status === 'DEPT_APPROVED') label = 'Dept Approved'
  else if (status === 'CANCELLATION_PENDING') label = 'Cancellation Pending'
  else if (status === 'CANCELLATION_DEPT_APPROVED') label = 'Cancellation Approved (Dept)'
  return (
    <span className={`badge ${s.cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      {s.icon} {label}
    </span>
  )
}

export default function Leave() {
  const dispatch = useDispatch()
  const { user } = useSelector(state => state.auth)
  const { leaves, myBalance, leaveTypes, publicHolidays, loading, leavesPagination } = useSelector(state => state.leaves)
  const { employees } = useSelector(state => state.employees)
  const { workDays } = useSelector(state => state.attendance)
  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [confirmCancelId, setConfirmCancelId] = useState(null)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const dateType = user?.date_format || 'AD'
  const currentYear = user?.date_format === 'BS' ? new NepaliDate().getYear() : new Date().getFullYear()

  const [sortField, setSortField] = useState(null)
  const [sortDirection, setSortDirection] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState(leavesPagination)
  const ITEMS_PER_PAGE = 10

  const handleSort = useCallback((field) => {
    setSortField(prevSortField => {
      const isDefaultAsc = ['type', 'reason', 'status', 'step1', 'step2'].includes(field)
      
      if (prevSortField !== field) {
        setSortDirection(isDefaultAsc ? 'asc' : 'desc')
        return field
      }
      
      setSortDirection(prevDir => {
        if (prevDir === (isDefaultAsc ? 'asc' : 'desc')) {
          return isDefaultAsc ? 'desc' : 'asc'
        } else {
          setSortField(null)
          return null
        }
      })
      return prevSortField
    })
  }, [])

  const getSortedLeaves = useMemo(() => {
    if (!sortField || !sortDirection) return leaves

    return [...leaves].sort((a, b) => {
      let valA, valB
      if (sortField === 'type') {
        valA = (a.leave_type_name || '').toLowerCase()
        valB = (b.leave_type_name || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'dates') {
        valA = new Date(a.start_date).getTime()
        valB = new Date(b.start_date).getTime()
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      if (sortField === 'days') {
        valA = Number(a.days_requested) || 0
        valB = Number(b.days_requested) || 0
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      if (sortField === 'reason') {
        valA = (a.reason || '').toLowerCase()
        valB = (b.reason || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'step1') {
        valA = (a.dept_head_status || '').toLowerCase()
        valB = (b.dept_head_status || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'step2') {
        valA = (a.hr_status || '').toLowerCase()
        valB = (b.hr_status || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'status') {
        valA = (a.status || '').toLowerCase()
        valB = (b.status || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      return 0
    })
  }, [leaves, sortField, sortDirection])

useEffect(() => {
    dispatch(getMyLeaves(currentPage, ITEMS_PER_PAGE))
    dispatch(getMyBalance(currentYear))
    dispatch(getLeaveTypes())
    dispatch(getPublicHolidays(currentYear))
    dispatch(getActiveEmployees())
  }, [dispatch, currentPage, currentYear])

  useEffect(() => {
    setPagination(leavesPagination)
  }, [leavesPagination])

  const handleChange = useCallback(e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value })), [])
  const handleDateChange = useCallback((date, field) => setForm(prev => ({ ...prev, [field]: date })), [])

const previewDays = useMemo(() => {
    if (!form.start_date) return null
    if (form.duration_type === 'HALF_DAY') return 0.5
    if (!form.end_date) return null
    const holidaySet = new Set(publicHolidays.map(h => new Date(h.date).toLocaleDateString('en-CA')))
    let count = 0
    const cur = new Date(form.start_date)
    const end = new Date(form.end_date)
    cur.setHours(0, 0, 0, 0); end.setHours(0, 0, 0, 0)
    while (cur <= end) {
      const dow = cur.getDay()
      const ds = cur.toLocaleDateString('en-CA')
      
      if (workDays.includes(dow) && !holidaySet.has(ds)) count++
      cur.setDate(cur.getDate() + 1)
    }
    return count
  }, [form.start_date, form.end_date, form.duration_type, publicHolidays, workDays])

const selectedBalance = myBalance.find(b => b.leave_type_id === Number(form.leave_type_id))
  const willBeExtra = selectedBalance && previewDays > (selectedBalance.total_allocated - selectedBalance.used)

  const handleApply = async (e) => {
    e.preventDefault()
    if (!form.start_date || !form.end_date) return toast.error('Please select both dates')
    const fmt = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().split('T')[0] }
    setSubmitting(true)
    const ok = await dispatch(applyLeave({
      ...form,
      start_date: fmt(form.start_date),
      end_date: form.duration_type === 'HALF_DAY' ? fmt(form.start_date) : fmt(form.end_date),
      duration_type: form.duration_type,
      half_day_period: form.duration_type === 'HALF_DAY' ? form.half_day_period : null,
      leave_type_id: form.leave_type_id ? Number(form.leave_type_id) : null,
      handover_to_employee_id: form.handover_to_employee_id ? Number(form.handover_to_employee_id) : null,
    }))
    setSubmitting(false)
    if (ok) { setForm(initialForm); dispatch(getMyBalance(currentYear)) }
  }

  const handleCancel = useCallback((id) => {
    setConfirmCancelId(id)
    setShowCancelModal(true)
  }, [])

  const handleConfirmCancel = useCallback(async () => {
    if (confirmCancelId) {
      await dispatch(cancelLeave(confirmCancelId))
      dispatch(getMyBalance(currentYear))
      setShowCancelModal(false)
      setConfirmCancelId(null)
    }
  }, [confirmCancelId, dispatch, currentYear])

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>My Leaves</div>
        {loading && <span className='badge badge-amber'>Loading</span>}
      </div>

      <div className='page-content'>

        <div className="leave-split-layout" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', alignItems: 'start', marginBottom: '16px' }}>
          {}
          <div className='card' style={{ margin: 0, padding: '16px' }}>
            <div className='card-header' style={{ padding: '0 0 10px 0', marginBottom: '10px' }}>
              <div className='card-title' style={{ fontSize: '14px', fontWeight: 'bold' }}>Apply for Leave</div>
            </div>
            <form onSubmit={handleApply} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div className='input-group' style={{ gridColumn: 'span 2' }}>
                <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>Leave Type</label>
                <select className='input' name='leave_type_id' value={form.leave_type_id} onChange={handleChange} style={{ height: '32px', fontSize: '12px', padding: '0 8px' }}>
                  <option value=''>Select type (optional)</option>
                  {leaveTypes.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {t.paid_type === 'HALF' ? ' (Half Paid)' : (!t.is_paid || t.paid_type === 'NONE') ? ' (Unpaid)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className='input-group' style={{ gridColumn: 'span 2' }}>
                <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>Duration</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${form.duration_type === 'FULL_DAY' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ flex: 1, padding: '4px 8px', fontSize: '11px', height: '30px' }}
                    onClick={() => setForm({ ...form, duration_type: 'FULL_DAY' })}
                  >
                    Full Day
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${form.duration_type === 'HALF_DAY' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ flex: 1, padding: '4px 8px', fontSize: '11px', height: '30px' }}
                    onClick={() => setForm({ ...form, duration_type: 'HALF_DAY', end_date: form.start_date })}
                  >
                    Half Day
                  </button>
                </div>
              </div>

              {form.duration_type === 'HALF_DAY' && (
                <div className='input-group' style={{ gridColumn: 'span 2' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${form.half_day_period === 'FIRST_HALF' ? 'btn-gold' : 'btn-outline'}`}
                      style={{ flex: 1, padding: '2px 6px', fontSize: '10px', height: '26px' }}
                      onClick={() => setForm({ ...form, half_day_period: 'FIRST_HALF' })}
                    >
                      First Half
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${form.half_day_period === 'SECOND_HALF' ? 'btn-gold' : 'btn-outline'}`}
                      style={{ flex: 1, padding: '2px 6px', fontSize: '10px', height: '26px' }}
                      onClick={() => setForm({ ...form, half_day_period: 'SECOND_HALF' })}
                    >
                      Second Half
                    </button>
                  </div>
                </div>
              )}

              <div className='input-group' style={{ gridColumn: form.duration_type === 'HALF_DAY' ? 'span 2' : 'span 1' }}>
                <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>{form.duration_type === 'HALF_DAY' ? 'Date' : 'Start Date'}</label>
                <div className='date-picker-wrapper' style={{ height: '32px' }}>
                  {dateType === 'AD' ? (
                    <DatePicker selected={form.start_date} onChange={d => handleDateChange(d, 'start_date')}
                      minDate={new Date()} className='input' placeholderText='Select date' required style={{ height: '32px', fontSize: '12px' }} />
                  ) : (
                    <NepaliDatePicker selected={form.start_date} onChange={d => handleDateChange(d, 'start_date')}
                      placeholderText='Select date' minDate={new Date()} required />
                  )}
                  {dateType === 'AD' && <Calendar className='date-icon' size={14} style={{ top: '8px' }} />}
                </div>
              </div>

              {form.duration_type !== 'HALF_DAY' && (
                <div className='input-group' style={{ gridColumn: 'span 1' }}>
                  <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>End Date</label>
                  <div className='date-picker-wrapper' style={{ height: '32px' }}>
                    {dateType === 'AD' ? (
                      <DatePicker selected={form.end_date} onChange={d => handleDateChange(d, 'end_date')}
                        minDate={form.start_date || new Date()} className='input' placeholderText='Select date' required style={{ height: '32px', fontSize: '12px' }} />
                    ) : (
                      <NepaliDatePicker selected={form.end_date} onChange={d => handleDateChange(d, 'end_date')}
                        placeholderText='Select date' minDate={form.start_date || new Date()} required />
                    )}
                    {dateType === 'AD' && <Calendar className='date-icon' size={14} style={{ top: '8px' }} />}
                  </div>
                </div>
              )}

              {}
              {previewDays !== null && (
                <div style={{ gridColumn: 'span 2' }}>
                  <div className={`leave-preview-banner ${willBeExtra ? 'extra' : 'standard'}`} style={{ padding: '6px 10px', fontSize: '11px', margin: 0 }}>
                    <span>
                      <strong>{previewDays} day{previewDays !== 1 ? 's' : ''}</strong> will be deducted
                      {willBeExtra && <span style={{ color: 'var(--danger)', marginLeft: 6 }}>⚠ Exceeds balance</span>}
                    </span>
                  </div>
                </div>
              )}

              <div className='input-group' style={{ gridColumn: 'span 2' }}>
                <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>Reason *</label>
                <input className='input' name='reason' value={form.reason} onChange={handleChange} required maxLength={1000} style={{ height: '32px', fontSize: '12px', padding: '0 8px' }} />
              </div>

              <div className='input-group' style={{ gridColumn: 'span 1' }}>
                <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>Handover To</label>
                <select className='input' name='handover_to_employee_id' value={form.handover_to_employee_id} onChange={handleChange} style={{ height: '32px', fontSize: '12px', padding: '0 8px' }}>
                  <option value=''>Select (optional)</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>
                  ))}
                </select>
              </div>

              <div className='input-group' style={{ gridColumn: 'span 1' }}>
                <label className='input-label' style={{ marginBottom: '3px', fontSize: '11px' }}>Handover Notes</label>
                <input className='input' name='handover_notes' value={form.handover_notes} onChange={handleChange} maxLength={500} style={{ height: '32px', fontSize: '12px', padding: '0 8px' }} />
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', gap: '8px', marginTop: '4px' }}>
                <button type='submit' className='btn btn-gold btn-sm' style={{ flex: 1, height: '32px', fontSize: '12px' }} disabled={submitting}>
                  {submitting ? 'Submitting…' : 'Submit'}
                </button>
                <button type='button' className='btn btn-outline btn-sm' style={{ height: '32px', fontSize: '12px' }} onClick={() => setForm(initialForm)}>Reset</button>
              </div>
            </form>
          </div>

          {}
          {myBalance.length > 0 && (
            <div className='card' style={{ margin: 0, padding: '16px' }}>
              <div className='card-header' style={{ padding: '0 0 10px 0', marginBottom: '10px' }}>
                <div className='card-title' style={{ fontSize: '14px', fontWeight: 'bold' }}>My Leave Balances</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '10px' }}>
                {myBalance.map(b => {
                  const theme = getLeaveTypeTheme(b.leave_type_name)
                  const percentage = b.total_allocated > 0 ? Math.round((b.remaining / b.total_allocated) * 100) : 0
                  return (
                    <div 
                      key={b.id} 
                      className={`card leave-premium-card ${theme.colorClass}`}
                      style={{
                        background: theme.gradient,
                        borderColor: theme.border,
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        position: 'relative',
                        overflow: 'hidden',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        margin: 0,
                        boxShadow: 'none'
                      }}
                    >
                      <div className='leave-card-glow' style={{ backgroundColor: theme.indicator, top: '-20px', right: '-20px', width: '60px', height: '60px', filter: 'blur(30px)' }} />
                      <div className='leave-card-top-row' style={{ marginBottom: '6px', gap: '6px' }}>
                        <span className='leave-card-type-name' style={{ fontSize: '12px', fontWeight: '600' }}>{b.leave_type_name}</span>
                        <div className='leave-card-icon-wrap' style={{ width: '24px', height: '24px', borderRadius: '6px', color: theme.indicator, background: `${theme.indicator}15` }}>
                          {theme.icon ? <span style={{ transform: 'scale(0.7)', display: 'inline-flex' }}>{theme.icon}</span> : null}
                        </div>
                      </div>
                      <div className='leave-card-main-row' style={{ marginBottom: '4px' }}>
                        <span className='leave-card-big-value' style={{ color: theme.indicator, fontSize: '20px', fontWeight: '700' }}>{b.remaining}</span>
                        <span className='leave-card-slash-total' style={{ fontSize: '10px' }}>/ {b.total_allocated}</span>
                      </div>
                      <span className='leave-card-footer-text' style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.3px', opacity: 0.8 }}>Days Left</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {}
        <div className='card'>
          <div className='card-header flex-wrap-gap-10'>
            <div className='card-title'>My Leave History</div>
            <div className='flex-wrap-align-center-gap-8'>
              <input
                className="input w-200 p-6-12 text-xs"
                placeholder="Search type, reason…"
                value={searchText}
                onChange={e => { setSearchText(e.target.value); setCurrentPage(1) }}
              />
              <div className="attn-filter-group">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'pending', label: 'Pending' },
                  { key: 'approved', label: 'Approved' },
                  { key: 'rejected', label: 'Rejected' },
                  { key: 'cancelled', label: 'Cancelled' },
                ].map(opt => (
                  <button
                    key={opt.key}
                    className={`btn btn-sm ${filterStatus === opt.key ? 'btn-gold' : 'btn-outline'}`}
                    onClick={() => { setFilterStatus(opt.key); setCurrentPage(1) }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort('type')} className='table-sort-header'>
                    Type <span className='sort-indicator'>{sortField === 'type' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('dates')} className='table-sort-header'>
                    Dates <span className='sort-indicator'>{sortField === 'dates' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('days')} className='table-sort-header'>
                    Days <span className='sort-indicator'>{sortField === 'days' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('reason')} className='table-sort-header'>
                    Reason <span className='sort-indicator'>{sortField === 'reason' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('step1')} className='table-sort-header'>
                    Step 1 (Dept) <span className='sort-indicator'>{sortField === 'step1' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('step2')} className='table-sort-header'>
                    Step 2 (HR) <span className='sort-indicator'>{sortField === 'step2' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('status')} className='table-sort-header'>
                    Status <span className='sort-indicator'>{sortField === 'status' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                  </th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {getSortedLeaves.map(l => (
                  <tr key={l.id}>
                    <td>
                      <span style={{ fontWeight: 500 }}>{l.leave_type_name || '—'}</span>
                      {l.is_extra && <span className='badge badge-red' style={{ marginLeft: 6, fontSize: 10 }}>Extra</span>}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDate(l.start_date, user?.date_format)} → {formatDate(l.end_date, user?.date_format)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {Number(l.days_requested) === 0.5 ? '½' : l.days_requested}
                      {l.duration_type === 'HALF_DAY' && <span style={{ fontSize: '9px', color: 'var(--text3)', display: 'block' }}>Half Day</span>}
                    </td>
                    <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.reason}</td>
                    <td>
                      <span className={`badge ${l.dept_head_status === 'APPROVED' ? 'badge-green' : l.dept_head_status === 'REJECTED' ? 'badge-red' : 'badge-amber'}`} style={{ fontSize: 11 }}>
                        {l.dept_head_status}
                      </span>
                      {l.dept_head_name && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{l.dept_head_name}</div>}
                    </td>
                    <td>
                      {l.dept_head_status === 'APPROVED' ? (
                        <>
                          <span className={`badge ${l.hr_status === 'APPROVED' ? 'badge-green' : l.hr_status === 'REJECTED' ? 'badge-red' : 'badge-amber'}`} style={{ fontSize: 11 }}>
                            {l.hr_status}
                          </span>
                          {l.hr_reviewer_name && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{l.hr_reviewer_name}</div>}
                        </>
                      ) : <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Awaiting step 1</span>}
                    </td>
                    <td>{statusBadge(l.status)}</td>
                    <td>
                      {l.status === 'PENDING' && (
                        <button className='btn btn-outline btn-sm' style={{ fontSize: 11 }} onClick={() => handleCancel(l.id)}>
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {leaves.length === 0 && (
                  <tr><td colSpan='8' className='p-12 text-muted text-align-center'>No leave requests found</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className='flex-between-center mt-12 pt-10 border-top-1'>
            <span className='text-sm text-muted text-xxs'>
              {pagination ? `Showing ${(pagination.page - 1) * pagination.limit + 1}-${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total} records` : 'Loading pagination...'}
            </span>
            <div className='flex-align-center-gap-8'>
              {filterStatus !== 'all' && (
                <button className='btn btn-outline btn-sm' onClick={() => { setFilterStatus('all'); setCurrentPage(1) }}>
                  Clear Filter
                </button>
              )}
              <div className='pagination-controls'>
                <button 
                  className='btn btn-outline btn-sm' 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={!pagination || currentPage === 1}
                >
                  ← Prev
                </button>
                <span className='text-xs text-muted' style={{ padding: '0 8px' }}>
                  Page {currentPage} of {pagination ? pagination.totalPages : 1}
                </span>
                <button 
                  className='btn btn-outline btn-sm' 
                  onClick={() => setCurrentPage(p => p + 1)}
                  disabled={!pagination || currentPage >= pagination.totalPages}
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ConfirmationModal
        isOpen={showCancelModal}
        onClose={() => { setShowCancelModal(false); setConfirmCancelId(null); }}
        onConfirm={handleConfirmCancel}
        title="Cancel Pending Leave Request"
        message="Are you sure you want to cancel this pending leave request?"
        confirmText="Yes, Cancel"
        cancelText="No, Keep"
        type="warning"
      />
    </DashboardLayout>
  )
}
