import { useEffect, useState, useMemo, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import DashboardLayout from '../components/layout/DashboardLayout'
import { RefreshCw, CheckCircle, XCircle, ArrowRightCircle, Settings, Users, FileText, Send, TrendingUp, Banknote, RotateCcw, Trash2, Zap, Shield, Calendar, ChevronLeft, ChevronRight, Info } from 'lucide-react'
import {
  getEligibleEmployees,
  getSettlements,
  getSettlementSummary,
  createSettlement,
  approveSettlement,
  rejectSettlement,
  bulkApproveSettlements,
  processSettlements,
  updateLeaveTypePolicy,
  resetSettlement as resetSettlementAction
} from '../api/leaveSettlementActions'
import { clearSettlements } from '../features/leaveSettlements/leaveSettlementSlice'
import { getLeaveTypes } from '../api/leaveActions'
import ConfirmationModal from '../components/ConfirmationModal'
import NepaliDate from 'nepali-date-converter'

function LeaveSettlements() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { settlements, eligibleEmployees, summary, loading } = useSelector((state) => state.leaveSettlements)
  const { leaveTypes } = useSelector((state) => state.leaves)

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

const fiscalYearOptions = useMemo(() => {
    const opts = []
    const currentYear = user?.date_format === 'BS' 
      ? new NepaliDate(new Date()).getYear() 
      : new Date().getFullYear()
    for (let y = currentYear; y >= currentYear - 5; y--) {
      opts.push(String(y))
    }
    return opts
  }, [user?.date_format])

const monthOptions = useMemo(() => {
    return user?.date_format === 'BS' 
      ? ['Baishakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra']
      : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  }, [user?.date_format])

  const getPolicyCaps = (leaveTypeId, remaining, empAllowEncashment) => {
    const lt = leaveTypes.find(t => t.id === leaveTypeId)
    const rawMaxCarry = lt?.max_carry_forward || 365
    const rawMaxEncash = lt?.max_encash_days || 365
    const minBalEncash = lt?.encash_min_balance || 0
    const allowEncash = empAllowEncashment ?? (lt?.allow_encashment || lt?.year_end_policy === 'ENCASH' || (lt?.max_encash_days || 0) > 0)
    return {
      maxCarry: Math.min(rawMaxCarry, remaining),
      maxEncash: Math.min(rawMaxEncash, remaining),
      rawMaxCarry,
      rawMaxEncash,
      minBalEncash,
      allowEncash,
      encashEligible: allowEncash && remaining >= minBalEncash
    }
  }

  const [fiscalYear, setFiscalYear] = useState('')
  const [month, setMonth] = useState('')
  const [encashMonth, setEncashMonth] = useState('')
  const [activeTab, setActiveTab] = useState('assign') 
  const [filterStatus, setFilterStatus] = useState('')
  const [formState, setFormState] = useState({})

useEffect(() => {
    if (fiscalYearOptions.length > 0 && !fiscalYearOptions.includes(fiscalYear)) {
      setFiscalYear(fiscalYearOptions[0])
    }
  }, [fiscalYearOptions, fiscalYear])

const [reviewPage, setReviewPage] = useState(1)
  const [reviewPageSize, setReviewPageSize] = useState(10)

const [reviewSortField, setReviewSortField] = useState(null)
  const [reviewSortDir, setReviewSortDir] = useState(null)

  const [showPolicyModal, setShowPolicyModal] = useState(false)
  const [selectedType, setSelectedType] = useState(null)
  const [policyForm, setPolicyForm] = useState({ year_end_policy: 'LAPSE', allow_encashment: false, max_carry_forward: 0, max_encash_days: 0, encash_min_balance: 0 })
  const [confirmAction, setConfirmAction] = useState(null)

const [expandedRows, setExpandedRows] = useState([])

  const toggleRow = (empId) => {
    setExpandedRows(prev => prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId])
  }

const groupedEmployees = eligibleEmployees.reduce((acc, emp) => {
    const key = String(emp.employee_id)
    if (!acc[key]) {
      acc[key] = { name: emp.employee_name, department: emp.department, branch: emp.branch, items: [] }
    }
    acc[key].items.push(emp)
    return acc
  }, {})

useEffect(() => {
    if (!monthOptions || monthOptions.length === 0) return
    if (activeTab === 'yearly') {
      setMonth('YEARLY')
    } else if (activeTab === 'assign') {
      if (month === 'YEARLY' || !month || !monthOptions.includes(month)) {
        let curIdx = 0
        if (user?.date_format === 'BS') {
          curIdx = new NepaliDate(new Date()).getMonth()
        } else {
          curIdx = new Date().getMonth()
        }
        setMonth(monthOptions[curIdx] || monthOptions[0])
      }
    }
  }, [activeTab, monthOptions, user?.date_format])

  useEffect(() => { 
    dispatch(getLeaveTypes()) 
  }, [dispatch])

