import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { useNavigate, Link } from 'react-router-dom'
import { getAllEmployees, getEmployeeGroups, createEmployeeGroup } from '../api/employeeActions'
import { getPendingLeaves } from '../api/leaveActions'
import { getAllSalaries } from '../api/salaryActions'
import { formatDate } from '../utils/dateHelper'
import { LogIn, LogOut, RefreshCw, Users, DollarSign, TrendingUp, AlertCircle } from 'lucide-react'
import NepaliDate from 'nepali-date-converter'
import toast from 'react-hot-toast'
import { clockInEmployee, clockOutEmployee, getTodayAttendanceStatus } from '../api/attendanceActions'

function getNepaliFiscalYear() {
  try {
    const nd = new NepaliDate(new Date())
    const npYear = nd.getYear()    
    const npMonth = nd.getMonth()  
    const fyStart = npMonth >= 3 ? npYear : npYear - 1
    const fyEnd = (fyStart + 1) % 100  
    return `${fyStart}/${String(fyEnd).padStart(2, '0')}`
  } catch {
    return ''
  }
}

function buildDonutSegments(data, cx, cy, r) {
  const total = data.reduce((s, d) => s + d.value, 0)
  if (!total) return []

  let angle = -Math.PI / 2
  return data.map((d) => {
    const sweep = (d.value / total) * 2 * Math.PI
    const x1 = cx + r * Math.cos(angle)
    const y1 = cy + r * Math.sin(angle)
    angle += sweep
    const x2 = cx + r * Math.cos(angle)
    const y2 = cy + r * Math.sin(angle)
    const large = sweep > Math.PI ? 1 : 0
    return {
      d: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`,
      color: d.color,
      label: d.label
    }
  })
}

const DEPT_COLORS = ['#7C3AED', '#F5A623', '#10B981', '#3B82F6', '#F97316', '#EC4899']

function LiveClock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="live-clock-badge">
      <div className="live-clock-dot" />
      <span className="live-clock-time">
        {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
      </span>
      <span style={{ color: 'var(--text3)', fontSize: '10px' }}>
        {time.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}
      </span>
    </div>
  )
}

function KpiCard({ icon, label, value, sub, subBadge, subBadgeStyle, accentColor, urgent = false }) {
  return (
    <div className="kpi-stat-card">
      {urgent && <div className="kpi-urgent-ring" />}
      <div className="kpi-card-accent" style={{ background: accentColor }} />
      <div className="kpi-card-icon" style={{ background: `${accentColor}22` }}>
        {icon}
      </div>
      <div className="kpi-main-value" style={{ backgroundImage: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)` }}>
        {value}
      </div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-sub">
        {subBadge && (
          <span className="kpi-sub-badge" style={subBadgeStyle}>{subBadge}</span>
        )}
        {sub}
      </div>
    </div>
  )
}

function QuickOpTile({ icon, label, sub, accentColor, onClick }) {
  return (
    <button
      className="quick-op-tile"
      style={{ '--tile-accent': accentColor }}
      onClick={onClick}
    >
      <div className="quick-op-icon" style={{ background: `${accentColor}22` }}>
        {icon}
      </div>
      <div className="quick-op-label">{label}</div>
      <div className="quick-op-sub">{sub}</div>
      <span className="quick-op-arrow">↗</span>
    </button>
  )
}

