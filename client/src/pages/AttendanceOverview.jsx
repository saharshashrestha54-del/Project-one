import { useEffect, useState, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { Grid, List, RefreshCw, ChevronLeft, ChevronRight, LogIn, LogOut, Users, Download, TrendingUp, UserCheck, UserX, Calendar } from 'lucide-react'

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
import toast from 'react-hot-toast'
import API from '../api/config'
import { 
  getAdminAttendanceOverview, 
  saveManualAttendanceAction,
  getAdminMatrixAction,
  getTodayAttendanceStatus,
  clockInEmployee,
  clockOutEmployee
} from '../api/attendanceActions'
import { getPublicHolidays } from '../api/leaveActions'
import { 
  formatDate, 
  getNepaliMonthLength, 
  getNepaliMonthName, 
  getPublicHolidayName 
} from '../utils/dateHelper'
import NepaliDate from 'nepali-date-converter'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'

const GREGORIAN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const formatLocalDate = (date) => {
  if (!date) return null
  const d = new Date(date)
  if (isNaN(d.getTime())) return null
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const parseLocalDate = (dateStr) => {
  if (!dateStr) return null
  const parts = dateStr.split('-')
  if (parts.length !== 3) return null
  const yyyy = parseInt(parts[0], 10)
  const mm = parseInt(parts[1], 10) - 1
  const dd = parseInt(parts[2], 10)
  return new Date(yyyy, mm, dd)
}

const StatusBadge = ({ status }) => {
  if (status === 'clocked_in') {
    return <span className="badge badge-green">● Clocked In</span>
  }
  if (status === 'clocked_out') {
    return <span className="badge badge-blue">✓ Clocked Out</span>
  }
  if (status === 'off_day') {
    return <span className="badge badge-gray">Weekend / Off Day</span>
  }
  if (status === 'on_leave') {
    return <span className="badge badge-amber">🏖 On Leave</span>
  }
  return <span className="badge badge-red">✗ Absent</span>
}

const formatTime = (isoStr) => {
  if (!isoStr) return '—'
  return new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function AttendanceOverview() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { 
    adminOverview, 
    adminLoading, 
    adminMatrix, 
    matrixLoading,
    attendance: myAttendance,
    clockinStartTime
  } = useSelector((state) => state.attendance)
  const { publicHolidays } = useSelector((state) => state.leaves)

  const isManagerStaff = user?.role === 'HR' || user?.role === 'DEPARTMENT_HEAD'
  const [selfClockLoading, setSelfClockLoading] = useState(false)
  const [manualAdjustEmployee, setManualAdjustEmployee] = useState(null)
  const [selectedDate, setSelectedDate] = useState(formatLocalDate(new Date()))

const [viewMode, setViewMode] = useState('list')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [lastRefresh, setLastRefresh] = useState(new Date())

const [matrixYear, setMatrixYear] = useState(null)
  const [matrixMonth, setMatrixMonth] = useState(null)
  const [selectedEmpId, setSelectedEmpId] = useState(null)

const [sortKey, setSortKey] = useState(null)
  const [sortState, setSortState] = useState(0)

const [summaryYear, setSummaryYear] = useState(null)
  const [summaryMonth, setSummaryMonth] = useState(null)
  const [summarySearch, setSummarySearch] = useState('')
  const [summaryData, setSummaryData] = useState([])
  const [summaryDates, setSummaryDates] = useState([])
  const [summaryMode, setSummaryMode] = useState('month') 
  const [summaryStartDate, setSummaryStartDate] = useState('')
  const [summaryEndDate, setSummaryEndDate] = useState('')
  const [summaryLoading, setSummaryLoading] = useState(false)

  const handleSort = (key) => {
    if (sortKey !== key) {
      setSortKey(key)
      setSortState(1)
    } else {
      const maxStates = key === 'status' ? 4 : 3
      const nextState = (sortState + 1) % maxStates
      setSortState(nextState)
      if (nextState === 0) {
        setSortKey(null)
      }
    }
  }

  const getSortIndicator = (key) => {
    if (sortKey !== key || sortState === 0) return ' ⇅'
    if (key === 'status') {
      if (sortState === 1) return ' (Working ▲)'
      if (sortState === 2) return ' (Done ▲)'
      if (sortState === 3) return ' (Absent ▲)'
    }
    return sortState === 1 ? ' ▲' : ' ▼'
  }

useEffect(() => {
    if (user?.date_format === 'BS') {
      const nepDate = new NepaliDate()
      setMatrixYear(nepDate.getYear())
      setMatrixMonth(nepDate.getMonth())
      setSummaryYear(nepDate.getYear())
      setSummaryMonth(nepDate.getMonth())
      
      const first = new NepaliDate(nepDate.getYear(), nepDate.getMonth(), 1).toJsDate()
      const monthLen = getNepaliMonthLength(nepDate.getYear(), nepDate.getMonth())
      const last = new NepaliDate(nepDate.getYear(), nepDate.getMonth(), monthLen).toJsDate()
      setSummaryStartDate(formatLocalDate(first))
      setSummaryEndDate(formatLocalDate(last))
    } else {
      const adDate = new Date()
      setMatrixYear(adDate.getFullYear())
      setMatrixMonth(adDate.getMonth())
      setSummaryYear(adDate.getFullYear())
      setSummaryMonth(adDate.getMonth())
      
      const first = new Date(adDate.getFullYear(), adDate.getMonth(), 1)
      const last = new Date(adDate.getFullYear(), adDate.getMonth() + 1, 0)
      setSummaryStartDate(formatLocalDate(first))
      setSummaryEndDate(formatLocalDate(last))
    }
  }, [user?.date_format])

const getMatrixRangeDates = useCallback(() => {
    if (matrixYear === null || matrixMonth === null) return { start: null, end: null }
    let firstDay, lastDay
    if (user?.date_format === 'BS') {
      firstDay = new NepaliDate(matrixYear, matrixMonth, 1).toJsDate()
      const monthLen = getNepaliMonthLength(matrixYear, matrixMonth)
      lastDay = new NepaliDate(matrixYear, matrixMonth, monthLen).toJsDate()
    } else {
      firstDay = new Date(matrixYear, matrixMonth, 1)
      lastDay = new Date(matrixYear, matrixMonth + 1, 0)
    }
    lastDay.setHours(23, 59, 59, 999)
    return {
      start: formatLocalDate(firstDay),
      end: formatLocalDate(lastDay)
    }
  }, [matrixYear, matrixMonth, user?.date_format])

  const fetchData = useCallback(() => {
    dispatch(getAdminAttendanceOverview(selectedDate))
    if (viewMode === 'matrix') {
      const { start, end } = getMatrixRangeDates()
      if (start && end) {
        dispatch(getAdminMatrixAction(start, end))
      }
    }
    setLastRefresh(new Date())
  }, [dispatch, viewMode, getMatrixRangeDates, selectedDate])

  useEffect(() => {
    fetchData()
    
    const interval = setInterval(fetchData, 60000)
    return () => clearInterval(interval)
  }, [fetchData])

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true)
    try {
      let start, end
      if (summaryMode === 'custom') {
        if (!summaryStartDate || !summaryEndDate) {
          setSummaryLoading(false)
          return
        }
        start = summaryStartDate
        end = summaryEndDate
      } else {
        if (summaryYear === null || summaryMonth === null) {
          setSummaryLoading(false)
          return
        }
        if (user?.date_format === 'BS') {
          const firstDay = new NepaliDate(summaryYear, summaryMonth, 1).toJsDate()
          const monthLen = getNepaliMonthLength(summaryYear, summaryMonth)
          const lastDay = new NepaliDate(summaryYear, summaryMonth, monthLen).toJsDate()
          start = formatLocalDate(firstDay)
          end = formatLocalDate(lastDay)
        } else {
          const firstDay = new Date(summaryYear, summaryMonth, 1)
          const lastDay = new Date(summaryYear, summaryMonth + 1, 0)
          start = formatLocalDate(firstDay)
          end = formatLocalDate(lastDay)
        }
      }
      
      const res = await API.get('/attendance/admin/summary', {
        params: { start_date: start, end_date: end }
      })
      setSummaryData(res.data.report || [])
      setSummaryDates(res.data.dates || [])
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to load summary')
    } finally {
      setSummaryLoading(false)
    }
  }, [summaryMode, summaryStartDate, summaryEndDate, summaryYear, summaryMonth, user])

  useEffect(() => {
    if (viewMode === 'summary') {
      fetchSummary()
    }
  }, [viewMode, fetchSummary])

  const handlePrevSummaryMonth = () => {
    if (summaryMonth === 0) {
      setSummaryMonth(11)
      setSummaryYear(summaryYear - 1)
    } else {
      setSummaryMonth(summaryMonth - 1)
    }
  }

  const handleNextSummaryMonth = () => {
    if (summaryMonth === 11) {
      setSummaryMonth(0)
      setSummaryYear(summaryYear + 1)
    } else {
      setSummaryMonth(summaryMonth + 1)
    }
  }

  const handleExportCSV = () => {
    if (summaryData.length === 0) return
    const monthName = user?.date_format === 'BS'
      ? `${getNepaliMonthName(summaryMonth)}_${summaryYear}_BS`
      : `${GREGORIAN_MONTHS[summaryMonth]}_${summaryYear}`
    
    const getDayLabel = (dateStr) => {
      if (user?.date_format === 'BS') {
        
        return new NepaliDate(new Date(dateStr)).getDate();
      }
      return new Date(dateStr).getDate();
    }
    
    const dayHeaders = summaryDates.map(getDayLabel)
    const headers = ['Employee Name', 'Email', 'Branch', 'Department', 'Position', ...dayHeaders, 'Present Days', 'Absent Days', 'Taken Leaves', 'Unpaid Leaves']
    
    const rows = summaryData.map(row => {
      const dayValues = summaryDates.map(dateStr => {
        const status = row.days?.[dateStr];
        return status || '—';
      });
      
      return [
        row.name,
        row.email,
        row.branch,
        row.department,
        row.position,
        ...dayValues,
        row.presentDays,
        row.absentDays,
        row.leaveDays,
        row.unpaidLeaveDays
      ];
    })
    
    const csvContent = [headers, ...rows]
      .map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `Attendance_Summary_${monthName}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

useEffect(() => {
    if (isManagerStaff) {
      dispatch(getTodayAttendanceStatus())
    }
  }, [dispatch, isManagerStaff])

useEffect(() => {
    if (viewMode === 'matrix') {
      const { start, end } = getMatrixRangeDates()
      if (start && end) {
        dispatch(getAdminMatrixAction(start, end))
        let firstDay
        if (user?.date_format === 'BS') {
          firstDay = new NepaliDate(matrixYear, matrixMonth, 1).toJsDate()
        } else {
          firstDay = new Date(matrixYear, matrixMonth, 1)
        }
        dispatch(getPublicHolidays(firstDay.getFullYear()))
      }
    }
  }, [viewMode, matrixYear, matrixMonth, getMatrixRangeDates, dispatch, user?.date_format])

  const handlePrevMatrixMonth = () => {
    if (matrixMonth === 0) {
      setMatrixMonth(11)
      setMatrixYear(matrixYear - 1)
    } else {
      setMatrixMonth(matrixMonth - 1)
    }
  }

  const handleNextMatrixMonth = () => {
    if (matrixMonth === 11) {
      setMatrixMonth(0)
      setMatrixYear(matrixYear + 1)
    } else {
      setMatrixMonth(matrixMonth + 1)
    }
  }

const summary = adminOverview?.summary || { total: 0, present: 0, onLeave: 0, absent: 0, offDay: 0, clockedOut: 0, stillWorking: 0 }
  const allRecords = [
    ...(adminOverview?.present || []),
    ...(adminOverview?.onLeave || []),
    ...(adminOverview?.absent || [])
  ]
  const workDaysOverview = adminOverview?.workDays || [0, 1, 2, 3, 4, 5]
  const isTodayWorkDay = workDaysOverview.includes(selectedDate ? new Date(selectedDate).getDay() : new Date().getDay())

  const filtered = allRecords.filter((r) => {
    const matchSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.branch && r.branch.toLowerCase().includes(search.toLowerCase())) ||
      r.department.toLowerCase().includes(search.toLowerCase()) ||
      r.position.toLowerCase().includes(search.toLowerCase())
    if (!matchSearch) return false
    if (filter === 'clocked_in') return r.status === 'clocked_in'
    if (filter === 'clocked_out') return r.status === 'clocked_out'
    if (filter === 'on_leave') return r.status === 'on_leave'
    if (filter === 'absent') return r.status === 'absent' || r.status === 'off_day'
    return true
  })

  const sortedFiltered = [...filtered].sort((a, b) => {
    if (!sortKey || sortState === 0) return 0

if (['employee', 'branch', 'department', 'position'].includes(sortKey)) {
      let valA = ''
      let valB = ''
      if (sortKey === 'employee') {
        valA = a.name || ''
        valB = b.name || ''
      } else if (sortKey === 'branch') {
        valA = a.branch || ''
        valB = b.branch || ''
      } else if (sortKey === 'department') {
        valA = a.department || ''
        valB = b.department || ''
      } else if (sortKey === 'position') {
        valA = a.position || ''
        valB = b.position || ''
      }

      const comparison = valA.localeCompare(valB)
      return sortState === 1 ? comparison : -comparison
    }

if (sortKey === 'status') {
      const getPriority = (status) => {
        if (sortState === 1) {
          if (status === 'clocked_in') return 0
          if (status === 'clocked_out') return 1
          return 2 
        }
        if (sortState === 2) {
          if (status === 'clocked_out') return 0
          if (status === 'clocked_in') return 1
          return 2
        }
        if (sortState === 3) {
          if (status === 'absent' || status === 'off_day') return 0
          if (status === 'clocked_in') return 1
          return 2
        }
        return 0
      }
      return getPriority(a.status) - getPriority(b.status)
    }

if (sortKey === 'clockIn' || sortKey === 'clockOut') {
      const timeA = a[sortKey] ? new Date(a[sortKey]).getTime() : (sortState === 1 ? Infinity : -Infinity)
      const timeB = b[sortKey] ? new Date(b[sortKey]).getTime() : (sortState === 1 ? Infinity : -Infinity)

      if (timeA === timeB) return 0
      return sortState === 1 ? timeA - timeB : timeB - timeA
    }

if (sortKey === 'hoursWorked') {
      const valA = a.hoursWorked !== null && a.hoursWorked !== undefined ? parseFloat(a.hoursWorked) : (sortState === 1 ? Infinity : -Infinity)
      const valB = b.hoursWorked !== null && b.hoursWorked !== undefined ? parseFloat(b.hoursWorked) : (sortState === 1 ? Infinity : -Infinity)

      if (valA === valB) return 0
      return sortState === 1 ? valA - valB : valB - valA
    }

    return 0
  })

  const attendancePct = summary.total > 0 ? Math.round((summary.present / summary.total) * 100) : 0

const matrixEmployees = useMemo(() => adminMatrix?.employees || [], [adminMatrix?.employees])
  const matrixAttendance = adminMatrix?.attendance || []
  const matrixLeaves = adminMatrix?.leaves || []

const filteredMatrixEmployees = matrixEmployees.filter(emp => 
    emp.name.toLowerCase().includes(search.toLowerCase()) ||
    emp.department.toLowerCase().includes(search.toLowerCase()) ||
    emp.branch.toLowerCase().includes(search.toLowerCase()) ||
    emp.position.toLowerCase().includes(search.toLowerCase())
  )

  const selectedEmployee = filteredMatrixEmployees.find(e => e.id === selectedEmpId) || filteredMatrixEmployees[0]
  const matrixWorkDays = selectedEmployee?.workDays || adminMatrix?.workDays || [0, 1, 2, 3, 4, 5]

useEffect(() => {
    if (matrixEmployees.length > 0 && !selectedEmpId) {
      setSelectedEmpId(matrixEmployees[0].id)
    }
  }, [matrixEmployees, selectedEmpId])

  const buildMatrixDays = () => {
    if (matrixYear === null || matrixMonth === null) return []
    let totalDays
    if (user?.date_format === 'BS') {
      totalDays = getNepaliMonthLength(matrixYear, matrixMonth)
    } else {
      totalDays = new Date(matrixYear, matrixMonth + 1, 0).getDate()
    }

    const days = []
    for (let day = 1; day <= totalDays; day++) {
      let cellDate
      if (user?.date_format === 'BS') {
        cellDate = new NepaliDate(matrixYear, matrixMonth, day).toJsDate()
      } else {
        cellDate = new Date(matrixYear, matrixMonth, day)
      }
      cellDate.setHours(0, 0, 0, 0)
      const weekdayIndex = cellDate.getDay()
      days.push({
        dayNumber: day,
        date: cellDate,
        weekdayIndex
      })
    }
    return days
  }

  const matrixDays = buildMatrixDays()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const getCellStatus = (emp, day) => {
    const isFuture = day.date > todayStart
    const joinDate = emp.joinDate ? new Date(emp.joinDate) : null
    if (joinDate) joinDate.setHours(0, 0, 0, 0)

    const isPreJoin = joinDate && day.date < joinDate
    const dateStr = formatLocalDate(day.date)

if (isPreJoin) {
      return { status: 'pre-join', tooltip: 'Before hire date' }
    }
    
    if (isFuture) {
      return { status: 'future', tooltip: 'Future date' }
    }

const record = matrixAttendance.find(r => r.employeeId === emp.id && r.date === dateStr)
    if (record) {
      if (record.clockIn) {
        if (record.clockOut) {
          return {
            status: 'present',
            tooltip: `Present • In: ${formatTime(record.clockIn)} • Out: ${formatTime(record.clockOut)} (${parseFloat(record.hoursWorked).toFixed(2)} hrs)`,
            record
          }
        } else {
          return {
            status: 'present',
            tooltip: `Present (Working) • Clocked in at ${formatTime(record.clockIn)}`,
            record
          }
        }
      }
    }

const approvedLeave = matrixLeaves.find(l => {
      if (l.employeeId !== emp.id) return false
      const s = new Date(l.startDate)
      s.setHours(0, 0, 0, 0)
      const e = new Date(l.endDate)
      e.setHours(23, 59, 59, 999)
      return day.date >= s && day.date <= e
    })
    if (approvedLeave) {
      return { status: 'leave', tooltip: `Approved Leave: ${approvedLeave.reason}` }
    }

let holidayName = getPublicHolidayName(day.date)
    if (!holidayName && publicHolidays && publicHolidays.length > 0) {
      const dbHoliday = publicHolidays.find(h => {
        const hDate = new Date(h.date)
        hDate.setHours(0, 0, 0, 0)
        return hDate.getTime() === day.date.getTime()
      })
      if (dbHoliday) {
        holidayName = dbHoliday.name
      }
    }
    if (holidayName) {
      return { status: 'holiday', tooltip: `Public Holiday: ${holidayName}` }
    }

const isWeekend = !matrixWorkDays.includes(day.weekdayIndex)
    if (isWeekend) {
      return { status: 'weekend', tooltip: 'Weekend / Off day' }
    }

    return { status: 'absent', tooltip: 'Absent (No clock-in record)' }
  }

  const handleCellClick = (emp, day, cellInfo) => {
    const isFuture = day.date > todayStart
    const joinDate = emp.joinDate ? new Date(emp.joinDate) : null
    if (joinDate) joinDate.setHours(0, 0, 0, 0)
    const isPreJoin = joinDate && day.date < joinDate

    if (isFuture || isPreJoin) return 

    const dateStr = formatLocalDate(day.date)

const adjustEmployee = {
      employeeId: emp.id,
      name: emp.name,
      email: emp.email,
      status: cellInfo.status === 'present' 
        ? (cellInfo.record?.clockOut ? 'clocked_out' : 'clocked_in') 
        : 'absent',
      clockIn: cellInfo.record?.clockIn || null,
      clockOut: cellInfo.record?.clockOut || null,
      adjustDate: dateStr
    }
    setManualAdjustEmployee(adjustEmployee)
  }

  return (
    <DashboardLayout isNonScrollable={true}>
      <div className="topbar">
        <div className="topbar-title">Attendance Management</div>
        <div className="flex-align-center-gap-8">
          {}
          <div className="btn-group" style={{ display: 'flex', background: 'var(--bg3)', borderRadius: 'var(--radius-sm)', padding: '2px' }}>
            <button
              className={`btn btn-xs ${viewMode === 'list' ? 'btn-gold' : 'btn-outline'}`}
              style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}
              onClick={() => setViewMode('list')}
            >
              <List size={12} /> List
            </button>
            <button
              className={`btn btn-xs ${viewMode === 'matrix' ? 'btn-gold' : 'btn-outline'}`}
              style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}
              onClick={() => setViewMode('matrix')}
            >
              <Grid size={12} /> Matrix
            </button>
            <button
              className={`btn btn-xs ${viewMode === 'summary' ? 'btn-gold' : 'btn-outline'}`}
              style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}
              onClick={() => setViewMode('summary')}
            >
              <Users size={12} /> Monthly Summary
            </button>
          </div>

          <span className="logo-sub text-xxs hide-mobile" style={{ fontSize: '10px' }}>
            Refreshed: {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button
            className="btn btn-outline btn-sm"
            onClick={viewMode === 'summary' ? fetchSummary : fetchData}
            disabled={adminLoading || (viewMode === 'matrix' && matrixLoading) || (viewMode === 'summary' && summaryLoading)}
            id="refresh-attendance-btn"
          >
            <RefreshCw size={12} className={(adminLoading || (viewMode === 'matrix' && matrixLoading) || (viewMode === 'summary' && summaryLoading)) ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      <div className="page-content page-content-viewport-locked">

        {}
        <div className='stats-grid mb-20'>
          <KpiCard
            icon={<UserCheck size={18} color="#34D399" />}
            label="Present Today"
            value={summary.present || 0}
            accentColor="#10B981"
            sub={`${attendancePct}% attendance rate`}
          />
          <KpiCard
            icon={<Users size={18} color="#60A5FA" />}
            label="Still Working"
            value={summary.stillWorking || 0}
            accentColor="#3B82F6"
            sub="Currently clocked in"
          />
          <KpiCard
            icon={<TrendingUp size={18} color="#FCD34D" />}
            label="On Leave"
            value={summary.onLeave || 0}
            accentColor="#F5A623"
            sub="Approved leave today"
          />
          <KpiCard
            icon={<UserX size={18} color="#F87171" />}
            label={isTodayWorkDay ? 'Absent' : 'Off Day'}
            value={isTodayWorkDay ? (summary.absent || 0) : (summary.offDay || 0)}
            accentColor={isTodayWorkDay ? '#EF4444' : '#7C3AED'}
            sub={isTodayWorkDay ? 'No attendance recorded' : 'Non-working day'}
          />
        </div>

        {}
        {isManagerStaff && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            background: 'linear-gradient(135deg, rgba(212,175,55,0.08) 0%, rgba(212,175,55,0.03) 100%)',
            border: '1px solid rgba(212,175,55,0.25)',
            borderRadius: 'var(--radius)',
            padding: '0.9rem 1.2rem',
            marginBottom: '1rem',
            flexWrap: 'wrap'
          }}>
            {}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: '1', minWidth: '180px' }}>
              <div style={{
                width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0,
                background: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? '#2ecc71'
                  : myAttendance?.clock_out
                  ? '#3498db'
                  : 'rgba(255,255,255,0.2)',
                boxShadow: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? '0 0 6px rgba(46,204,113,0.6)'
                  : 'none'
              }} />
              <div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text)', letterSpacing: '0.05em' }}>
                  MY ATTENDANCE TODAY
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text3)', marginTop: '1px' }}>
                  {myAttendance?.clock_in && !myAttendance?.clock_out
                    ? `Clocked in at ${new Date(myAttendance.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : myAttendance?.clock_out
                    ? `Done • ${parseFloat(myAttendance.hours_worked || 0).toFixed(1)} hrs worked`
                    : clockinStartTime
                    ? `Shift starts ${clockinStartTime}`
                    : 'Not clocked in yet'}
                </div>
              </div>
            </div>

            {}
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

            {}
            <button
              className="btn btn-sm"
              disabled={selfClockLoading || !!myAttendance?.clock_out}
              style={{
                background: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? 'rgba(231,76,60,0.15)'
                  : myAttendance?.clock_out
                  ? 'rgba(255,255,255,0.05)'
                  : 'rgba(212,175,55,0.15)',
                border: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? '1px solid rgba(231,76,60,0.4)'
                  : myAttendance?.clock_out
                  ? '1px solid rgba(255,255,255,0.1)'
                  : '1px solid rgba(212,175,55,0.4)',
                color: myAttendance?.clock_in && !myAttendance?.clock_out
                  ? '#e74c3c'
                  : myAttendance?.clock_out
                  ? 'var(--text3)'
                  : '#D4AF37',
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
        {viewMode === 'list' && (
          
          <div className="card attendance-log-card">
            <div className="card-header flex-wrap-gap-10">
              <div className="card-title">Employee Attendance Log</div>
              <div className="flex-wrap-align-center-gap-8">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label className="text-xxs font-bold text-muted uppercase" style={{ fontSize: '10px' }}>Date:</label>
                  <div className="date-picker-wrapper" style={{ width: '130px' }}>
                    {user?.date_format === 'BS' ? (
                      <NepaliDatePicker
                        selected={parseLocalDate(selectedDate)}
                        onChange={(date) => setSelectedDate(formatLocalDate(date))}
                        placeholderText="Select date"
                        className="text-xs"
                      />
                    ) : (
                      <DatePicker
                        selected={parseLocalDate(selectedDate)}
                        onChange={(date) => setSelectedDate(formatLocalDate(date))}
                        className="input text-xs"
                        placeholderText="Select date"
                      />
                    )}
                    {user?.date_format !== 'BS' && <Calendar className="date-icon" size={14} />}
                  </div>
                </div>
                <input
                  className="input w-200 p-6-12 text-xs"
                  placeholder="Search name, dept…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  id="attendance-search"
                />
                <div className="attn-filter-group">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'clocked_in', label: 'Working' },
                    { key: 'clocked_out', label: 'Done' },
                    { key: 'on_leave', label: 'On Leave' },
                    { key: 'absent', label: isTodayWorkDay ? 'Absent' : 'Off Day' },
                  ].map(opt => (
                    <button
                      key={opt.key}
                      className={`btn btn-sm ${filter === opt.key ? 'btn-gold' : 'btn-outline'}`}
                      onClick={() => setFilter(opt.key)}
                      id={`filter-${opt.key}-btn`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th onClick={() => handleSort('employee')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Employee{getSortIndicator('employee')}
                    </th>
                    <th onClick={() => handleSort('branch')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Branch{getSortIndicator('branch')}
                    </th>
                    <th onClick={() => handleSort('department')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Department{getSortIndicator('department')}
                    </th>
                    <th onClick={() => handleSort('position')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Position{getSortIndicator('position')}
                    </th>
                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Status{getSortIndicator('status')}
                    </th>
                    <th onClick={() => handleSort('clockIn')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Clock In{getSortIndicator('clockIn')}
                    </th>
                    <th onClick={() => handleSort('clockOut')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Clock Out{getSortIndicator('clockOut')}
                    </th>
                    <th onClick={() => handleSort('hoursWorked')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      Hours Worked{getSortIndicator('hoursWorked')}
                    </th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminLoading && !adminOverview && (
                    <tr>
                      <td colSpan="9" className="text-align-center p-24 text-muted">
                        <div className="attn-loading-pulse">Loading attendance data…</div>
                      </td>
                    </tr>
                  )}
                  {!adminLoading && filtered.length === 0 && (
                    <tr>
                      <td colSpan="9" className="text-align-center p-24 text-muted">
                        No records match your filter.
                      </td>
                    </tr>
                  )}
                  {sortedFiltered.map((rec) => (
                    <tr key={rec.employeeId} className={rec.status === 'absent' ? 'attn-row-absent' : rec.status === 'clocked_in' ? 'attn-row-active' : rec.status === 'off_day' ? 'attn-row-off' : ''}>
                      <td>
                        <div className="flex-align-center-gap-8">
                           <div className={`attn-avatar ${
                            rec.profilePicture
                              ? 'user-avatar'
                              : rec.status === 'clocked_in'
                              ? 'bg-avatar-green'
                              : rec.status === 'clocked_out'
                              ? 'bg-avatar-blue'
                              : 'bg-avatar-gray'
                          }`}>
                            {rec.profilePicture ? (
                              <img src={rec.profilePicture} alt="Profile" className="user-avatar-img" />
                            ) : (
                              rec.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div className="text-semibold text-xs text-main">{rec.name}</div>
                            <div className="text-xxs text-muted">{rec.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{rec.branch || '—'}</td>
                      <td>{rec.department || '—'}</td>
                      <td>{rec.position || '—'}</td>
                      <td><StatusBadge status={rec.status} /></td>
                      <td>
                        <span className={`${rec.clockIn ? 'text-green font-semibold' : 'text-muted'}`}>
                          {formatTime(rec.clockIn)}
                        </span>
                      </td>
                      <td>
                        <span className={`${rec.clockOut ? 'text-blue font-semibold' : 'text-muted'}`}>
                          {formatTime(rec.clockOut)}
                        </span>
                      </td>
                      <td>
                        {rec.hoursWorked != null ? (
                          <span className="attn-hours-pill">
                            {rec.hoursWorked} hrs
                          </span>
                        ) : rec.status === 'clocked_in' ? (
                          <span className="text-gold font-size-11">In progress…</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-outline btn-xs"
                          onClick={() => setManualAdjustEmployee(rec)}
                        >
                          Set Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex-between-center mt-12 pt-10 border-top-1">
              <span className="text-sm text-muted text-xxs">
                Showing {filtered.length} of {allRecords.length} employees
              </span>
              {filter !== 'all' && (
                <button className="btn btn-outline btn-sm" onClick={() => { setFilter('all'); setSearch('') }}>
                  Clear filter
                </button>
              )}
            </div>
          </div>
        )}

        {viewMode === 'matrix' && (
          
          <div className="attn-matrix-layout">
            
            {}
            <div className="attn-emp-sidebar">
              <div className="attn-sidebar-header">Employees ({filteredMatrixEmployees.length})</div>
              <input
                className="input p-6-12 text-xs mb-8"
                placeholder="Search employees…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <div className="attn-emp-list">
                {matrixLoading && filteredMatrixEmployees.length === 0 ? (
                  <div className="text-align-center p-12 text-muted text-xs">Loading…</div>
                ) : filteredMatrixEmployees.length === 0 ? (
                  <div className="text-align-center p-12 text-muted text-xs">No employees found</div>
                ) : (
                  filteredMatrixEmployees.map(emp => {
                    const empRecords = matrixAttendance.filter(r => r.employeeId === emp.id)
                    const presentDays = empRecords.length
                    const isActive = selectedEmployee?.id === emp.id
                    
                    return (
                      <div 
                        key={emp.id} 
                        className={`attn-emp-item ${isActive ? 'active' : ''}`}
                        onClick={() => setSelectedEmpId(emp.id)}
                      >
                        <div className="attn-emp-item-avatar">
                          {emp.profilePicture ? (
                            <img src={emp.profilePicture} alt="" className="attn-emp-item-avatar-img" />
                          ) : (
                            emp.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="attn-emp-item-details">
                          <div className="attn-emp-item-name">{emp.name}</div>
                          <div className="attn-emp-item-dept">{emp.department}</div>
                        </div>
                        {presentDays > 0 && (
                          <div className="attn-emp-item-badge">
                            {presentDays}d
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {}
            <div className="attn-cal-panel">
              {matrixLoading && !selectedEmployee ? (
                <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text3)' }}>Loading calendar data…</div>
              ) : !selectedEmployee ? (
                <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text3)' }}>Select an employee to view calendar</div>
              ) : (
                <>
                  {}
                  <div className="attn-cal-panel-header">
                    <div className="attn-selected-emp-info">
                      <div className="attn-selected-emp-avatar">
                        {selectedEmployee.profilePicture ? (
                          <img src={selectedEmployee.profilePicture} alt="" className="attn-selected-emp-avatar-img" />
                        ) : (
                          selectedEmployee.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="attn-selected-emp-meta">
                        <h3>{selectedEmployee.name}</h3>
                        <p>{selectedEmployee.position} • {selectedEmployee.department}</p>
                      </div>
                    </div>

                    {}
                    {matrixYear !== null && matrixMonth !== null && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg3)', padding: '2px 6px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                          <button type="button" onClick={handlePrevMatrixMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', padding: '4px' }}>
                            <ChevronLeft size={14} />
                          </button>
                          <select
                            value={matrixMonth}
                            onChange={(e) => setMatrixMonth(Number(e.target.value))}
                            style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', outline: 'none', padding: '2px 4px' }}
                          >
                            {user?.date_format === 'BS'
                              ? Array.from({ length: 12 }, (_, i) => (
                                  <option key={i} value={i} style={{ background: 'var(--bg3)', color: 'var(--text)' }}>
                                    {getNepaliMonthName(i)}
                                  </option>
                                ))
                              : GREGORIAN_MONTHS.map((m, i) => (
                                  <option key={i} value={i} style={{ background: 'var(--bg3)', color: 'var(--text)' }}>
                                    {m}
                                  </option>
                                ))
                            }
                          </select>
                          <select
                            value={matrixYear}
                            onChange={(e) => setMatrixYear(Number(e.target.value))}
                            style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', outline: 'none', padding: '2px 4px' }}
                          >
                            {(() => {
                              const current = user?.date_format === 'BS' ? new NepaliDate().getYear() : new Date().getFullYear();
                              const years = [];
                              for (let y = current - 5; y <= current + 2; y++) {
                                years.push(y);
                              }
                              return years.map(y => (
                                <option key={y} value={y} style={{ background: 'var(--bg3)', color: 'var(--text)' }}>
                                  {y} {user?.date_format === 'BS' ? 'BS' : ''}
                                </option>
                              ));
                            })()}
                          </select>
                          <button type="button" onClick={handleNextMatrixMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', padding: '4px' }}>
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {}
                  {(() => {
                    const empRecords = matrixAttendance.filter(r => r.employeeId === selectedEmployee.id)
                    const presentDays = empRecords.length
                    const workedHours = empRecords.reduce((sum, r) => sum + (parseFloat(r.hoursWorked) || 0), 0)
                    
                    const empLeaves = matrixLeaves.filter(l => l.employeeId === selectedEmployee.id)
                    const totalLeaves = empLeaves.length

                    return (
                      <div className="attn-cal-quick-stats">
                        <div className="attn-cal-stat-item">
                          <span className="attn-cal-stat-val text-green">{presentDays} Days</span>
                          <span className="attn-cal-stat-lbl">Present</span>
                        </div>
                        <div className="attn-cal-stat-item">
                          <span className="attn-cal-stat-val text-blue">{workedHours.toFixed(1)} Hrs</span>
                          <span className="attn-cal-stat-lbl">Total Work Hours</span>
                        </div>
                        <div className="attn-cal-stat-item">
                          <span className="attn-cal-stat-val text-gold">{totalLeaves} Days</span>
                          <span className="attn-cal-stat-lbl">On Leave</span>
                        </div>
                        <div className="attn-cal-stat-item">
                          <span className="attn-cal-stat-val text-muted">
                            {matrixDays.filter(day => {
                              const cellInfo = getCellStatus(selectedEmployee, day)
                              return cellInfo.status === 'absent'
                            }).length} Days
                          </span>
                          <span className="attn-cal-stat-lbl">Absent</span>
                        </div>
                      </div>
                    )
                  })()}

                  {}
                  <div className="attn-cal-grid-container">
                    <div className="attn-cal-weekdays">
                      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                        <div key={d} className="attn-cal-weekday-hdr">{d}</div>
                      ))}
                    </div>

                    <div className="attn-cal-cells">
                      {(() => {
                        const firstDayOffset = matrixDays[0]?.weekdayIndex || 0
                        const cells = []

for (let i = 0; i < firstDayOffset; i++) {
                          cells.push(<div key={`empty-lead-${i}`} className="attn-cal-cell-card empty" />)
                        }

matrixDays.forEach(day => {
                          const cellInfo = getCellStatus(selectedEmployee, day)
                          const isToday = formatLocalDate(day.date) === formatLocalDate(new Date())
                          const isFuture = day.date > todayStart
                          const isPreJoin = (() => {
                            const jd = selectedEmployee.joinDate ? new Date(selectedEmployee.joinDate) : null
                            if (jd) jd.setHours(0,0,0,0)
                            return jd && day.date < jd
                          })()

                          cells.push(
                            <div
                              key={day.dayNumber}
                              className={`attn-cal-cell-card ${cellInfo.status} ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''} ${isPreJoin ? 'pre-join' : ''}`}
                              onClick={() => !isFuture && !isPreJoin && handleCellClick(selectedEmployee, day, cellInfo)}
                              title={cellInfo.tooltip}
                            >
                              <div className="flex-between-center">
                                <span className="attn-cal-cell-day-num">{day.dayNumber}</span>
                                {cellInfo.status !== 'weekend' && cellInfo.status !== 'future' && cellInfo.status !== 'pre-join' && (
                                  <span className="attn-cal-cell-indicator" />
                                )}
                              </div>
                              {cellInfo.status === 'present' && cellInfo.record?.hoursWorked && (
                                <span className="attn-cal-cell-hours">{parseFloat(cellInfo.record.hoursWorked).toFixed(1)}h</span>
                              )}
                              {cellInfo.status === 'leave' && (
                                <span className="text-xxs text-gold" style={{ fontSize: '8px', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxWidth: '100%' }}>Leave</span>
                              )}
                              {cellInfo.status === 'holiday' && (
                                <span className="text-xxs text-amber" style={{ fontSize: '8px', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxWidth: '100%' }}>Holiday</span>
                              )}
                            </div>
                          )
                        })

                        return cells
                      })()}
                    </div>
                  </div>

                  {}
                  <div className="attn-cal-legend-bar">
                    {[
                      { status: 'present', label: 'Present' },
                      { status: 'leave', label: 'On Leave' },
                      { status: 'holiday', label: 'Holiday' },
                      { status: 'weekend', label: 'Weekend' },
                      { status: 'absent', label: 'Absent' },
                      { status: 'future', label: 'Future / Pre-hire' },
                    ].map(({ status, label }) => (
                      <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text3)' }}>
                        <span className={`legend-color-dot ${status}`} />
                        {label}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {viewMode === 'summary' && (
          
          <div className="card attendance-log-card animate-fadeIn">
            <div className="card-header flex-wrap-gap-10">
              <div className="card-title">Employee Attendance Summary</div>
              <div className="flex-wrap-align-center-gap-8">
                {}
                <input
                  className="input w-200 p-6-12 text-xs"
                  placeholder="Search name, dept…"
                  value={summarySearch}
                  onChange={e => setSummarySearch(e.target.value)}
                  style={{ minWidth: '180px' }}
                />
                
                {}
                <div style={{ display: 'flex', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', padding: '2px', gap: '2px' }}>
                  <button
                    type="button"
                    onClick={() => setSummaryMode('month')}
                    style={{
                      background: summaryMode === 'month' ? 'var(--primary)' : 'none',
                      color: summaryMode === 'month' ? '#fff' : 'var(--text2)',
                      border: 'none',
                      borderRadius: 'var(--radius-xs)',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    By Month
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryMode('custom')}
                    style={{
                      background: summaryMode === 'custom' ? 'var(--primary)' : 'none',
                      color: summaryMode === 'custom' ? '#fff' : 'var(--text2)',
                      border: 'none',
                      borderRadius: 'var(--radius-xs)',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    Custom Range
                  </button>
                </div>
                
                {}
                {summaryMode === 'month' && summaryYear !== null && summaryMonth !== null && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--bg3)', padding: '2px 6px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    <button type="button" onClick={handlePrevSummaryMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', padding: '4px' }}>
                      <ChevronLeft size={14} />
                    </button>
                    <select
                      value={summaryMonth}
                      onChange={(e) => setSummaryMonth(Number(e.target.value))}
                      style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', outline: 'none', padding: '2px 4px' }}
                    >
                      {user?.date_format === 'BS'
                        ? Array.from({ length: 12 }, (_, i) => (
                            <option key={i} value={i} style={{ background: 'var(--bg3)', color: 'var(--text)' }}>
                              {getNepaliMonthName(i)}
                            </option>
                          ))
                        : GREGORIAN_MONTHS.map((m, i) => (
                            <option key={i} value={i} style={{ background: 'var(--bg3)', color: 'var(--text)' }}>
                              {m}
                            </option>
                          ))
                      }
                    </select>
                    <select
                      value={summaryYear}
                      onChange={(e) => setSummaryYear(Number(e.target.value))}
                      style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', outline: 'none', padding: '2px 4px' }}
                    >
                      {(() => {
                        const current = user?.date_format === 'BS' ? new NepaliDate().getYear() : new Date().getFullYear();
                        const years = [];
                        for (let y = current - 5; y <= current + 2; y++) {
                          years.push(y);
                        }
                        return years.map(y => (
                          <option key={y} value={y} style={{ background: 'var(--bg3)', color: 'var(--text)' }}>
                            {y} {user?.date_format === 'BS' ? 'BS' : ''}
                          </option>
                        ));
                      })()}
                    </select>
                    <button type="button" onClick={handleNextSummaryMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', padding: '4px' }}>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}

                {}
                {summaryMode === 'custom' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {user?.date_format === 'BS' ? (
                      <>
                        <div style={{ width: '130px' }}>
                          <NepaliDatePicker
                            selected={summaryStartDate ? new Date(summaryStartDate) : null}
                            onChange={(date) => setSummaryStartDate(formatLocalDate(date))}
                            placeholderText="Start Date"
                            className="text-xs"
                          />
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text3)' }}>to</span>
                        <div style={{ width: '130px' }}>
                          <NepaliDatePicker
                            selected={summaryEndDate ? new Date(summaryEndDate) : null}
                            onChange={(date) => setSummaryEndDate(formatLocalDate(date))}
                            placeholderText="End Date"
                            className="text-xs"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ width: '130px' }}>
                          <DatePicker
                            selected={summaryStartDate ? new Date(summaryStartDate) : null}
                            onChange={(date) => setSummaryStartDate(formatLocalDate(date))}
                            dateFormat="yyyy-MM-dd"
                            className="input p-4-8 text-xs"
                            placeholderText="Start Date"
                          />
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text3)' }}>to</span>
                        <div style={{ width: '130px' }}>
                          <DatePicker
                            selected={summaryEndDate ? new Date(summaryEndDate) : null}
                            onChange={(date) => setSummaryEndDate(formatLocalDate(date))}
                            dateFormat="yyyy-MM-dd"
                            className="input p-4-8 text-xs"
                            placeholderText="End Date"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
                
                {}
                <button
                  className="btn btn-outline btn-sm"
                  onClick={handleExportCSV}
                  disabled={summaryData.length === 0}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Download size={13} /> Export CSV
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    {summaryDates.map(dateStr => {
                      const getDayLabel = (dStr) => {
                        if (user?.date_format === 'BS') {
                          return new NepaliDate(new Date(dStr)).getDate();
                        }
                        return new Date(dStr).getDate();
                      }
                      return (
                        <th key={dateStr} style={{ textAlign: 'center', minWidth: '32px', fontSize: '10px', padding: '6px 4px' }}>
                          {getDayLabel(dateStr)}
                        </th>
                      )
                    })}
                    <th style={{ textAlign: 'center', minWidth: '60px' }}>Present</th>
                    <th style={{ textAlign: 'center', minWidth: '60px' }}>Absent</th>
                    <th style={{ textAlign: 'center', minWidth: '60px' }}>Leaves</th>
                    <th style={{ textAlign: 'center', minWidth: '60px' }}>Unpaid</th>
                  </tr>
                </thead>
                <tbody>
                  {summaryLoading ? (
                    <tr>
                      <td colSpan={5 + summaryDates.length} className="text-align-center p-24 text-muted">
                        <div className="attn-loading-pulse">Calculating summary report…</div>
                      </td>
                    </tr>
                  ) : summaryData.length === 0 ? (
                    <tr>
                      <td colSpan={5 + summaryDates.length} className="text-align-center p-24 text-muted">
                        No employees found for summary.
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      const filteredData = summaryData.filter(row => {
                        const s = summarySearch.toLowerCase();
                        return row.name.toLowerCase().includes(s) ||
                               row.department.toLowerCase().includes(s) ||
                               row.branch.toLowerCase().includes(s) ||
                               row.position.toLowerCase().includes(s);
                      });
                      
                      if (filteredData.length === 0) {
                        return (
                          <tr>
                            <td colSpan={5 + summaryDates.length} className="text-align-center p-24 text-muted">
                              No employees match your search.
                            </td>
                          </tr>
                        );
                      }
                      
                      return filteredData.map(row => (
                        <tr key={row.employeeId}>
                          <td>
                            <div className="text-semibold text-xs text-main">{row.name}</div>
                            <div className="text-xxs text-muted">{row.position}</div>
                          </td>
                          {summaryDates.map(dateStr => {
                            const status = row.days?.[dateStr] || 'W';
                            let colorClass = 'text-muted';
                            let displayText = '—';
                            
                            if (status === 'P') {
                              colorClass = 'text-green font-bold';
                              displayText = 'P';
                            } else if (status === 'S') {
                              colorClass = 'text-violet font-bold';
                              displayText = 'S';
                            } else if (status === 'A') {
                              colorClass = 'text-red font-bold';
                              displayText = 'A';
                            } else if (status === 'L') {
                              colorClass = 'text-gold font-bold';
                              displayText = 'L';
                            }
                            
                            return (
                              <td key={dateStr} style={{ textAlign: 'center', padding: '6px 4px', fontSize: '11px' }}>
                                <span className={colorClass}>{displayText}</span>
                              </td>
                            )
                          })}
                          <td style={{ textAlign: 'center', color: 'var(--green)', fontWeight: 'bold' }}>{row.presentDays}d</td>
                          <td style={{ textAlign: 'center', color: 'var(--red)', fontWeight: 'bold' }}>{row.absentDays}d</td>
                          <td style={{ textAlign: 'center', color: 'var(--gold)', fontWeight: 'bold' }}>{row.leaveDays}d</td>
                          <td style={{ textAlign: 'center', color: 'var(--text3)', fontWeight: 'bold' }}>{row.unpaidLeaveDays}d</td>
                        </tr>
                      ));
                    })()
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {manualAdjustEmployee && (
        <ManualAttendanceModal
          employee={manualAdjustEmployee}
          onClose={() => setManualAdjustEmployee(null)}
          refreshMatrixParams={
            viewMode === 'matrix' && matrixYear !== null && matrixMonth !== null
              ? getMatrixRangeDates()
              : null
          }
        />
      )}
    </DashboardLayout>
  )
}

const ManualAttendanceModal = ({ employee, onClose, refreshMatrixParams }) => {
  const dispatch = useDispatch()
  const [status, setStatus] = useState(employee.status === 'off_day' ? 'absent' : employee.status)
  
  const formatIsoToTimeInput = (isoStr, defaultTime) => {
    if (!isoStr) return defaultTime
    const date = new Date(isoStr)
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
  }

  const [clockInTime, setClockInTime] = useState(formatIsoToTimeInput(employee.clockIn, '09:00'))
  const [clockOutTime, setClockOutTime] = useState(formatIsoToTimeInput(employee.clockOut, '17:00'))
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    const payload = {
      employeeId: employee.employeeId,
      status,
      clockInTime: status !== 'absent' ? clockInTime : null,
      clockOutTime: status === 'clocked_out' ? clockOutTime : null,
      date: employee.adjustDate || null
    }

    const success = await dispatch(saveManualAttendanceAction(payload, refreshMatrixParams))
    setSubmitting(false)
    if (success) {
      onClose()
    }
  }

  return (
    <div className="history-modal-overlay" onClick={onClose}>
      <div className="history-modal manual-attn-modal" onClick={e => e.stopPropagation()}>
        <div className="history-modal-header">
          <div className="history-modal-title">Adjust Attendance</div>
          <button className="history-modal-close-btn" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="history-modal-body">
          <div className="history-employee-info mb-20">
            <div className={`history-employee-avatar ${employee.profilePicture ? 'user-avatar' : 'bg-avatar-gray'}`}>
              {employee.profilePicture ? (
                <img src={employee.profilePicture} alt="Profile" className="user-avatar-img" />
              ) : (
                employee.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="history-employee-meta">
              <div className="history-employee-name">{employee.name}</div>
              <div className="history-employee-sub" style={{ fontSize: '11px' }}>
                Current status: <StatusBadge status={employee.status} />
                {employee.adjustDate && (
                  <span className="text-gold" style={{ marginLeft: '8px', display: 'inline-block', fontWeight: 'bold' }}>
                    Adjusting Date: {employee.adjustDate}
                  </span>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="manual-attn-form">
            <div className="input-group mb-16">
              <label className="input-label">Attendance Status</label>
              <div className="manual-attn-status-options">
                {[
                  { key: 'absent', label: 'Absent' },
                  { key: 'clocked_in', label: 'Clocked In (Working)' },
                  { key: 'clocked_out', label: 'Clocked Out (Done)' }
                ].map(opt => (
                  <label key={opt.key} className={`manual-attn-radio-label ${status === opt.key ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="manual-status"
                      checked={status === opt.key}
                      onChange={() => setStatus(opt.key)}
                      className="manual-attn-radio-input"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {status !== 'absent' && (
              <div className="settings-grid-layout mb-16">
                <div className="input-group">
                  <label className="input-label">Clock In Time</label>
                  <input
                    type="time"
                    className="input"
                    value={clockInTime}
                    onChange={e => setClockInTime(e.target.value)}
                    required
                  />
                </div>

                {status === 'clocked_out' && (
                  <div className="input-group">
                    <label className="input-label">Clock Out Time</label>
                    <input
                      type="time"
                      className="input"
                      value={clockOutTime}
                      onChange={e => setClockOutTime(e.target.value)}
                      required
                    />
                  </div>
                )}
              </div>
            )}

            <div className="register-final-buttons mt-24">
              <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Adjustments'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AttendanceOverview