useEffect(() => {
    if (!fiscalYear) return
    dispatch(getEligibleEmployees(fiscalYear, month))
    dispatch(getSettlements({ fiscal_year: fiscalYear, month: month || undefined, status: filterStatus || undefined }))
    dispatch(getSettlementSummary(fiscalYear, month))
  }, [filterStatus, fiscalYear, month, dispatch])

  const loadData = () => {
    if (!fiscalYear) return
    dispatch(getEligibleEmployees(fiscalYear, month))
    dispatch(getSettlements({ fiscal_year: fiscalYear, month: month || undefined, status: filterStatus || undefined }))
    dispatch(getSettlementSummary(fiscalYear, month))
  }

  const handleActionSelect = (emp, action) => {
    if (!fiscalYear || fiscalYear.length < 4) return

    const caps = getPolicyCaps(emp.leave_type_id, emp.remaining_balance, emp.allow_encashment)

    let carryDays = 0
    let encashDays = 0
    let lapsedDays = 0
    let details = ''

    if (action === 'LAPSE') {
      lapsedDays = emp.remaining_balance
      details = `All ${lapsedDays} remaining days will expire.`
    } else if (action === 'CARRY_FORWARD') {
      carryDays = caps.maxCarry
      lapsedDays = emp.remaining_balance - carryDays
      details = `Carry Forward: ${carryDays} day${carryDays !== 1 ? 's' : ''}.`
      if (lapsedDays > 0) {
        details += `\nLapsed: ${lapsedDays} day${lapsedDays !== 1 ? 's' : ''} will expire.`
      }
    } else if (action === 'ENCASH') {
      if (!caps.allowEncash) {
        toast.error(`Encashment is disabled for leave type "${emp.leave_type_name}". Admin must allow encashment for this leave type.`)
        return
      }
      if (!caps.encashEligible) {
        toast.error(`Employee must have at least ${caps.minBalEncash} days remaining to be eligible for encashment.`)
        return
      }
      encashDays = caps.maxEncash
      lapsedDays = emp.remaining_balance - encashDays
      const amt = encashDays * (emp.daily_rate || 0)
      details = `Encash: ${encashDays} day${encashDays !== 1 ? 's' : ''} (≈ Rs. ${amt.toLocaleString(undefined, { maximumFractionDigits: 0 })}).`
      if (lapsedDays > 0) {
        details += `\nLapsed: ${lapsedDays} day${lapsedDays !== 1 ? 's' : ''} will expire.`
      }
    }

    const actionLabels = {
      LAPSE: 'Lapse Leave',
      CARRY_FORWARD: 'Carry Forward Leave',
      ENCASH: 'Encash Leave'
    }

    setEncashMonth(month === 'YEARLY' ? (monthOptions[0] || '') : month)

    setConfirmAction({
      action,
      title: `${actionLabels[action]} — ${emp.employee_name}`,
      message: `Leave Type: ${emp.leave_type_name}\nRemaining: ${emp.remaining_balance} days\n\n${details}\n\nProceed and submit?`,
      onConfirm: async (selectedMonth) => {
        const data = {
          employee_id: emp.employee_id,
          leave_type_id: emp.leave_type_id,
          fiscal_year: fiscalYear,
          month: action === 'ENCASH' ? selectedMonth : month,
          action,
          encash_days: encashDays,
          carry_forward_days: carryDays
        }
        const result = await dispatch(createSettlement(data))
        if (result) {
          dispatch(getSettlementSummary(fiscalYear, month))
          dispatch(getEligibleEmployees(fiscalYear, month))
        }
        setConfirmAction(null)
      }
    })
  }