function AlertPill({ variant, icon, title, sub, onClick }) {
  return (
    <div 
      className={`alert-pill alert-pill-${variant} ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
    >
      <span className="alert-pill-icon">{icon}</span>
      <div>
        <div className="alert-pill-title">{title}</div>
        <div className="alert-pill-sub">{sub}</div>
      </div>
    </div>
  )
}

function AdminDashboard() {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const { user } = useSelector(state => state.auth)
  const { employees, loading: empLoading, groups } = useSelector(state => state.employees)
  const { pendingLeaves: pendingLeavesList, loading: leavesLoading } = useSelector(state => state.leaves)
  const { salaries } = useSelector(state => state.salaries)
  const {
    attendance: myAttendance,
    clockinStartTime
  } = useSelector(state => state.attendance)

  const isManagerStaff = ['HR', 'DEPARTMENT_HEAD'].includes(user?.role)
  const [selfClockLoading, setSelfClockLoading] = useState(false)

  const [showAddGroupModal, setShowAddGroupModal] = useState(false)
  const [groupForm, setGroupForm] = useState({ name: '', description: '' })
  const [submitting, setSubmitting] = useState(false)

  const handleCreateGroupSubmit = async (e) => {
    e.preventDefault()
    if (!groupForm.name.trim()) return toast.error('Name is required')
    setSubmitting(true)
    const newGroup = await dispatch(createEmployeeGroup(groupForm))
    setSubmitting(false)
    if (newGroup) {
      setGroupForm({ name: '', description: '' })
      setShowAddGroupModal(false)
    }
  }

  const pendingLeaves = pendingLeavesList ? pendingLeavesList.length : 0

  const canViewSalaries = ['ADMIN', 'SUPER_ADMIN', 'HR'].includes(user?.role)

  useEffect(() => {
    dispatch(getAllEmployees())
    dispatch(getPendingLeaves())
    dispatch(getEmployeeGroups())
    if (canViewSalaries) {
      dispatch(getAllSalaries())
    }
    if (isManagerStaff) {
      dispatch(getTodayAttendanceStatus())
    }
  }, [dispatch, canViewSalaries, isManagerStaff])

  const [sortField, setSortField] = useState(null)
  const [sortDirection, setSortDirection] = useState(null)

  const handleSort = (field) => {
    const isDefaultAsc = ['name', 'branch', 'department', 'position'].includes(field)

    if (sortField !== field) {
      setSortField(field)
      setSortDirection(isDefaultAsc ? 'asc' : 'desc')
    } else {
      if (sortDirection === (isDefaultAsc ? 'asc' : 'desc')) {
        setSortDirection(isDefaultAsc ? 'desc' : 'asc')
      } else {
        setSortField(null)
        setSortDirection(null)
      }
    }
  }

  const getSortedEmployees = () => {
    if (!sortField || !sortDirection) return employees

    return [...employees].sort((a, b) => {
      let valA, valB
      if (sortField === 'name') {
        valA = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase()
        valB = `${b.first_name || ''} ${b.last_name || ''}`.trim().toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'branch') {
        valA = (a.branch || '').toLowerCase()
        valB = (b.branch || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'department') {
        valA = (a.department || '').toLowerCase()
        valB = (b.department || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'position') {
        valA = (a.position || '').toLowerCase()
        valB = (b.position || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'basic_salary') {
        valA = Number(a.basic_salary) || 0
        valB = Number(b.basic_salary) || 0
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      if (sortField === 'join_date') {
        valA = a.join_date ? new Date(a.join_date).getTime() : 0
        valB = b.join_date ? new Date(b.join_date).getTime() : 0
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      if (sortField === 'status') {
        valA = a.is_active ? 1 : 0
        valB = b.is_active ? 1 : 0
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  const activeEmployees = employees.filter(emp => emp.is_active !== false)
  const upcomingBirthdays = activeEmployees.filter(emp => {
    if (!emp.date_of_birth) return false
    const dob = new Date(emp.date_of_birth)
    const today = new Date()
    const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const b = new Date(today.getFullYear(), dob.getMonth(), dob.getDate())
    if (b < t) {
      b.setFullYear(today.getFullYear() + 1)
    }
    const diffTime = b - t
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays >= 0 && diffDays <= 30
  }).sort((a, b) => {
    const dobA = new Date(a.date_of_birth)
    const dobB = new Date(b.date_of_birth)
    const today = new Date()
    const bA = new Date(today.getFullYear(), dobA.getMonth(), dobA.getDate())
    const bB = new Date(today.getFullYear(), dobB.getMonth(), dobB.getDate())
    if (bA < today) bA.setFullYear(today.getFullYear() + 1)
    if (bB < today) bB.setFullYear(today.getFullYear() + 1)
    return bA - bB
  })
  const loading = empLoading || leavesLoading

  const totalPayroll = activeEmployees.reduce((sum, emp) => sum + Number(emp.basic_salary || 0), 0)
  const totalTax = salaries.reduce((sum, s) => sum + Number(s.tax_amount || 0), 0)

const deptMap = {}
  activeEmployees.forEach(emp => {
    const d = emp.department || 'Unassigned'
    if (!deptMap[d]) deptMap[d] = { count: 0, salary: 0 }
    deptMap[d].count += 1
    deptMap[d].salary += Number(emp.basic_salary || 0)
  })

  const departmentStats = Object.keys(deptMap).map((dept, index) => ({
    dept,
    employees: deptMap[dept].count,
    salary: deptMap[dept].salary,
    pct: activeEmployees.length ? Math.round((deptMap[dept].count / activeEmployees.length) * 100) : 0,
    color: DEPT_COLORS[index % DEPT_COLORS.length]
  }))

const donutData = departmentStats.map(d => ({ value: d.employees, color: d.color, label: d.dept }))
  const segments = buildDonutSegments(donutData, 60, 60, 46)

  return (
    <DashboardLayout>
      {}
      <div className='topbar'>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className='topbar-title'>Admin Dashboard</div>
          <span className='logo-sub' style={{
            background: 'rgba(124,58,237,0.12)',
            border: '1px solid rgba(124,58,237,0.25)',
            borderRadius: '10px',
            padding: '2px 8px',
            fontSize: '9px',
            color: 'var(--violet2)'
          }}>
            FY {getNepaliFiscalYear()}
          </span>
        </div>
        <div className='flex-align-center gap-8'>
          <LiveClock />
          <button className='btn btn-outline btn-sm'>Export Report</button>
          <button className='btn btn-gold btn-sm' onClick={() => navigate('/salaries')}>+ Run Payroll</button>
        </div>
      </div>

      <div className='page-content'>

        {}
        {isManagerStaff && (
          <div className="self-clock-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: '1', minWidth: '180px' }}>
              <div style={{
                width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0,
                background: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? '#2ecc71'
                  : myAttendance?.clock_out ? '#3498db' : 'rgba(255,255,255,0.2)',
                boxShadow: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? '0 0 6px rgba(46,204,113,0.6)' : 'none'
              }} />
              <div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text)', letterSpacing: '0.05em' }}>MY ATTENDANCE TODAY</div>
                <div style={{ fontSize: '11px', color: 'var(--text3)', marginTop: '1px' }}>
                  {myAttendance?.clock_in && !myAttendance?.clock_out
                    ? `Clocked in at ${new Date(myAttendance.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : myAttendance?.clock_out
                      ? `Done • ${parseFloat(myAttendance.hours_worked || 0).toFixed(1)} hrs worked`
                      : clockinStartTime ? `Shift starts ${clockinStartTime}` : 'Not clocked in yet'}
                </div>
              </div>
            </div>
            {myAttendance?.clock_in && (
              <div style={{ display: 'flex', gap: '1.2rem' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text3)', marginBottom: '2px' }}>IN</div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#2ecc71' }}>
                    {new Date(myAttendance.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                {myAttendance?.clock_out && (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text3)', marginBottom: '2px' }}>OUT</div>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#3498db' }}>
                      {new Date(myAttendance.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                )}
              </div>
            )}
            <button
              className="btn btn-sm"
              disabled={selfClockLoading || !!myAttendance?.clock_out}
              style={{
                background: myAttendance?.clock_in && !myAttendance?.clock_out ? 'rgba(231,76,60,0.15)' : myAttendance?.clock_out ? 'rgba(255,255,255,0.05)' : 'rgba(212,175,55,0.15)',
                border: myAttendance?.clock_in && !myAttendance?.clock_out ? '1px solid rgba(231,76,60,0.4)' : myAttendance?.clock_out ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(212,175,55,0.4)',
                color: myAttendance?.clock_in && !myAttendance?.clock_out ? '#e74c3c' : myAttendance?.clock_out ? 'var(--text3)' : '#D4AF37',
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                cursor: myAttendance?.clock_out ? 'not-allowed' : 'pointer',
                minWidth: '110px', justifyContent: 'center'
              }}
              onClick={async () => {
                setSelfClockLoading(true)
                if (!myAttendance?.clock_in) {
                  await dispatch(clockInEmployee({}))
                } else if (!myAttendance?.clock_out) {
                  await dispatch(clockOutEmployee())
                }
                setSelfClockLoading(false)
              }}
            >
              {selfClockLoading ? (
                <RefreshCw size={13} className="spin" />
              ) : myAttendance?.clock_in && !myAttendance?.clock_out ? (
                <><LogOut size={13} /> Clock Out</>
              ) : myAttendance?.clock_out ? (
                <>✓ Done for today</>
              ) : (
                <><LogIn size={13} /> Clock In</>
              )}
            </button>
          </div>
        )}

        {}
        <div className='stats-grid mb-20'>
          <KpiCard
            icon={<Users size={18} color="#A78BFA" />}
            label="Active Employees"
            value={activeEmployees.length}
            accentColor="#7C3AED"
            sub={`of ${employees.length} total`}
            subBadge="↑ All"
            subBadgeStyle={{ background: 'rgba(124,58,237,0.15)', color: '#A78BFA' }}
          />
          {canViewSalaries && (
            <KpiCard
              icon={<span style={{ fontSize: 16 }}>₨</span>}
              label="Monthly Payroll Base"
              value={`NRs ${totalPayroll.toLocaleString()}`}
              accentColor="#F5A623"
              sub="Estimated base cost"
              subBadge="Est."
              subBadgeStyle={{ background: 'rgba(245,166,35,0.15)', color: '#FCD34D' }}
            />
          )}
          {canViewSalaries && (
            <KpiCard
              icon={<TrendingUp size={18} color="#34D399" />}
              label="Total Tax Deducted"
              value={`NRs ${totalTax.toLocaleString()}`}
              accentColor="#10B981"
              sub="Actual TDS collected"
              subBadge="TDS"
              subBadgeStyle={{ background: 'rgba(16,185,129,0.15)', color: '#34D399' }}
            />
          )}
          <KpiCard
            icon={<AlertCircle size={18} color={pendingLeaves > 0 ? '#F87171' : '#34D399'} />}
            label="Pending Approvals"
            value={pendingLeaves}
            accentColor={pendingLeaves > 0 ? '#EF4444' : '#10B981'}
            sub={pendingLeaves > 0 ? 'Requires action now' : 'All clear — no backlog'}
            urgent={pendingLeaves > 0}
            subBadge={pendingLeaves > 0 ? 'Urgent' : 'Clear'}
            subBadgeStyle={pendingLeaves > 0
              ? { background: 'rgba(239,68,68,0.15)', color: '#F87171' }
              : { background: 'rgba(16,185,129,0.15)', color: '#34D399' }}
          />
        </div>

        {}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>

          {}
          <div className='card'>
            <div className='card-header'>
              <div className='card-title'>Quick Operations</div>
            </div>
            <div className="quick-ops-grid">
              <QuickOpTile
                icon="👥"
                label="Manage Employees"
                sub="Add, edit, terminate"
                accentColor="rgba(124,58,237,0.6)"
                onClick={() => navigate('/employees')}
              />
              {canViewSalaries ? (
                <QuickOpTile
                  icon="💰"
                  label="Run Payroll"
                  sub="Process monthly pay"
                  accentColor="rgba(245,166,35,0.6)"
                  onClick={() => navigate('/salaries')}
                />
              ) : (
                <QuickOpTile
                  icon="📝"
                  label="Leave Approvals"
                  sub="Review request backlog"
                  accentColor="rgba(245,166,35,0.6)"
                  onClick={() => navigate('/leave-approvals')}
                />
              )}
              <QuickOpTile
                icon="📅"
                label="Assign Shifts"
                sub="Set work schedules"
                accentColor="rgba(59,130,246,0.6)"
                onClick={() => navigate('/shifts')}
              />
              <QuickOpTile
                icon="🗂️"
                label="Employee Groups"
                sub="Organise your teams"
                accentColor="rgba(16,185,129,0.6)"
                onClick={() => navigate('/employees', { state: { tab: 'groups' } })}
              />
            </div>
          </div>

          {}
          <div className='card'>
            <div className='card-header'>
              <div className='card-title'>Alerts</div>
            </div>
            <div style={{ marginTop: '10px' }}>
              {pendingLeaves > 0 && (
                <AlertPill 
                  variant="red" 
                  icon="🔴" 
                  title={`${pendingLeaves} leave request(s) pending`} 
                  sub="Requires admin approval" 
                  onClick={() => navigate('/leave-approvals')}
                />
              )}
              {upcomingBirthdays.map((emp) => {
                const dob = new Date(emp.date_of_birth)
                const monthName = dob.toLocaleString('en-US', { month: 'short' })
                const bdayDate = dob.getDate()
                return (
                  <AlertPill
                    key={emp.id}
                    variant="violet"
                    icon="🎂"
                    title={`${emp.first_name} ${emp.last_name}'s birthday!`}
                    sub={`Coming up on ${monthName} ${bdayDate}`}
                    onClick={() => navigate(`/employees/${emp.id}`)}
                  />
                )
              })}
              {pendingLeaves === 0 && upcomingBirthdays.length === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px 10px', opacity: 0.7 }}>
                  <span style={{ fontSize: '24px' }}>✨</span>
                  <span style={{ fontSize: '11px', color: 'var(--text3)', marginTop: '4px' }}>No active alerts today</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {}
        <div className='card'>
          <div className='card-header'>
            <div className='card-title'>Employees Overview</div>
            <div className='gap-6 flex-align-center'>
              <button className='btn btn-gold btn-sm' onClick={() => navigate('/employees')}>+ Add Employee</button>
            </div>
          </div>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort('name')} className='cursor-pointer user-select-none'>
                    Name {sortField === 'name' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th onClick={() => handleSort('branch')} className='cursor-pointer user-select-none'>
                    Branch {sortField === 'branch' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th onClick={() => handleSort('department')} className='cursor-pointer user-select-none'>
                    Department {sortField === 'department' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th onClick={() => handleSort('position')} className='cursor-pointer user-select-none'>
                    Position {sortField === 'position' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th onClick={() => handleSort('basic_salary')} className='cursor-pointer user-select-none'>
                    Basic Salary {sortField === 'basic_salary' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th onClick={() => handleSort('join_date')} className='cursor-pointer user-select-none'>
                    Join Date {sortField === 'join_date' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th onClick={() => handleSort('status')} className='cursor-pointer user-select-none'>
                    Status {sortField === 'status' ? (sortDirection === 'desc' ? '▼' : '▲') : ''}
                  </th>
                </tr>
              </thead>
              <tbody>
                {getSortedEmployees().slice(0, 10).map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <div className="flex-align-center-gap-8">
                        <div className={`attn-avatar ${emp.profile_picture ? 'user-avatar' : 'bg-avatar-gray'}`}>
                          {emp.profile_picture ? (
                            <img src={emp.profile_picture} alt="Profile" className="user-avatar-img" />
                          ) : (
                            (emp.first_name || emp.name || '?').charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <Link to={`/employees/${emp.id}`} className="text-semibold text-xs text-main employee-name-link" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                            {emp.first_name || emp.name || 'Unknown'} {emp.last_name || ''}
                          </Link>
                          <div className="text-xxs text-muted">{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{emp.branch || <span className="text-muted">—</span>}</td>
                    <td>{emp.department}</td>
                    <td>{emp.position}</td>
                    <td>NRs {Number(emp.basic_salary).toLocaleString()}</td>
                    <td>{formatDate(emp.join_date, user?.date_format)}</td>
                    <td>
                      <span className={`badge ${emp.is_active ? 'badge-green' : 'badge-red'}`}>
                        {emp.is_active ? 'Active' : 'Terminated'}
                      </span>
                    </td>
                  </tr>
                ))}
                {employees.length === 0 && !loading && (
                  <tr>
                    <td colSpan="7" className='p-12 text-muted'>No employees found</td>
                  </tr>
                )}
                {loading && (
                  <tr>
                    <td colSpan="7" className='p-12 text-muted'>Loading employees...</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className='flex-between-center mt-12 pt-10 border-top-1'>
            <span className='text-sm text-muted'>Showing {Math.min(employees.length, 10)} of {employees.length} employees</span>
            <button className='btn btn-outline btn-sm' onClick={() => navigate('/employees')}>View All →</button>
          </div>
        </div>

      </div>

      {showAddGroupModal && (
        <div className="contract-modal-overlay" onClick={() => setShowAddGroupModal(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Create Employee Group</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setShowAddGroupModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateGroupSubmit}>
              <div className="contract-modal-body">
                <div className='input-group'>
                  <label className='input-label'>Group Name</label>
                  <input
                    type="text"
                    value={groupForm.name}
                    onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                    className='input w-full'
                    placeholder='e.g. Kathmandu Sales, Tech Ops'
                    required
                  />
                </div>
                <div className='input-group mt-16'>
                  <label className='input-label'>Description</label>
                  <textarea
                    value={groupForm.description || ''}
                    onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                    className='input w-full'
                    style={{ height: '80px', resize: 'none' }}
                    placeholder='Brief description of this group...'
                  />
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddGroupModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>Create Group</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}

export default AdminDashboard
