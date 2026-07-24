import { useEffect, useState, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { RefreshCw, Play, CheckCircle, FileText, DollarSign, Lock, Edit3, XCircle, BarChart2, TrendingUp, Banknote } from 'lucide-react'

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
import {
  getPayrollSettings,
  getPayrollRuns, generatePayrollRun, getPayrollRunDetails,
  updatePayslipAction, finalizePayrollRun, markPayrollPaid, terminatePayrollRun, deletePayrollDraft
} from '../api/payrollRunActions'
import ConfirmationModal from '../components/ConfirmationModal'
import NepaliDate from 'nepali-date-converter'

const NEPALI_MONTHS = ['Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra']
const AD_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function PayrollRun() {
  const dispatch = useDispatch()
  const { user } = useSelector(s => s.auth)
  const { runs, currentRun, settings, loading } = useSelector(s => s.payrollRun)

  const isBS = user?.date_format === 'BS'
  const MONTHS = isBS ? NEPALI_MONTHS : AD_MONTHS

  const [activeTab, setActiveTab] = useState('runs')
  const [genMonth, setGenMonth] = useState(() => {
    if (isBS) return new NepaliDate(new Date()).getMonth() + 1
    return new Date().getMonth() + 1
  })
  const [genYear, setGenYear] = useState(() => {
    if (isBS) return new NepaliDate(new Date()).getYear()
    return new Date().getFullYear()
  })
  const [editingSlip, setEditingSlip] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [confirmAction, setConfirmAction] = useState(null)

const [sortField, setSortField] = useState(null)
  const [sortDirection, setSortDirection] = useState(null)
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchText, setSearchText] = useState('')

const [slipSortField, setSlipSortField] = useState(null)
  const [slipSortDir, setSlipSortDir] = useState(null)

const [slipPage, setSlipPage] = useState(1)
  const SLIP_PAGE_SIZE = 50

  useEffect(() => {
    dispatch(getPayrollRuns())
    dispatch(getPayrollSettings())
  }, [dispatch])

  const handleGenerate = () => {
    const periodText = genMonth === 0 ? `Yearly run for year ${genYear}` : `month ${genMonth}, year ${genYear}`;
    setConfirmAction({
      title: 'Generate Payroll',
      message: `Generate payroll for ${periodText}?\n\nThis will calculate salary for all active employees based on current settings.`,
      onConfirm: async () => {
        const run = await dispatch(generatePayrollRun(genMonth, genYear))
        if (run) {
          dispatch(getPayrollRuns())        
          setSlipPage(1)
          dispatch(getPayrollRunDetails(run.id, 1, SLIP_PAGE_SIZE))
          setActiveTab('detail')
        }
        setConfirmAction(null)
      }
    })
  }

  const handleViewRun = (runId) => {
    setSlipPage(1)
    dispatch(getPayrollRunDetails(runId, 1, SLIP_PAGE_SIZE))
    setActiveTab('detail')
  }

  const handleFinalize = () => {
    if (!currentRun) return
    setConfirmAction({
      title: 'Finalize Payroll',
      message: `Finalize payroll for ${currentRun.period}?\n\nAfter finalization, no further changes can be made to individual payslips.`,
      onConfirm: async () => {
        const ok = await dispatch(finalizePayrollRun(currentRun.id))
        if (ok) dispatch(getPayrollRunDetails(currentRun.id, slipPage, SLIP_PAGE_SIZE))
        setConfirmAction(null)
      }
    })
  }

  const handleMarkPaid = () => {
    if (!currentRun) return
    setConfirmAction({
      title: 'Mark as Paid',
      message: `Mark all salaries in this run as paid?\n\nThis confirms that payments have been disbursed to employees.`,
      onConfirm: async () => {
        const ok = await dispatch(markPayrollPaid(currentRun.id))
        if (ok) dispatch(getPayrollRunDetails(currentRun.id, slipPage, SLIP_PAGE_SIZE))
        setConfirmAction(null)
      }
    })
  }

  const handleTerminate = () => {
    if (!currentRun) return
    setConfirmAction({
      title: 'Terminate Payroll',
      message: `Are you sure you want to terminate the payroll for ${currentRun.period}?`,
      onConfirm: async () => {
        const ok = await dispatch(terminatePayrollRun(currentRun.id))
        if (ok) {
          dispatch(getPayrollRuns())
          setActiveTab('runs')
        }
        setConfirmAction(null)
      }
    })
  }

  const handleDeleteDraft = (runId) => {
    setConfirmAction({
      title: 'Delete Payroll Draft',
      message: 'Are you sure you want to delete this payroll draft? This action cannot be undone.',
      onConfirm: async () => {
        const ok = await dispatch(deletePayrollDraft(runId))
        if (ok) {
          if (currentRun?.id === runId) {
            setActiveTab('runs')
          }
        }
        setConfirmAction(null)
      }
    })
  }

  const openEditSlip = (slip) => {
    setEditingSlip(slip)
    setEditForm({
      tax_amount: Number(slip.tax_amount),
      ssf_employee: Number(slip.ssf_employee),
      cit_amount: Number(slip.cit_amount || 0),
      other_deductions: Number(slip.other_deductions || 0),
      override_notes: slip.override_notes || ''
    })
  }

  const handleSaveSlip = async () => {
    if (!editingSlip) return
    const ok = await dispatch(updatePayslipAction(editingSlip.id, editForm))
    if (ok) setEditingSlip(null)
  }

  const getStatusBadge = (status) => {
    const map = { DRAFT: 'badge badge-amber', FINALIZED: 'badge badge-blue', PAID: 'badge badge-green' }
    return <span className={map[status] || 'badge'}>{status}</span>
  }

  const fmt = (n) => `Rs. ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
  const ssfBreak = (slip) => {
    const empSSF = Number(slip.ssf_employee || 0)
    const emplSSF = Number(slip.ssf_employer || 0)
    const empRate = Number(settings?.ssf?.employee_rate || 11)
    const emplRate = Number(settings?.ssf?.employer_rate || 20)

    const isPfOnly = (settings?.scheme?.option === 'PF') || (!slip.employee?.ssf_number || slip.employee?.ssf_number.trim() === '')

    if (isPfOnly) {
      return {
        empPF: empSSF,
        empMed: 0,
        empTotal: empSSF,
        emplPF: emplSSF,
        emplAcc: 0,
        emplDep: 0,
        emplMed: 0,
        emplTotal: emplSSF,
        sst: round2(empSSF + emplSSF),
        isPfOnly: true
      }
    }

    return {
      empPF: round2(empSSF * (10 / empRate)),   
      empMed: round2(empSSF * (1 / empRate)),   
      empTotal: empSSF,
      emplPF: round2(emplSSF * (17.33 / emplRate)), 
      emplAcc: round2(emplSSF * (1.40 / emplRate)),  
      emplDep: round2(emplSSF * (0.27 / emplRate)),  
      emplMed: round2(emplSSF * (1.00 / emplRate)),  
      emplTotal: emplSSF,
      sst: round2(empSSF + emplSSF),             
      isPfOnly: false
    }
  }

const handleSlipSort = (field) => {
    const isTextSort = ['name', 'department', 'pan'].includes(field)
    if (slipSortField !== field) {
      setSlipSortField(field)
      setSlipSortDir(isTextSort ? 'asc' : 'desc')
    } else {
      if (slipSortDir === (isTextSort ? 'asc' : 'desc')) {
        setSlipSortDir(isTextSort ? 'desc' : 'asc')
      } else {
        setSlipSortField(null)
        setSlipSortDir(null)
      }
    }
  }

  const getSortedSlips = () => {
    const slips = currentRun?.payslips || []
    if (!slipSortField || !slipSortDir) return slips
    return [...slips].sort((a, b) => {
      let valA, valB
      if (slipSortField === 'name') {
        valA = (a.employee?.users?.name || '').toLowerCase()
        valB = (b.employee?.users?.name || '').toLowerCase()
        return slipSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (slipSortField === 'department') {
        valA = (a.employee?.department?.name || '').toLowerCase()
        valB = (b.employee?.department?.name || '').toLowerCase()
        return slipSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (slipSortField === 'pan') {
        valA = (a.employee?.pan_number || '').toLowerCase()
        valB = (b.employee?.pan_number || '').toLowerCase()
        return slipSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (slipSortField === 'sst') {
        valA = Number(a.ssf_employee || 0) + Number(a.ssf_employer || 0)
        valB = Number(b.ssf_employee || 0) + Number(b.ssf_employer || 0)
        return slipSortDir === 'desc' ? valB - valA : valA - valB
      }
      const numFields = {
        basic: 'basic_salary',
        allowances: 'allowances',
        gross: 'gross_salary',
        ssf_emp: 'ssf_employee',
        ssf_empl: 'ssf_employer',
        tds: 'tax_amount',
        cit: 'cit_amount',
        net: 'net_salary',
        absent: 'absent_days'
      }
      const key = numFields[slipSortField]
      if (key) {
        valA = Number(a[key] || 0)
        valB = Number(b[key] || 0)
        return slipSortDir === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  const slipSortIcon = (field) => slipSortField === field ? (slipSortDir === 'asc' ? '▲' : '▼') : '⇅'

const handleRunSort = (field) => {
    const isTextSort = ['period', 'status'].includes(field)
    if (sortField !== field) {
      setSortField(field)
      setSortDirection(isTextSort ? 'asc' : 'desc')
    } else {
      if (sortDirection === (isTextSort ? 'asc' : 'desc')) {
        setSortDirection(isTextSort ? 'desc' : 'asc')
      } else {
        setSortField(null)
        setSortDirection(null)
      }
    }
  }

  const getSortedAndFilteredRuns = () => {
    let filtered = runs.filter(r => {
      
      if (filterStatus !== 'all') {
        if (filterStatus !== r.status.toLowerCase()) return false
      }
      
      if (searchText) {
        const search = searchText.toLowerCase()
        const matchPeriod = (r.period || '').toLowerCase().includes(search)
        if (!matchPeriod) return false
      }
      return true
    })

    if (!sortField || !sortDirection) return filtered

    return filtered.sort((a, b) => {
      let valA, valB
      if (sortField === 'period') {
        valA = (a.period || '').toLowerCase()
        valB = (b.period || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'status') {
        valA = (a.status || '').toLowerCase()
        valB = (b.status || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'gross') {
        valA = Number(a.total_gross || 0)
        valB = Number(b.total_gross || 0)
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  const runSortIcon = (field) => sortField === field ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'

return (
    <DashboardLayout isNonScrollable={true}>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="topbar-title">Payroll Management</div>
          <span style={{
            background: 'rgba(245,166,35,0.12)', border: '1px solid rgba(245,166,35,0.25)',
            borderRadius: '10px', padding: '2px 8px', fontSize: '9px', color: 'var(--gold2)',
            fontFamily: 'var(--font-head)', letterSpacing: '0.5px'
          }}>
            {genMonth === 0 ? `YEARLY ${genYear}` : `${MONTHS[genMonth - 1]?.toUpperCase()} ${genYear}`}
          </span>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => dispatch(getPayrollRuns())} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      <div className="page-content page-content-viewport-locked">
        {}
        {activeTab === 'runs' && (
          <div className='stats-grid mb-20'>
            <KpiCard
              icon={<BarChart2 size={18} color="#A78BFA" />}
              label="Total Payroll Runs"
              value={runs.length}
              accentColor="#7C3AED"
              sub="All time runs"
            />
            <KpiCard
              icon={<Edit3 size={18} color="#FCD34D" />}
              label="Draft"
              value={runs.filter(r => r.status === 'draft').length}
              accentColor="#F5A623"
              sub="Pending review"
            />
            <KpiCard
              icon={<CheckCircle size={18} color="#34D399" />}
              label="Finalized"
              value={runs.filter(r => r.status === 'finalized').length}
              accentColor="#10B981"
              sub="Approved & locked"
            />
            <KpiCard
              icon={<Banknote size={18} color="#60A5FA" />}
              label="Paid"
              value={runs.filter(r => r.status === 'paid').length}
              accentColor="#3B82F6"
              sub="Disbursed to employees"
            />
          </div>
        )}

        <div className="section-label">Payroll Runs</div>
        {}
        <div className="settlement-tabs mb-16">
          <button className={`settlement-tab ${activeTab === 'runs' ? 'active' : ''}`} onClick={() => { setActiveTab('runs'); dispatch(getPayrollRuns()); }}>
            <FileText size={14} /> Payroll Runs
          </button>
          {currentRun && (
            <button className={`settlement-tab ${activeTab === 'detail' ? 'active' : ''}`} onClick={() => setActiveTab('detail')}>
              <DollarSign size={14} /> {currentRun.period?.endsWith('-00') ? `Yearly ${currentRun.period.split('-')[0]}` : currentRun.period}
            </button>
          )}
        </div>

        {}
        {activeTab === 'runs' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0, flex: 1 }}>
            <div className="card-header flex-wrap-gap-10">
              <div>
                <div className="card-title">Payroll Runs</div>
                <p className="text-xxs text-muted margin-top-2">Generate, review, and finalize monthly payroll</p>
              </div>
              <div className="flex-align-center-gap-8">
                <select className="input text-xs input-w-120" value={genMonth} onChange={e => setGenMonth(Number(e.target.value))}>
                  <option value={0}>Yearly</option>
                  {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
                <input type="number" className="input text-xs input-w-80" value={genYear} onChange={e => setGenYear(Number(e.target.value))} />
                <button className="btn btn-violet btn-sm" onClick={handleGenerate} disabled={loading}>
                  <Play size={13} /> Generate
                </button>
              </div>
            </div>
            <div className="card-header flex-wrap-gap-10 border-top-1 pt-12">
              <input
                className="input w-200 p-6-12 text-xs"
                placeholder="Search period…"
                value={searchText}
                onChange={e => { setSearchText(e.target.value); setSortField(null); setSortDirection(null) }}
              />
              <div className="attn-filter-group">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'draft', label: 'Draft' },
                  { key: 'finalized', label: 'Finalized' },
                  { key: 'paid', label: 'Paid' },
                ].map(opt => (
                  <button
                    key={opt.key}
                    className={`btn btn-sm ${filterStatus === opt.key ? 'btn-violet' : 'btn-outline'}`}
                    onClick={() => { setFilterStatus(opt.key); setSortField(null); setSortDirection(null) }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-wrap" style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th onClick={() => handleRunSort('period')} className="table-sort-header">
                      Period <span className="sort-indicator">{runSortIcon('period')}</span>
                    </th>
                    <th>Employees</th>
                    <th onClick={() => handleRunSort('gross')} className="table-sort-header">
                      Gross Total <span className="sort-indicator">{runSortIcon('gross')}</span>
                    </th>
                    <th>Tax</th>
                    <th>SSF</th>
                    <th>Net Total</th>
                    <th onClick={() => handleRunSort('status')} className="table-sort-header">
                      Status <span className="sort-indicator">{runSortIcon('status')}</span>
                    </th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {getSortedAndFilteredRuns().map(r => {
                    const formattedPeriod = r.period?.endsWith('-00') ? `Yearly ${r.period.split('-')[0]}` : r.period;
                    return (
                      <tr key={r.id}>
                        <td><span className="font-semibold">{formattedPeriod}</span></td>
                        <td>{r.employee_count || r._count?.payslips || 0}</td>
                        <td>{fmt(r.total_gross)}</td>
                        <td>{fmt(r.total_tax)}</td>
                        <td>{fmt(r.total_ssf)}</td>
                        <td><span className="font-semibold text-green">{fmt(r.total_net)}</span></td>
                        <td>{getStatusBadge(r.status)}</td>
                        <td>
                          <div className="flex-align-center-gap-4">
                            <button className="btn btn-outline btn-xs" onClick={() => handleViewRun(r.id)}>View</button>
                            {r.status === 'DRAFT' && (
                              <button
                                className="btn btn-danger btn-xs"
                                onClick={() => handleDeleteDraft(r.id)}
                                title="Delete this draft"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {getSortedAndFilteredRuns().length === 0 && (
                    <tr><td colSpan="8" className="text-align-center text-muted p-24">No payroll runs found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {}
        {activeTab === 'detail' && currentRun && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0, flex: 1 }}>
            <div className="card-header flex-wrap-gap-10">
              <div>
                <div className="card-title">Payroll: {currentRun.period?.endsWith('-00') ? `Yearly ${currentRun.period.split('-')[0]}` : currentRun.period} {getStatusBadge(currentRun.status)}</div>
                <p className="text-xxs text-muted margin-top-2">
                  {currentRun.status === 'DRAFT' ? 'Review and adjust individual payslips before finalizing' : 'Payroll is locked'}
                </p>
              </div>
              <div className="flex-align-center-gap-8">
                {currentRun.status === 'DRAFT' && (
                  <button className="btn btn-blue btn-sm" onClick={handleFinalize}>
                    <Lock size={13} /> Finalize
                  </button>
                )}
                {currentRun.status === 'FINALIZED' && (
                  <button className="btn btn-green btn-sm" onClick={handleMarkPaid}>
                    <CheckCircle size={13} /> Mark Paid
                  </button>
                )}
                {(currentRun.status === 'FINALIZED' || currentRun.status === 'PAID') && (
                  <button className="btn btn-red btn-sm" onClick={handleTerminate}>
                    <XCircle size={13} /> Terminate
                  </button>
                )}
              </div>
            </div>

            <div className="table-wrap" style={{ flex: 1, overflowX: 'auto', overflowY: 'auto', minHeight: 0 }}>
              <style>{`
                .payroll-run-table thead tr:first-child th {
                  position: sticky !important;
                  top: 0 !important;
                  z-index: 102 !important;
                  background-color: #ffffff !important;
                  color: #000000 !important;
                  height: 32px !important;
                  box-sizing: border-box !important;
                }
                .payroll-run-table thead tr:last-child th {
                  position: sticky !important;
                  top: 32px !important;
                  z-index: 101 !important;
                  background-color: #f5f5f5 !important;
                  color: #000000 !important;
                  height: 28px !important;
                  box-sizing: border-box !important;
                }
                .payroll-run-table th,
                .payroll-run-table td {
                  border: 1px solid #d0d0d0 !important;
                  padding: 5px 8px !important;
                }
                
                /* Sticky column styles */
                .sticky-col-1 {
                  position: sticky !important;
                  left: 0 !important;
                  z-index: 10 !important;
                  background-color: #ffffff !important;
                  width: 60px !important;
                  min-width: 60px !important;
                  max-width: 60px !important;
                  box-sizing: border-box !important;
                }
                .sticky-col-2 {
                  position: sticky !important;
                  left: 60px !important;
                  z-index: 10 !important;
                  background-color: #ffffff !important;
                  width: 150px !important;
                  min-width: 150px !important;
                  max-width: 150px !important;
                  border-right: 2px solid #999 !important;
                  box-sizing: border-box !important;
                }
                
                th.sticky-col-1 {
                  z-index: 106 !important;
                  background-color: #ffffff !important;
                  color: #000000 !important;
                }
                th.sticky-col-2 {
                  z-index: 106 !important;
                  background-color: #ffffff !important;
                  color: #000000 !important;
                }
                tr:last-child th.sticky-col-1 {
                  background-color: #f5f5f5 !important;
                }
                tr:last-child th.sticky-col-2 {
                  background-color: #f5f5f5 !important;
                }
                
                .row-override .sticky-col-1,
                .row-override .sticky-col-2 {
                  background-color: #fffbeb !important; /* Soft yellow for override sticky cells */
                }
              `}</style>
              <table className="payroll-run-table" style={{ minWidth: '2200px', borderCollapse: 'collapse' }}>
                <thead>
                  {}
                  <tr>
                    {}
                    <th colSpan={2} className="sticky-col-1" style={{ background: '#fff', color: '#000', textAlign: 'center', borderBottom: '1px solid #d0d0d0', padding: '6px 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', zIndex: 107 }}>
                      Employee Info
                    </th>
                    <th colSpan={3} style={{ background: '#fff', color: '#000', textAlign: 'center', borderBottom: '1px solid #d0d0d0', borderRight: '2px solid #999', padding: '6px 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em' }}>
                      Attendance
                    </th>
                    {}
                    <th rowSpan={2} onClick={() => handleSlipSort('basic')} className="table-sort-header" style={{ background: '#fff', color: '#000', verticalAlign: 'middle', borderRight: '1px solid #d0d0d0', whiteSpace: 'nowrap' }}>
                      Basic Salary <span className="sort-indicator">{slipSortIcon('basic')}</span>
                    </th>
                    {}
                    <th rowSpan={2} onClick={() => handleSlipSort('allowances')} className="table-sort-header" style={{ background: '#fff', color: '#000', verticalAlign: 'middle', borderRight: '1px solid #d0d0d0', whiteSpace: 'nowrap' }}>
                      Allowance <span className="sort-indicator">{slipSortIcon('allowances')}</span>
                    </th>
                    {}
                    <th rowSpan={2} style={{ background: '#fff', color: '#000', verticalAlign: 'middle', borderRight: '1px solid #d0d0d0', whiteSpace: 'nowrap' }}>
                      Leave
                    </th>
                    {}
                    <th rowSpan={2} style={{ background: '#fff', color: '#000', verticalAlign: 'middle', borderRight: '2px solid #999', whiteSpace: 'nowrap' }}>
                      Festival
                    </th>
                    {}
                    <th colSpan={5} style={{ background: '#fff', color: '#000', textAlign: 'center', borderBottom: '1px solid #d0d0d0', borderRight: '2px solid #999', padding: '6px 10px', fontSize: '11px', fontWeight: 700 }}>
                      Employer's SSF Contribution
                    </th>
                    {/* Gross */}
                    <th rowSpan={2} onClick={() => handleSlipSort('gross')} className="table-sort-header" style={{ verticalAlign: 'middle', background: '#fff', color: '#000', borderRight: '2px solid #999', whiteSpace: 'nowrap', fontWeight: 700 }}>
                      Gross <span className="sort-indicator">{slipSortIcon('gross')}</span>
                    </th>
                    {/* Employee's Contribution */}
                    <th colSpan={4} style={{ background: '#fff', color: '#000', textAlign: 'center', borderBottom: '1px solid #d0d0d0', borderRight: '2px solid #999', padding: '6px 10px', fontSize: '11px', fontWeight: 700 }}>
                      Employee's SSF Contribution
                    </th>
                    {/* Tax */}
                    <th colSpan={5} style={{ background: '#fff', color: '#000', textAlign: 'center', borderBottom: '1px solid #d0d0d0', borderRight: '2px solid #999', padding: '6px 10px', fontSize: '11px', fontWeight: 700 }}>
                      Tax (Nepal Budget Slabs)
                    </th>
                    {/* Advance */}
                    <th rowSpan={2} style={{ background: '#fff', color: '#000', verticalAlign: 'middle', borderRight: '1px solid #d0d0d0', whiteSpace: 'nowrap' }}>Advance</th>
                    {/* Total Deduction */}
                    <th rowSpan={2} style={{ background: '#fff', color: '#000', verticalAlign: 'middle', borderRight: '1px solid #d0d0d0', whiteSpace: 'nowrap', fontWeight: 700 }}>Total Deduction</th>
                    {/* Net Pay */}
                    <th rowSpan={2} onClick={() => handleSlipSort('net')} className="table-sort-header" style={{ verticalAlign: 'middle', background: '#fff', color: '#000', borderRight: '2px solid #999', whiteSpace: 'nowrap', fontWeight: 700 }}>
                      Net Pay <span className="sort-indicator">{slipSortIcon('net')}</span>
                    </th>
                    {/* Other Info */}
                    <th colSpan={6} style={{ background: '#fff', color: '#000', textAlign: 'center', borderBottom: '1px solid #d0d0d0', padding: '6px 10px', fontSize: '11px', fontWeight: 700 }}>
                      Bank & Identification
                    </th>
                    {currentRun.status === 'DRAFT' && <th rowSpan={2} style={{ background: '#fff', color: '#000', verticalAlign: 'middle' }}>Edit</th>}
                  </tr>

                  {/* ── Row 2: Column sub-headers ── */}
                  <tr>
                    {/* Employee Info sub-columns */}
                    <th className="sticky-col-1">Emp ID</th>
                    <th onClick={() => handleSlipSort('name')} className="table-sort-header sticky-col-2">Name <span className="sort-indicator">{slipSortIcon('name')}</span></th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap', fontSize: '11px' }}>Workdays</th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap', fontSize: '11px' }}>Presentdays</th>
                    <th onClick={() => handleSlipSort('absent')} className="table-sort-header" style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap', fontSize: '11px', borderRight: '2px solid #999' }}>Absent Days <span className="sort-indicator">{slipSortIcon('absent')}</span></th>
                    {/* Employer's Contribution sub-columns */}
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>Old Age (17.33%)</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>Accident (1.40%)</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>Dependent (0.27%)</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>Medical (1.00%)</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000', fontWeight: 700, borderRight: '2px solid #999' }}>Total</th>
                    {}
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>PF (10%)</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>SST (1%)</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>CIT</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000', fontWeight: 700, borderRight: '2px solid #999' }}>Total</th>
                    {}
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>1%</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>10%</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>20%</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000' }}>27%</th>
                    <th style={{ whiteSpace: 'nowrap', fontSize: '11px', background: '#f5f5f5', color: '#000', borderRight: '2px solid #999' }}>29%</th>
                    {}
                    <th onClick={() => handleSlipSort('pan')} className="table-sort-header" style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap' }}>PAN No. <span className="sort-indicator">{slipSortIcon('pan')}</span></th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap' }}>Bank Name</th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap' }}>Bank Account</th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap' }}>SSF No.</th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap' }}>PF No.</th>
                    <th style={{ background: '#f5f5f5', color: '#000', whiteSpace: 'nowrap' }}>CIT No.</th>
                  </tr>
                </thead>

                <tbody>
                  {(() => {
                    const slips = getSortedSlips()
                    return (
                      <>
                        {slips.map(slip => {
                          const ssf = ssfBreak(slip)
                          const emp = slip.employee || {}
                          const leaveEncashAmt = Number(slip.leave_encashment || 0)
                          return (
                            <tr key={slip.id} className={slip.is_manual_override ? 'row-override' : ''}>
                              {}
                              <td className="sticky-col-1" style={{ whiteSpace: 'nowrap' }}><span className="text-xxs text-muted">#{emp.id || '—'}</span></td>
                              <td className="sticky-col-2" style={{ whiteSpace: 'nowrap' }}><span className="font-semibold text-xs">{emp.users?.name || '—'}</span></td>
                              <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>{slip.work_days ?? '—'}</td>
                              <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>{slip.present_days ?? '—'}</td>
                              <td style={{ whiteSpace: 'nowrap', textAlign: 'center', borderRight: '2px solid #999' }}>{slip.absent_days ?? 0}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(Number(slip.basic_salary || 0))}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.allowance ?? slip.allowances)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(leaveEncashAmt)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap', borderRight: '2px solid #999' }}>{fmt(slip.festival || 0)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(ssf.emplPF)}</td>
                              <td style={{ whiteSpace: 'nowrap', color: ssf.isPfOnly ? '#888' : 'inherit' }}>{ssf.isPfOnly ? '—' : fmt(ssf.emplAcc)}</td>
                              <td style={{ whiteSpace: 'nowrap', color: ssf.isPfOnly ? '#888' : 'inherit' }}>{ssf.isPfOnly ? '—' : fmt(ssf.emplDep)}</td>
                              <td style={{ whiteSpace: 'nowrap', color: ssf.isPfOnly ? '#888' : 'inherit' }}>{ssf.isPfOnly ? '—' : fmt(ssf.emplMed)}</td>
                              <td style={{ fontWeight: 600, borderRight: '2px solid #999', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: '100%', justifyContent: 'space-between' }}>
                                  <span>{fmt(ssf.emplTotal)}</span>
                                  <span className={`badge ${ssf.isPfOnly ? 'badge-blue' : 'badge-green'}`} style={{ padding: '1px 4px', fontSize: '9px', lineHeight: 1 }}>
                                    {ssf.isPfOnly ? 'PF' : 'SSF'}
                                  </span>
                                </div>
                              </td>

                              {}
                              <td style={{ fontWeight: 700, borderRight: '2px solid #999', whiteSpace: 'nowrap' }}>{fmt(slip.gross_salary)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(ssf.empPF)}</td>
                              <td style={{ whiteSpace: 'nowrap', color: ssf.isPfOnly ? '#888' : 'inherit' }}>{ssf.isPfOnly ? '—' : fmt(ssf.empMed)}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.cit_amount)}</td>
                              <td style={{ fontWeight: 600, borderRight: '2px solid #999', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: '100%', justifyContent: 'space-between' }}>
                                  <span>{fmt(Number(slip.ssf_employee || 0) + Number(slip.cit_amount || 0))}</span>
                                  <span className={`badge ${ssf.isPfOnly ? 'badge-blue' : 'badge-green'}`} style={{ padding: '1px 4px', fontSize: '9px', lineHeight: 1 }}>
                                    {ssf.isPfOnly ? 'PF' : 'SSF'}
                                  </span>
                                </div>
                              </td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.tax_breakdown?.['1'] ?? 0)}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.tax_breakdown?.['10'] ?? 0)}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.tax_breakdown?.['20'] ?? 0)}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.tax_breakdown?.['27'] ?? 0)}</td>
                              <td style={{ borderRight: '2px solid #999', whiteSpace: 'nowrap' }}>{fmt(slip.tax_breakdown?.['29'] ?? 0)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}>{fmt(slip.other_deductions || 0)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{fmt(slip.total_deductions)}</td>

                              {}
                              <td style={{ borderRight: '2px solid #999', whiteSpace: 'nowrap', fontWeight: 700 }}>{fmt(slip.net_salary)}</td>

                              {}
                              <td style={{ whiteSpace: 'nowrap' }}><span className="text-xxs">{emp.pan_number || '—'}</span></td>
                              <td style={{ whiteSpace: 'nowrap' }}><span className="text-xxs">{emp.bank_name || '—'}</span></td>
                              <td style={{ whiteSpace: 'nowrap' }}><span className="text-xxs">{emp.bank_account || '—'}</span></td>
                              <td style={{ whiteSpace: 'nowrap' }}><span className="text-xxs">{emp.ssf_number || '—'}</span></td>
                              <td style={{ whiteSpace: 'nowrap' }}><span className="text-xxs">{emp.pf_number || '—'}</span></td>
                              <td style={{ whiteSpace: 'nowrap' }}><span className="text-xxs">{emp.cit_number || '—'}</span></td>

                              {currentRun.status === 'DRAFT' && (
                                <td>
                                  <button className="btn btn-outline btn-xs" onClick={() => openEditSlip(slip)}>
                                    <Edit3 size={12} />
                                  </button>
                                </td>
                              )}
                            </tr>
                          )
                        })}
                        {slips.length === 0 && (
                          <tr>
                            <td colSpan={currentRun.status === 'DRAFT' ? 31 : 30} className="text-align-center text-muted p-16">
                              No payslips available
                            </td>
                          </tr>
                        )}
                      </>
                    )
                  })()}
                </tbody>
              </table>
            </div>

            {}
            {currentRun.pagination && currentRun.pagination.totalPages > 1 && (
              <div className="flex-between-center mt-12 pt-10 border-top-1">
                <span className="text-sm text-muted text-xxs">
                  {(() => {
                    const { page, limit, total } = currentRun.pagination
                    const start = total > 0 ? (page - 1) * limit + 1 : 0
                    const end = Math.min(page * limit, total)
                    return total > 0 ? `Showing ${start}–${end} of ${total} employees` : 'No payslips'
                  })()}
                </span>
                <div className="pagination-controls">
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      const prev = slipPage - 1
                      setSlipPage(prev)
                      dispatch(getPayrollRunDetails(currentRun.id, prev, SLIP_PAGE_SIZE))
                    }}
                    disabled={slipPage <= 1 || loading}
                  >
                    ← Prev
                  </button>
                  <span className="text-xs text-muted" style={{ padding: '0 8px' }}>
                    Page {slipPage} of {currentRun.pagination.totalPages || 1}
                  </span>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      const next = slipPage + 1
                      setSlipPage(next)
                      dispatch(getPayrollRunDetails(currentRun.id, next, SLIP_PAGE_SIZE))
                    }}
                    disabled={slipPage >= (currentRun.pagination.totalPages || 1) || loading}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {}
      {editingSlip && (
        <div className="contract-modal-overlay" onClick={() => setEditingSlip(null)}>
          <div className="contract-modal shift-modal modal-max-width-900" onClick={e => e.stopPropagation()}>
            <div className="contract-modal-header">
              <div>
                <h3>Adjust Payslip</h3>
                <p className="text-xs text-muted p-text-xs-muted">{editingSlip.employee?.users?.name} • {editingSlip.employee?.department?.name}</p>
              </div>
              <button type="button" className="contract-modal-close-btn" onClick={() => setEditingSlip(null)}>×</button>
            </div>

            <div className="contract-modal-body modal-padding-20">
              {}
              <div className="grid-3-gap-12">
                <div className="summary-card summary-card-violet">
                  <span className="summary-card-label">Gross Salary</span>
                  <span className="summary-card-value text-violet">{fmt(editingSlip.gross_salary)}</span>
                </div>
                <div className="summary-card summary-card-red">
                  <span className="summary-card-label">Total Deductions</span>
                  <span className="summary-card-value text-red">{fmt(editingSlip.ssf_employee + editingSlip.tax_amount + editingSlip.cit_amount + editingSlip.other_deductions)}</span>
                </div>
                <div className="summary-card summary-card-green">
                  <span className="summary-card-label">Net Salary</span>
                  <span className="summary-card-value text-green">{fmt(editingSlip.net_salary)}</span>
                </div>
              </div>

              {}
              <div className="mb-20 w-100">
                <div className="text-xs font-semibold mb-12 text-uppercase letter-spacing-sm text-muted">Deduction Breakdown</div>

                {}
                <div className="mb-16">
                  <div className="deduction-row">
                    <label className="input-label">TDS (Tax)</label>
                    <span className="deduction-percentage">{((editForm.tax_amount / editingSlip.gross_salary) * 100).toFixed(1)}% of gross</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="number"
                      className="input"
                      value={editForm.tax_amount}
                      onChange={e => setEditForm(p => ({ ...p, tax_amount: Number(e.target.value) }))}
                      style={{ flex: 1 }}
                    />
                    <div className="text-xs" style={{ color: 'var(--text3)', minWidth: '80px', textAlign: 'right' }}>Rs. {editForm.tax_amount.toLocaleString()}</div>
                  </div>
                </div>

                {}
                <div className="mb-16">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="input-label">SSF Employee Contribution</label>
                    <span className="text-xxs" style={{ color: 'var(--text3)' }}>{((editForm.ssf_employee / editingSlip.gross_salary) * 100).toFixed(1)}% of gross</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="number"
                      className="input"
                      value={editForm.ssf_employee}
                      onChange={e => setEditForm(p => ({ ...p, ssf_employee: Number(e.target.value) }))}
                      style={{ flex: 1 }}
                    />
                    <div className="text-xs" style={{ color: 'var(--text3)', minWidth: '80px', textAlign: 'right' }}>Rs. {editForm.ssf_employee.toLocaleString()}</div>
                  </div>
                </div>

                {}
                <div className="mb-16">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="input-label">CIT (Citizen Income Tax)</label>
                    <span className="text-xxs" style={{ color: 'var(--text3)' }}>Fixed contribution</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="number"
                      className="input"
                      value={editForm.cit_amount}
                      onChange={e => setEditForm(p => ({ ...p, cit_amount: Number(e.target.value) }))}
                      style={{ flex: 1 }}
                    />
                    <div className="text-xs" style={{ color: 'var(--text3)', minWidth: '80px', textAlign: 'right' }}>Rs. {editForm.cit_amount.toLocaleString()}</div>
                  </div>
                </div>

                {}
                <div className="mb-16">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="input-label">Other Deductions</label>
                    <span className="text-xxs" style={{ color: 'var(--text3)' }}>Additional deductions</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="number"
                      className="input"
                      value={editForm.other_deductions}
                      onChange={e => setEditForm(p => ({ ...p, other_deductions: Number(e.target.value) }))}
                      style={{ flex: 1 }}
                    />
                    <div className="text-xs" style={{ color: 'var(--text3)', minWidth: '80px', textAlign: 'right' }}>Rs. {editForm.other_deductions.toLocaleString()}</div>
                  </div>
                </div>
              </div>

              {}
              <div style={{ height: '1px', background: 'var(--border)', margin: '20px 0', width: '100%' }}></div>

              {}
              <div className="mb-16" style={{ width: '100%' }}>
                <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>
                  📝 Reason for Adjustment
                </label>
                <textarea
                  className="input"
                  value={editForm.override_notes}
                  onChange={e => setEditForm(p => ({ ...p, override_notes: e.target.value }))}
                  placeholder="Explain why you're adjusting this payslip (e.g., bonus, penalty, correction, etc.)"
                  style={{ minHeight: '80px', fontFamily: 'inherit', resize: 'vertical', padding: '12px' }}
                />
                <p className="text-xxs" style={{ color: 'var(--text3)', marginTop: '8px' }}>This note will be recorded in the audit trail</p>
              </div>

              {}
              <div style={{
                padding: '16px',
                borderRadius: 'var(--radius)',
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                marginTop: '20px',
                width: '100%'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="text-sm font-semibold">Calculated Net Salary:</span>
                  <span className="font-bold" style={{ fontSize: '18px', color: 'var(--green)' }}>
                    {fmt(editingSlip.gross_salary - (editForm.tax_amount + editForm.ssf_employee + editForm.cit_amount + editForm.other_deductions))}
                  </span>
                </div>
              </div>
            </div>

            {}
            <div className="confirm-modal-footer">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setEditingSlip(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={handleSaveSlip}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <CheckCircle size={14} /> Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <ConfirmationModal
          isOpen={true}
          title={confirmAction.title}
          message={confirmAction.message}
          onConfirm={confirmAction.onConfirm}
          onClose={() => setConfirmAction(null)}
        />
      )}
    </DashboardLayout>
  )
}

export default PayrollRun