const handleApprove = (id, settlement) => {
    setConfirmAction({
      title: 'Approve Settlement',
      message: `Approve settlement for ${settlement.employee_name}?\n\nLeave Type: ${settlement.leave_type_name}\nAction: ${settlement.action.replace('_', ' ')}\nCarry: ${settlement.carry_forward_days || 0}d | Encash: ${settlement.encash_days || 0}d | Lapse: ${settlement.lapsed_days || 0}d`,
      onConfirm: async () => {
        await dispatch(approveSettlement(id))
        dispatch(getSettlements({ fiscal_year: fiscalYear, month: month || undefined, status: filterStatus || undefined }))
        dispatch(getSettlementSummary(fiscalYear, month))
        setConfirmAction(null)
      }
    })
  }

  const handleReject = (id, settlement) => {
    setConfirmAction({
      title: 'Reject Settlement',
      message: `Reject settlement for ${settlement.employee_name}?\n\nLeave Type: ${settlement.leave_type_name}\nAction: ${settlement.action.replace('_', ' ')}\n\nThis will send it back to HR for revision.`,
      onConfirm: async () => {
        await dispatch(rejectSettlement(id, ''))
        dispatch(getSettlements({ fiscal_year: fiscalYear, month: month || undefined, status: filterStatus || undefined }))
        dispatch(getSettlementSummary(fiscalYear, month))
        setConfirmAction(null)
      }
    })
  }

  const handleResetSettlement = (emp) => {
    const key = `${emp.employee_id}_${emp.leave_type_id}`
    if (!fiscalYear || fiscalYear.length < 4) {
      toast.error('Please select a valid fiscal year before resetting a settlement.')
      return
    }
    const settlementId = emp.existing_settlement?.id
    if (!settlementId) return
    setConfirmAction({
      title: 'Reset Settlement Decision',
      message: `Reset the decision for ${emp.employee_name} (${emp.leave_type_name})?\n\nThis will clear the previous choice and allow you to select a new action.`,
      onConfirm: async () => {

const ok = await dispatch(resetSettlementAction(settlementId))
        if (ok) {
          setFormState(prev => { const u = { ...prev }; delete u[key]; return u })
          dispatch(getEligibleEmployees(fiscalYear, month))
          dispatch(getSettlements({ fiscal_year: fiscalYear, month: month || undefined, status: filterStatus || undefined }))
          dispatch(getSettlementSummary(fiscalYear, month))
        }
        setConfirmAction(null)
      }
    })
  }

  const handleBulkApprove = () => {
    setConfirmAction({
      title: 'Bulk Approve All',
      message: `Approve all HR-submitted settlements for ${month === 'YEARLY' ? 'Yearly' : month} fiscal year "${fiscalYear}"?`,
      onConfirm: async () => {
        const ok = await dispatch(bulkApproveSettlements(fiscalYear, month))
        if (ok) { 
          dispatch(getSettlements({ fiscal_year: fiscalYear, month }))
          dispatch(getSettlementSummary(fiscalYear, month)) 
        }
        setConfirmAction(null)
      }
    })
  }

  const handleProcess = () => {
    setConfirmAction({
      title: 'Process Settlements',
      message: `This will finalize all approved settlements:\n• Carry-forward days added to next year\n• Encash amounts locked for salary\n\nThis action cannot be undone.`,
      onConfirm: async () => {
        const ok = await dispatch(processSettlements(fiscalYear, month))
        if (ok) { 
          dispatch(getSettlements({ fiscal_year: fiscalYear, month }))
          dispatch(getSettlementSummary(fiscalYear, month)) 
        }
        setConfirmAction(null)
      }
    })
  }

  const updateForm = (empId, typeId, field, value) => {
    const key = `${empId}_${typeId}`
    setFormState(prev => ({ ...prev, [key]: { ...(prev[key] || {}), [field]: value } }))
  }

  const openPolicyModal = (type) => {
    setSelectedType(type)
    setPolicyForm({
      year_end_policy: type.year_end_policy || 'LAPSE',
      allow_encashment: type.allow_encashment ?? (type.year_end_policy === 'ENCASH' || (type.max_encash_days || 0) > 0),
      max_carry_forward: type.max_carry_forward || 0,
      max_encash_days: type.max_encash_days || 0,
      encash_min_balance: type.encash_min_balance || 0
    })
    setShowPolicyModal(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSavePolicy = async () => {
    const ok = await dispatch(updateLeaveTypePolicy(selectedType.id, policyForm))
    if (ok) { dispatch(getLeaveTypes()); setShowPolicyModal(false) }
  }

const handleReviewSort = useCallback((field) => {
    const isDefaultAsc = ['employee', 'department', 'leave_type', 'action', 'submitter', 'status'].includes(field)
    setReviewSortField(prevField => {
      if (prevField !== field) {
        setReviewSortDir(isDefaultAsc ? 'asc' : 'desc')
        return field
      }
      setReviewSortDir(prevDir => {
        if (prevDir === (isDefaultAsc ? 'asc' : 'desc')) {
          return isDefaultAsc ? 'desc' : 'asc'
        } else {
          setReviewSortField(null)
          return null
        }
      })
      return prevField
    })
  }, [])

  const getSortedSettlements = useMemo(() => {
    if (!reviewSortField || !reviewSortDir) return settlements
    return [...settlements].sort((a, b) => {
      let valA, valB
      if (reviewSortField === 'employee') {
        valA = (a.employee_name || '').toLowerCase()
        valB = (b.employee_name || '').toLowerCase()
        return reviewSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (reviewSortField === 'department') {
        valA = (a.department || '').toLowerCase()
        valB = (b.department || '').toLowerCase()
        return reviewSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (reviewSortField === 'leave_type') {
        valA = (a.leave_type_name || '').toLowerCase()
        valB = (b.leave_type_name || '').toLowerCase()
        return reviewSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (reviewSortField === 'remaining') {
        valA = a.remaining_balance || 0
        valB = b.remaining_balance || 0
        return reviewSortDir === 'desc' ? valB - valA : valA - valB
      }
      if (reviewSortField === 'action') {
        valA = (a.action || '').toLowerCase()
        valB = (b.action || '').toLowerCase()
        return reviewSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (reviewSortField === 'encash') {
        valA = a.encash_amount || 0
        valB = b.encash_amount || 0
        return reviewSortDir === 'desc' ? valB - valA : valA - valB
      }
      if (reviewSortField === 'submitter') {
        valA = (a.submitter_name || '').toLowerCase()
        valB = (b.submitter_name || '').toLowerCase()
        return reviewSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (reviewSortField === 'status') {
        valA = (a.status || '').toLowerCase()
        valB = (b.status || '').toLowerCase()
        return reviewSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      return 0
    })
  }, [settlements, reviewSortField, reviewSortDir])

  const reviewSortIcon = (field) => reviewSortField === field ? (reviewSortDir === 'asc' ? '▲' : '▼') : '⇅'

  const getStatusBadge = (status) => {
    const map = {
      DRAFT: 'settlement-badge draft',
      HR_SUBMITTED: 'settlement-badge submitted',
      APPROVED: 'settlement-badge approved',
      PROCESSED: 'settlement-badge processed',
      REJECTED: 'settlement-badge rejected'
    }
    const labels = { DRAFT: 'Draft', HR_SUBMITTED: 'Submitted', APPROVED: 'Approved', PROCESSED: 'Processed', REJECTED: 'Rejected' }
    return <span className={map[status] || 'settlement-badge'}>{labels[status] || status}</span>
  }

  const getActionIcon = (action) => {
    const icons = { LAPSE: <Trash2 size={12} />, CARRY_FORWARD: <RotateCcw size={12} />, ENCASH: <Banknote size={12} /> }
    const colors = { LAPSE: 'action-chip lapse', CARRY_FORWARD: 'action-chip carry', ENCASH: 'action-chip encash' }
    const labels = { LAPSE: 'Lapse', CARRY_FORWARD: 'Carry Fwd', ENCASH: 'Encash' }
    return <span className={colors[action] || 'action-chip'}>{icons[action]} {labels[action] || action}</span>
  }

const getWorkflowStep = () => {
    if (!summary) return 0
    if (summary.hr_submitted > 0) return 1
    if (summary.approved > 0) return 2
    if (summary.processed > 0) return 3
    return 0
  }

  return (
    <DashboardLayout>
      <div className="topbar">
        <div className="topbar-title">Leave Settlements</div>
      </div>

      <div className="page-content">
        {}
        <div className="settlement-hero">
          <div className="settlement-hero-left">
            <div className="settlement-hero-icon">
              <TrendingUp size={22} />
            </div>
            <div>
              <h2 className="settlement-hero-title">Leave Settlement</h2>
              <p className="settlement-hero-sub">
                {isAdmin 
                  ? 'Review and approve HR decisions on unused leave balances monthly or at year-end'
                  : 'Decide how each employee\'s unused leave balance is handled (monthly or year-end)'}
              </p>
            </div>
          </div>
          <div className="settlement-hero-controls">
            <div className="settlement-fy-input">
              <span className="settlement-fy-label">Fiscal Year</span>
              <select
                className="input"
                value={fiscalYear}
                onChange={(e) => {
                  const newYear = e.target.value
                  setFiscalYear(newYear)

dispatch(clearSettlements())
                  setFormState({})
                  setExpandedRows([])
                }}
              >
                <option value="">Select year...</option>
                {fiscalYearOptions.map((fy) => (
                  <option key={fy} value={fy}>{fy} BS</option>
                ))}
              </select>
            </div>
            {activeTab !== 'yearly' && (
              <div className="settlement-fy-input">
                <span className="settlement-fy-label">Period / Month</span>
                <select
                  className="input"
                  value={month}
                  onChange={(e) => {
                    const newMonth = e.target.value
                    setMonth(newMonth)
                    dispatch(clearSettlements())
                    setFormState({})
                    setExpandedRows([])
                  }}
                >
                  {activeTab === 'review' && (
                    <option value="YEARLY">Yearly (Year-End)</option>
                  )}
                  {monthOptions.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            )}
            <button className="btn btn-violet btn-sm" onClick={loadData} disabled={!fiscalYear || loading}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} /> {loading ? 'Loading...' : 'Load Data'}
            </button>
          </div>
        </div>

        {}
        {summary && summary.total > 0 && (
          <div className="settlement-stepper">
            <div className={`stepper-step ${getWorkflowStep() >= 0 ? 'active' : ''}`}>
              <div className="stepper-dot"><Users size={12} /></div>
              <span>HR Assigns</span>
            </div>
            <div className="stepper-connector" />
            <div className={`stepper-step ${getWorkflowStep() >= 1 ? 'active' : ''}`}>
              <div className="stepper-dot"><Send size={12} /></div>
              <span>Submitted</span>
            </div>
            <div className="stepper-connector" />
            <div className={`stepper-step ${getWorkflowStep() >= 2 ? 'active' : ''}`}>
              <div className="stepper-dot"><Shield size={12} /></div>
              <span>Admin Approved</span>
            </div>
            <div className="stepper-connector" />
            <div className={`stepper-step ${getWorkflowStep() >= 3 ? 'active' : ''}`}>
              <div className="stepper-dot"><CheckCircle size={12} /></div>
              <span>Processed</span>
            </div>
          </div>
        )}

        {}
        {summary && (
          <div className="settlement-summary-grid">
            <div className="settlement-stat-card violet">
              <div className="settlement-stat-icon"><FileText size={18} /></div>
              <div className="settlement-stat-info">
                <span className="settlement-stat-number">{summary.total}</span>
                <span className="settlement-stat-label">Total Records</span>
              </div>
            </div>
            <div className="settlement-stat-card amber">
              <div className="settlement-stat-icon"><Send size={18} /></div>
              <div className="settlement-stat-info">
                <span className="settlement-stat-number">{summary.hr_submitted || 0}</span>
                <span className="settlement-stat-label">Awaiting Approval</span>
              </div>
            </div>
            <div className="settlement-stat-card blue">
              <div className="settlement-stat-icon"><RotateCcw size={18} /></div>
              <div className="settlement-stat-info">
                <span className="settlement-stat-number">{summary.totalCarryDays || 0}</span>
                <span className="settlement-stat-label">Carry Forward Days</span>
              </div>
            </div>
            <div className="settlement-stat-card green">
              <div className="settlement-stat-icon"><Banknote size={18} /></div>
              <div className="settlement-stat-info">
                <span className="settlement-stat-number">Rs. {(summary.totalEncashAmount || 0).toLocaleString()}</span>
                <span className="settlement-stat-label">Encash Value</span>
              </div>
            </div>
            <div className="settlement-stat-card red">
              <div className="settlement-stat-icon"><Trash2 size={18} /></div>
              <div className="settlement-stat-info">
                <span className="settlement-stat-number">{summary.totalLapsedDays || 0}</span>
                <span className="settlement-stat-label">Lapsed Days</span>
              </div>
            </div>
          </div>
        )}

        {}
        <div className="settlement-tabs">
          <button className={`settlement-tab ${activeTab === 'assign' ? 'active' : ''}`} onClick={() => setActiveTab('assign')}>
            <Users size={14} /> Assign Settlements
          </button>
          <button className={`settlement-tab ${activeTab === 'yearly' ? 'active' : ''}`} onClick={() => setActiveTab('yearly')}>
            <TrendingUp size={14} /> Yearly Settlements
          </button>
          <button className={`settlement-tab ${activeTab === 'review' ? 'active' : ''}`} onClick={() => setActiveTab('review')}>
            <FileText size={14} /> Review Queue
          </button>
          {isAdmin && (
            <button className={`settlement-tab ${activeTab === 'policy' ? 'active' : ''}`} onClick={() => setActiveTab('policy')}>
              <Settings size={14} /> Policy Config
            </button>
          )}
        </div>

{}
        {(activeTab === 'assign' || activeTab === 'yearly') && (
          <div className="card settlement-card">
            <div className="card-header">
              <div>
                <div className="card-title">
                  {activeTab === 'assign' ? `Assign Settlements — ${month}` : 'Assign Yearly Year-End Settlements'}
                </div>
                <p className="text-xxs text-muted margin-top-2">
                  Click an employee to expand their leave types and decide the settlement action
                </p>
              </div>
              {eligibleEmployees.length > 0 && (
                <div className="flex-align-center-gap-8">
                  <span className="badge badge-violet">{Object.keys(groupedEmployees).length} employees</span>
                  <span className="badge badge-muted">{eligibleEmployees.length} records</span>
                </div>
              )}
            </div>

            {}
            <div className="settle-accordion">
              {Object.entries(groupedEmployees).map(([empId, empData]) => {
                const isExpanded = expandedRows.includes(empId)
                const allSubmitted = empData.items.every(i => i.existing_settlement && i.existing_settlement.status !== 'DRAFT')
                const allLocked = empData.items.every(i => i.existing_settlement && (i.existing_settlement.status === 'APPROVED' || i.existing_settlement.status === 'PROCESSED'))
                const totalRemaining = empData.items.reduce((s, i) => s + i.remaining_balance, 0)

                return (
                  <div key={empId} className={`settle-emp-card ${isExpanded ? 'expanded' : ''} ${allLocked ? 'locked' : ''}`}>
                    {}
                    <div className="settle-emp-header" onClick={() => toggleRow(empId)}>
                      <div className="settle-emp-avatar">
                        {empData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div className="settle-emp-info">
                        <span className="settle-emp-name">{empData.name}</span>
                        <span className="settle-emp-dept">{empData.department} • {empData.branch}</span>
                      </div>
                      <div className="settle-emp-meta">
                        <span className="settle-emp-meta-chip">
                          <span className="settle-emp-meta-val">{empData.items.length}</span>
                          <span className="settle-emp-meta-lbl">types</span>
                        </span>
                        <span className="settle-emp-meta-chip violet">
                          <span className="settle-emp-meta-val">{totalRemaining}</span>
                          <span className="settle-emp-meta-lbl">days left</span>
                        </span>
                        {allSubmitted ? (
                          <span className="settlement-badge submitted">Submitted</span>
                        ) : allLocked ? (
                          <span className="settlement-badge processed">Done</span>
                        ) : (
                          <span className="settlement-badge draft">Pending</span>
                        )}
                      </div>
                      <div className={`settle-emp-chevron ${isExpanded ? 'open' : ''}`}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><polyline points="6 9 12 15 18 9"/></svg>
                      </div>
                    </div>

                    {}
                    {isExpanded && (
                      <div className="settle-emp-body">
                        {empData.items.map((emp) => {
                          const key = `${emp.employee_id}_${emp.leave_type_id}`
                          const existing = emp.existing_settlement
                          const isItemLocked = existing && (existing.status === 'APPROVED' || existing.status === 'PROCESSED')

                          return (
                            <div key={key} className={`settle-type-row ${isItemLocked ? 'locked' : ''}`}>
                              {}
                              <div className="settle-type-info">
                                <div className="settle-type-badge">
                                  <span className="leave-type-pill">{emp.leave_type_name}</span>
                                  {existing && getStatusBadge(existing.status)}
                                </div>
                                <div className="settle-type-balance">
                                  <div className="settle-balance-bar">
                                    <div className="settle-bar-fill" style={{ width: `${Math.min((emp.total_used / emp.total_allocated) * 100, 100)}%` }} />
                                  </div>
                                  <div className="settle-balance-labels">
                                    <span>Used: <strong>{emp.total_used}</strong></span>
                                    <span>Allocated: <strong>{emp.total_allocated}</strong></span>
                                    <span className="settle-remaining-highlight">Remaining: <strong>{emp.remaining_balance}</strong></span>
                                  </div>
                                </div>
                              </div>

                              {}
                              <div className="settle-type-controls">
                                {isItemLocked ? (
                                  <div className="settle-locked-summary">
                                    {getActionIcon(existing.action)}
                                    {existing.carry_forward_days > 0 && <span className="settle-result-chip carry">↻ {existing.carry_forward_days}d carry</span>}
                                    {existing.encash_days > 0 && <span className="settle-result-chip encash">₹ {existing.encash_days}d encash</span>}
                                    {existing.lapsed_days > 0 && <span className="settle-result-chip lapse">✗ {existing.lapsed_days}d lapsed</span>}
                                  </div>
                                ) : existing && (existing.status === 'HR_SUBMITTED' || existing.status === 'REJECTED') ? (
                                  
                                  <div className="settle-decided-row">
                                    <div className="settle-decided-info">
                                      {getActionIcon(existing.action)}
                                      {existing.carry_forward_days > 0 && <span className="settle-result-chip carry">↻ {existing.carry_forward_days}d</span>}
                                      {existing.encash_days > 0 && <span className="settle-result-chip encash">₹ {existing.encash_days}d</span>}
                                      {existing.lapsed_days > 0 && <span className="settle-result-chip lapse">✗ {existing.lapsed_days}d</span>}
                                    </div>
                                    <button
                                      className="settle-reset-btn"
                                      onClick={() => handleResetSettlement(emp)}
                                      title="Reset and choose again"
                                    >
                                      <RefreshCw size={12} /> Reset
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    {}
                                    <div className="settle-action-selector">
                                      <button
                                        className="settle-action-btn lapse"
                                        onClick={() => handleActionSelect(emp, 'LAPSE')}
                                        title="Lapse all remaining days"
                                      >
                                        <Trash2 size={14} />
                                        <span>Lapse</span>
                                      </button>
                                      <button
                                        className="settle-action-btn carry"
                                        onClick={() => handleActionSelect(emp, 'CARRY_FORWARD')}
                                        title="Carry forward to next year"
                                      >
                                        <RotateCcw size={14} />
                                        <span>Carry</span>
                                      </button>
                                      <button
                                        className="settle-action-btn encash"
                                        onClick={() => handleActionSelect(emp, 'ENCASH')}
                                        title="Convert to salary"
                                      >
                                        <Banknote size={14} />
                                        <span>Encash</span>
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
              {eligibleEmployees.length === 0 && !loading && (
                <div className="settle-empty-state">
                  <Users size={40} />
                  <p>{fiscalYear ? 'No employees with remaining leave balance found.' : 'Enter a fiscal year to begin.'}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {}
        {activeTab === 'review' && (
          <div className="card settlement-card">
            <div className="card-header flex-wrap-gap-10">
              <div>
                <div className="card-title">
                  {isAdmin ? 'Admin Review Queue' : 'Settlement Status'}
                </div>
                <p className="text-xxs text-muted margin-top-2">
                  {isAdmin ? 'Approve or reject HR decisions, then process finalized settlements' : 'Track the status of your submitted settlements'}
                </p>
              </div>
              <div className="flex-align-center-gap-8">
                <select className="input text-xs" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ width: 140 }}>
                  <option value="">All Statuses</option>
                  <option value="HR_SUBMITTED">Awaiting Approval</option>
                  <option value="APPROVED">Approved</option>
                  <option value="PROCESSED">Processed</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <button className="btn btn-outline btn-xs" onClick={loadData}><RefreshCw size={12} /></button>
                {isAdmin && (
                  <>
                    <button className="btn btn-blue btn-sm" onClick={handleBulkApprove} disabled={!fiscalYear}>
                      <CheckCircle size={13} /> Approve All
                    </button>
                    <button className="btn btn-green btn-sm" onClick={handleProcess} disabled={!fiscalYear}>
                      <ArrowRightCircle size={13} /> Process
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="review-table-wrap">
              <table className="review-table">
                <thead>
                  <tr>
                    <th onClick={() => handleReviewSort('employee')} className="table-sort-header rt-th-employee">
                      Employee <span className="sort-indicator">{reviewSortIcon('employee')}</span>
                    </th>
                    <th onClick={() => handleReviewSort('leave_type')} className="table-sort-header rt-th-type">
                      Type <span className="sort-indicator">{reviewSortIcon('leave_type')}</span>
                    </th>
                    <th onClick={() => handleReviewSort('remaining')} className="table-sort-header rt-th-remaining">
                      Balance <span className="sort-indicator">{reviewSortIcon('remaining')}</span>
                    </th>
                    <th onClick={() => handleReviewSort('action')} className="table-sort-header rt-th-decision">
                      Decision <span className="sort-indicator">{reviewSortIcon('action')}</span>
                    </th>
                    <th className="rt-th-breakdown">Breakdown</th>
                    <th onClick={() => handleReviewSort('encash')} className="table-sort-header rt-th-amount">
                      Amount <span className="sort-indicator">{reviewSortIcon('encash')}</span>
                    </th>
                    <th onClick={() => handleReviewSort('submitter')} className="table-sort-header rt-th-by">
                      By <span className="sort-indicator">{reviewSortIcon('submitter')}</span>
                    </th>
                    <th onClick={() => handleReviewSort('status')} className="table-sort-header rt-th-status">
                      Status <span className="sort-indicator">{reviewSortIcon('status')}</span>
                    </th>
                    {isAdmin && <th className="rt-th-action">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const sorted = getSortedSettlements
                    const paginated = sorted.slice((reviewPage - 1) * reviewPageSize, reviewPage * reviewPageSize)
                    return paginated
                  })().map((s, idx) => {
                    const initials = (s.employee_name || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                    const maxBalance = 30 
                    const barPct = Math.min((s.remaining_balance / maxBalance) * 100, 100)
                    return (
                      <tr key={s.id} className={`rt-row rt-row-${(s.status || '').toLowerCase()} ${idx % 2 === 0 ? 'rt-row-even' : ''}`}>
                        {}
                        <td className="rt-td-employee">
                          <div className="rt-emp-cell">
                            <div className="rt-emp-avatar">{initials}</div>
                            <div className="rt-emp-details">
                              <span className="rt-emp-name">{s.employee_name}</span>
                              <span className="rt-emp-dept">{s.department}</span>
                            </div>
                          </div>
                        </td>
                        {}
                        <td><span className="leave-type-pill">{s.leave_type_name}</span></td>
                        {}
                        <td className="rt-td-remaining">
                          <div className="rt-balance-cell">
                            <span className="rt-balance-num">{s.remaining_balance}<span className="rt-balance-unit">d</span></span>
                            <div className="rt-mini-bar">
                              <div className="rt-mini-bar-fill" style={{ width: `${barPct}%` }} />
                            </div>
                          </div>
                        </td>
                        {}
                        <td>{getActionIcon(s.action)}</td>
                        {}
                        <td className="rt-td-breakdown">
                          <div className="rt-breakdown-cell">
                            {s.carry_forward_days > 0 && <span className="rt-bk-chip carry">↻{s.carry_forward_days}d</span>}
                            {s.encash_days > 0 && <span className="rt-bk-chip encash">₹{s.encash_days}d</span>}
                            {s.lapsed_days > 0 && <span className="rt-bk-chip lapse">✕{s.lapsed_days}d</span>}
                            {!s.carry_forward_days && !s.encash_days && !s.lapsed_days && <span className="rt-bk-empty">—</span>}
                          </div>
                        </td>
                        {}
                        <td>{s.encash_amount > 0 ? <span className="encash-amount-pill">Rs.{s.encash_amount.toLocaleString()}</span> : <span className="rt-dash">—</span>}</td>
                        {}
                        <td><span className="rt-submitter">{s.submitter_name || '—'}</span></td>
                        {}
                        <td>{getStatusBadge(s.status)}</td>
                        {}
                        {isAdmin && (
                          <td>
                            {s.status === 'HR_SUBMITTED' ? (
                              <div className="settlement-action-btns">
                                <button className="sa-btn approve" onClick={() => handleApprove(s.id, s)} title="Approve">
                                  <CheckCircle size={14} />
                                </button>
                                <button className="sa-btn reject" onClick={() => handleReject(s.id, s)} title="Reject">
                                  <XCircle size={14} />
                                </button>
                              </div>
                            ) : <span className="text-muted">—</span>}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                  {settlements.length === 0 && !loading && (
                    <tr>
                      <td colSpan={isAdmin ? 9 : 8} className="rt-empty-cell">
                        <div className="rt-empty-state">
                          <FileText size={28} />
                          <p>No settlement records found for this fiscal year.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              {}
              {(() => {
                const totalPages = Math.ceil(getSortedSettlements.length / reviewPageSize)
                if (totalPages <= 1 && getSortedSettlements.length <= reviewPageSize) return null
                return (
                  <div className="rt-pagination">
                    <div className="rt-pagination-info">
                      <span>{getSortedSettlements.length} records</span>
                      <select
                        className="rt-page-size-select"
                        value={reviewPageSize}
                        onChange={e => { setReviewPageSize(Number(e.target.value)); setReviewPage(1) }}
                      >
                        <option value={10}>10 / page</option>
                        <option value={25}>25 / page</option>
                        <option value={50}>50 / page</option>
                      </select>
                    </div>
                    <div className="rt-pagination-controls">
                      <button
                        className="rt-page-btn"
                        onClick={() => setReviewPage(p => Math.max(1, p - 1))}
                        disabled={reviewPage === 1}
                      >‹ Prev</button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(p => p === 1 || p === totalPages || Math.abs(p - reviewPage) <= 1)
                        .reduce((acc, p, i, arr) => {
                          if (i > 0 && p - arr[i - 1] > 1) acc.push('...')
                          acc.push(p)
                          return acc
                        }, [])
                        .map((p, i) =>
                          p === '...' ? (
                            <span key={`ellipsis-${i}`} className="rt-page-ellipsis">…</span>
                          ) : (
                            <button
                              key={p}
                              className={`rt-page-btn rt-page-num ${reviewPage === p ? 'active' : ''}`}
                              onClick={() => setReviewPage(p)}
                            >{p}</button>
                          )
                        )
                      }
                      <button
                        className="rt-page-btn"
                        onClick={() => setReviewPage(p => Math.min(totalPages, p + 1))}
                        disabled={reviewPage === totalPages || totalPages === 0}
                      >Next ›</button>
                    </div>
                  </div>
                )
              })()}
            </div>
          </div>
        )}

        {}
        {activeTab === 'policy' && isAdmin && (
          <div className="settlement-policy-grid">
            {leaveTypes.map(type => (
              <div key={type.id} className="policy-card">
                <div className="policy-card-header">
                  <span className="policy-card-name">{type.name}</span>
                  {getActionIcon(type.year_end_policy || 'LAPSE')}
                </div>
                <div className="policy-card-body">
                  <div className="policy-stat-row">
                    <span className="policy-stat-label">Max Carry Forward</span>
                    <span className="policy-stat-value">{type.max_carry_forward || 0} days</span>
                  </div>
                  <div className="policy-stat-row">
                    <span className="policy-stat-label">Max Encash</span>
                    <span className="policy-stat-value">{type.max_encash_days || 0} days</span>
                  </div>
                  <div className="policy-stat-row">
                    <span className="policy-stat-label">Min Balance Required</span>
                    <span className="policy-stat-value">{type.encash_min_balance || 0} days</span>
                  </div>
                </div>
                <button className="policy-card-btn" onClick={() => openPolicyModal(type)}>
                  <Settings size={13} /> Configure Limits
                </button>
              </div>
            ))}
            {leaveTypes.length === 0 && (
              <p className="text-muted text-align-center p-24">No leave types configured</p>
            )}
          </div>
        )}
      </div>

      {}
      {showPolicyModal && selectedType && (
        <div className="modal-overlay policy-modal-overlay" onClick={() => setShowPolicyModal(false)}>
          <div className="modal-content policy-modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header policy-modal-header" style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Configure Policy: {selectedType.name}</h3>
              <button className="modal-close" onClick={() => setShowPolicyModal(false)} style={{ color: 'rgba(255, 255, 255, 0.6)', background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>×</button>
            </div>
            
            <div className="modal-body" style={{ padding: '20px 0' }}>
              {}
              <div className="form-group mb-16">
                <label className="form-label" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>
                  Encashment Permission
                </label>
                <div className="policy-toggle-pill">
                  <button
                    type="button"
                    className={`policy-toggle-btn ${!policyForm.allow_encashment ? 'active disallowed' : ''}`}
                    onClick={() => setPolicyForm(p => ({
                      ...p,
                      allow_encashment: false,
                      year_end_policy: p.year_end_policy === 'ENCASH' ? 'LAPSE' : p.year_end_policy
                    }))}
                  >
                    🚫 Blocked
                  </button>
                  <button
                    type="button"
                    className={`policy-toggle-btn ${policyForm.allow_encashment ? 'active allowed' : ''}`}
                    onClick={() => setPolicyForm(p => ({
                      ...p,
                      allow_encashment: true,
                      year_end_policy: 'ENCASH'
                    }))}
                  >
                    💵 Allowed
                  </button>
                </div>
              </div>

              {}
              <div className="form-group mb-16">
                <label className="form-label" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>
                  Default Year-End Action
                </label>
                <div className="policy-option-cards">
                  <div 
                    className={`policy-opt-card ${policyForm.year_end_policy === 'LAPSE' ? 'active' : ''}`}
                    onClick={() => setPolicyForm(p => ({ ...p, year_end_policy: 'LAPSE' }))}
                  >
                    <Trash2 size={16} color="#ef4444" />
                    <span className="policy-opt-title">Lapse</span>
                    <span className="policy-opt-desc">Unused leaves expire</span>
                  </div>
                  <div 
                    className={`policy-opt-card ${policyForm.year_end_policy === 'CARRY_FORWARD' ? 'active' : ''}`}
                    onClick={() => setPolicyForm(p => ({ ...p, year_end_policy: 'CARRY_FORWARD' }))}
                  >
                    <RotateCcw size={16} color="#3b82f6" />
                    <span className="policy-opt-title">Carry Forward</span>
                    <span className="policy-opt-desc">Roll over to next year</span>
                  </div>
                  <div 
                    className={`policy-opt-card ${policyForm.year_end_policy === 'ENCASH' ? 'active' : ''}`}
                    onClick={() => {
                      if (!policyForm.allow_encashment) {
                        toast.error('Please enable Encashment Permission first.');
                        return;
                      }
                      setPolicyForm(p => ({ ...p, year_end_policy: 'ENCASH' }));
                    }}
                    style={{ opacity: !policyForm.allow_encashment ? 0.4 : 1 }}
                  >
                    <Banknote size={16} color="#10b981" />
                    <span className="policy-opt-title">Encash</span>
                    <span className="policy-opt-desc">Convert to payout</span>
                  </div>
                </div>
              </div>

              {}
              {policyForm.year_end_policy === 'CARRY_FORWARD' && (
                <div className="form-group mb-16" style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <label className="form-label" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>
                    Max Carry Forward Days
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div className="policy-number-input-wrap">
                      <button 
                        type="button" 
                        className="policy-num-btn" 
                        onClick={() => setPolicyForm(p => ({ ...p, max_carry_forward: Math.max(0, p.max_carry_forward - 1) }))}
                      >-</button>
                      <input 
                        type="text" 
                        className="policy-num-display" 
                        value={policyForm.max_carry_forward}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setPolicyForm(p => ({ ...p, max_carry_forward: Math.min(365, Math.max(0, val)) }));
                        }}
                      />
                      <button 
                        type="button" 
                        className="policy-num-btn" 
                        onClick={() => setPolicyForm(p => ({ ...p, max_carry_forward: Math.min(365, p.max_carry_forward + 1) }))}
                      >+</button>
                    </div>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>Maximum days HR can roll over</span>
                  </div>
                </div>
              )}

              {(policyForm.allow_encashment || policyForm.year_end_policy === 'ENCASH') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>
                      Max Encash Days
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="policy-number-input-wrap">
                        <button 
                          type="button" 
                          className="policy-num-btn" 
                          onClick={() => setPolicyForm(p => ({ ...p, max_encash_days: Math.max(0, p.max_encash_days - 1) }))}
                        >-</button>
                        <input 
                          type="text" 
                          className="policy-num-display" 
                          value={policyForm.max_encash_days}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            setPolicyForm(p => ({ ...p, max_encash_days: Math.min(365, Math.max(0, val)) }));
                          }}
                        />
                        <button 
                          type="button" 
                          className="policy-num-btn" 
                          onClick={() => setPolicyForm(p => ({ ...p, max_encash_days: Math.min(365, p.max_encash_days + 1) }))}
                        >+</button>
                      </div>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>Maximum days paid out</span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>
                      Min Balance for Encashment
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="policy-number-input-wrap">
                        <button 
                          type="button" 
                          className="policy-num-btn" 
                          onClick={() => setPolicyForm(p => ({ ...p, encash_min_balance: Math.max(0, p.encash_min_balance - 1) }))}
                        >-</button>
                        <input 
                          type="text" 
                          className="policy-num-display" 
                          value={policyForm.encash_min_balance}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            setPolicyForm(p => ({ ...p, encash_min_balance: Math.min(365, Math.max(0, val)) }));
                          }}
                        />
                        <button 
                          type="button" 
                          className="policy-num-btn" 
                          onClick={() => setPolicyForm(p => ({ ...p, encash_min_balance: Math.min(365, p.encash_min_balance + 1) }))}
                        >+</button>
                      </div>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>Minimum leave balance required</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="modal-footer" style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '12px' }}>
              <button className="btn btn-outline btn-sm" onClick={() => setShowPolicyModal(false)} style={{ background: 'transparent', borderColor: 'rgba(255, 255, 255, 0.15)', color: 'rgba(255,255,255,0.8)' }}>Cancel</button>
              <button className="btn btn-violet btn-sm" onClick={handleSavePolicy} style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', border: 'none', color: '#fff', fontWeight: 600 }}>Save Policy</button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <ConfirmationModal
          isOpen={!!confirmAction}
          title={confirmAction.title}
          message={confirmAction.message}
          onConfirm={() => {
            if (confirmAction.onConfirm) {
              confirmAction.onConfirm(encashMonth)
            }
          }}
          onClose={() => setConfirmAction(null)}
        >
          {confirmAction.action === 'ENCASH' && (
            <div className="form-group margin-top-12" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Month of Encashment</label>
              <select
                className="input"
                style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                value={encashMonth}
                onChange={(e) => setEncashMonth(e.target.value)}
              >
                {monthOptions.map((m) => (
                  <option key={m} value={m} style={{ background: '#1c1917', color: '#fff' }}>{m}</option>
                ))}
              </select>
            </div>
          )}
        </ConfirmationModal>
      )}
      <style>{`
        .calendar-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 24px;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.2);
        }
        .calendar-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .calendar-title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .calendar-title-wrap h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: var(--text-main, #fff);
        }
        .calendar-month-nav {
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(255, 255, 255, 0.06);
          padding: 4px 8px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .calendar-month-nav span {
          font-weight: 600;
          font-size: 14px;
          min-width: 100px;
          text-align: center;
        }
        .calendar-nav-btn {
          background: none;
          border: none;
          color: var(--text-main, #fff);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          border-radius: 4px;
          transition: background 0.2s;
        }
        .calendar-nav-btn:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 8px;
        }
        .calendar-weekday {
          text-align: center;
          font-weight: 600;
          font-size: 12px;
          color: var(--text-muted, rgba(255, 255, 255, 0.6));
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .calendar-day-cell {
          aspect-ratio: 1.5;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 8px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          transition: all 0.2s;
          min-height: 54px;
        }
        .calendar-day-cell:hover:not(.empty) {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.12);
        }
        .calendar-day-cell.empty {
          background: transparent;
          border: none;
        }
        .calendar-day-num {
          font-size: 11px;
          font-weight: 500;
          color: var(--text-muted, rgba(255, 255, 255, 0.5));
        }
        .calendar-cell-content {
          display: flex;
          flex-direction: column;
          gap: 2px;
          margin-top: 4px;
        }
        .calendar-holiday-tag {
          background: rgba(245, 158, 11, 0.15);
          color: #f59e0b;
          font-size: 9px;
          padding: 2px 6px;
          border-radius: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 100%;
          text-align: center;
        }
        .calendar-leave-badge {
          background: rgba(59, 130, 246, 0.15);
          color: #3b82f6;
          font-size: 9px;
          padding: 2px 6px;
          border-radius: 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
          width: 100%;
        }
        .calendar-legend {
          display: flex;
          gap: 16px;
          margin-bottom: 16px;
          font-size: 11px;
          color: var(--text-muted, rgba(255, 255, 255, 0.6));
        }
        .legend-item {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
        .legend-dot.holiday {
          background: #f59e0b;
        }
        .legend-dot.leave {
          background: #3b82f6;
        }

        /* Redesigned Policy Modal Styles */
        .policy-modal-overlay {
          background: rgba(15, 23, 42, 0.75) !important;
          backdrop-filter: blur(8px) !important;
        }
        .policy-modal-card {
          background: #1c1917 !important; /* Stone-900 high contrast dark background */
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 20px !important;
          box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.8) !important;
          padding: 24px !important;
          color: #fff !important;
          animation: modalFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes modalFadeIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .policy-modal-header h3 {
          font-weight: 750;
          letter-spacing: 0.3px;
          background: linear-gradient(135deg, #a78bfa, #8b5cf6);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .policy-toggle-pill {
          display: flex;
          background: rgba(255, 255, 255, 0.03);
          padding: 4px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          margin-bottom: 20px;
          gap: 4px;
        }
        .policy-toggle-btn {
          flex: 1;
          padding: 10px 14px;
          border: none;
          background: transparent;
          color: rgba(255, 255, 255, 0.5);
          border-radius: 8px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        .policy-toggle-btn:hover {
          color: #fff;
          background: rgba(255, 255, 255, 0.05);
        }
        .policy-toggle-btn.active.allowed {
          background: linear-gradient(135deg, #10b981, #059669);
          color: #fff;
          box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
        }
        .policy-toggle-btn.active.disallowed {
          background: linear-gradient(135deg, #ef4444, #dc2626);
          color: #fff;
          box-shadow: 0 4px 14px rgba(239, 68, 68, 0.3);
        }
        .policy-option-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }
        .policy-opt-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 14px;
          padding: 14px 10px;
          cursor: pointer;
          text-align: center;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        .policy-opt-card:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.15);
          transform: translateY(-2px);
        }
        .policy-opt-card.active {
          background: rgba(139, 92, 246, 0.15);
          border-color: #a78bfa;
          box-shadow: 0 0 16px rgba(139, 92, 246, 0.3);
        }
        .policy-opt-title {
          font-size: 12px;
          font-weight: 700;
          color: #fff;
        }
        .policy-opt-desc {
          font-size: 10px;
          color: rgba(255, 255, 255, 0.45);
          line-height: 1.3;
        }
        .policy-number-input-wrap {
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(0, 0, 0, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 10px;
          padding: 4px;
          width: fit-content;
        }
        .policy-num-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: none;
          background: rgba(255, 255, 255, 0.06);
          color: #fff;
          font-weight: 800;
          font-size: 15px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s;
        }
        .policy-num-btn:hover {
          background: rgba(255, 255, 255, 0.15);
        }
        .policy-num-display {
          width: 48px;
          text-align: center;
          font-weight: 700;
          font-size: 14px;
          color: #fff;
          border: none;
          background: transparent;
        }
        .policy-num-display:focus {
          outline: none;
        }
      `}</style>
    </DashboardLayout>
  )
}

export default LeaveSettlements
