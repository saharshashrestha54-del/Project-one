import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, RefreshCw, ChevronLeft, ChevronRight, BedDouble } from 'lucide-react'
import { getAttendanceHistoryAction, getTodayAttendanceStatus, getCalendarHistoryAction } from '../api/attendanceActions'
import { getMyLeaves, getPublicHolidays } from '../api/leaveActions'
import { getMyProfile } from '../api/employeeActions'
import { 
  formatDate as formatAppDate, 
  getNepaliMonthLength, 
  getNepaliMonthName, 
  getPublicHolidayName 
} from '../utils/dateHelper'
import NepaliDate from 'nepali-date-converter'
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

const StatusBadge = ({ status }) => {
  if (status === 'clocked_in') {
    return <span className="badge badge-green">● Working</span>
  }
  if (status === 'clocked_out') {
    return <span className="badge badge-blue">✓ Done</span>
  }
  return <span className="badge badge-red">✗ Absent</span>
}

const formatTime = (isoStr) => {
  if (!isoStr) return '—'
  return new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function MyAttendance() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { history, calendarHistory, historyLoading, historyPagination, clockinStartTime, clockoutThresholdTime, workDays, onLeave, leaveReason, leaveType } = useSelector((state) => state.attendance)
  const { leaves, publicHolidays } = useSelector((state) => state.leaves)
  const { myProfile } = useSelector((state) => state.employees)
  
  const [currentPage, setCurrentPage] = useState(1)
  const [startDate, setStartDate] = useState(null)
  const [endDate, setEndDate] = useState(null)

const [calendarYear, setCalendarYear] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(null) 

useEffect(() => {
    dispatch(getMyProfile())
  }, [dispatch])

useEffect(() => {
    if (user?.date_format === 'BS') {
      const nepDate = new NepaliDate()
      setCalendarYear(nepDate.getYear())
      setCalendarMonth(nepDate.getMonth())
    } else {
      const adDate = new Date()
      setCalendarYear(adDate.getFullYear())
      setCalendarMonth(adDate.getMonth())
    }
  }, [user?.date_format])

useEffect(() => {
    if (calendarYear === null || calendarMonth === null) return

    let firstDay, lastDay
    if (user?.date_format === 'BS') {
      firstDay = new NepaliDate(calendarYear, calendarMonth, 1).toJsDate()
      const monthLen = getNepaliMonthLength(calendarYear, calendarMonth)
      lastDay = new NepaliDate(calendarYear, calendarMonth, monthLen).toJsDate()
    } else {
      firstDay = new Date(calendarYear, calendarMonth, 1)
      lastDay = new Date(calendarYear, calendarMonth + 1, 0)
    }

    lastDay.setHours(23, 59, 59, 999)

    const fmtStart = formatLocalDate(firstDay)
    const fmtEnd = formatLocalDate(lastDay)

dispatch(getCalendarHistoryAction(null, fmtStart, fmtEnd))
    dispatch(getAttendanceHistoryAction(null, 1, 10, fmtStart, fmtEnd))
    dispatch(getMyLeaves())
    dispatch(getTodayAttendanceStatus())
    dispatch(getPublicHolidays(firstDay.getFullYear()))
  }, [dispatch, calendarYear, calendarMonth, user?.date_format])

  const fetchHistory = (page = 1) => {
    let fmtStart = null
    let fmtEnd = null
    if (startDate || endDate) {
      fmtStart = startDate ? formatLocalDate(startDate) : null
      fmtEnd = endDate ? formatLocalDate(endDate) : null
    } else if (calendarYear !== null && calendarMonth !== null) {
      let firstDay, lastDay
      if (user?.date_format === 'BS') {
        firstDay = new NepaliDate(calendarYear, calendarMonth, 1).toJsDate()
        const monthLen = getNepaliMonthLength(calendarYear, calendarMonth)
        lastDay = new NepaliDate(calendarYear, calendarMonth, monthLen).toJsDate()
      } else {
        firstDay = new Date(calendarYear, calendarMonth, 1)
        lastDay = new Date(calendarYear, calendarMonth + 1, 0)
      }
      fmtStart = formatLocalDate(firstDay)
      fmtEnd = formatLocalDate(lastDay)
    }
    dispatch(getAttendanceHistoryAction(null, page, 10, fmtStart, fmtEnd))
  }

  const handleSearch = (e) => {
    e?.preventDefault()
    setCurrentPage(1)
    fetchHistory(1)
  }

  const handleClearFilters = () => {
    setStartDate(null)
    setEndDate(null)
    setCurrentPage(1)

let firstDay, lastDay
    if (user?.date_format === 'BS') {
      firstDay = new NepaliDate(calendarYear, calendarMonth, 1).toJsDate()
      const monthLen = getNepaliMonthLength(calendarYear, calendarMonth)
      lastDay = new NepaliDate(calendarYear, calendarMonth, monthLen).toJsDate()
    } else {
      firstDay = new Date(calendarYear, calendarMonth, 1)
      lastDay = new Date(calendarYear, calendarMonth + 1, 0)
    }
    const fmtStart = formatLocalDate(firstDay)
    const fmtEnd = formatLocalDate(lastDay)
    dispatch(getAttendanceHistoryAction(null, 1, 10, fmtStart, fmtEnd))
  }

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
    fetchHistory(newPage)
  }

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11)
      setCalendarYear(calendarYear - 1)
    } else {
      setCalendarMonth(calendarMonth - 1)
    }
    setCurrentPage(1)
  }

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0)
      setCalendarYear(calendarYear + 1)
    } else {
      setCalendarMonth(calendarMonth + 1)
    }
    setCurrentPage(1)
  }

const calRecords = calendarHistory || []
  const presentRecords = calRecords.filter(r => r.clockIn)
  const totalHours = calRecords.reduce((sum, r) => sum + Number(r.hoursWorked || 0), 0)
  const averageHours = presentRecords.length > 0 ? (totalHours / presentRecords.length).toFixed(1) : '0.0'

const records = history || []

const buildCalendarDays = () => {
    if (calendarYear === null || calendarMonth === null) return []

    let totalDays, startWeekday
    if (user?.date_format === 'BS') {
      const firstOfMonth = new NepaliDate(calendarYear, calendarMonth, 1)
      startWeekday = firstOfMonth.getDay() 
      totalDays = getNepaliMonthLength(calendarYear, calendarMonth)
    } else {
      const firstOfMonth = new Date(calendarYear, calendarMonth, 1)
      startWeekday = firstOfMonth.getDay() 
      totalDays = new Date(calendarYear, calendarMonth + 1, 0).getDate()
    }

    const cells = []

for (let i = 0; i < startWeekday; i++) {
      cells.push({ type: 'empty', id: `empty-${i}` })
    }

    const todayStart = new Date()
    todayStart.setHours(0,0,0,0)

    const joinDate = myProfile?.join_date ? new Date(myProfile.join_date) : null
    if (joinDate) joinDate.setHours(0,0,0,0)

for (let day = 1; day <= totalDays; day++) {
      let cellDate
      if (user?.date_format === 'BS') {
        cellDate = new NepaliDate(calendarYear, calendarMonth, day).toJsDate()
      } else {
        cellDate = new Date(calendarYear, calendarMonth, day)
      }
      cellDate.setHours(0,0,0,0)

      const isFuture = cellDate > todayStart
      const isToday = cellDate.getTime() === todayStart.getTime()

const weekdayIndex = cellDate.getDay()
      const isWeekend = !workDays.includes(weekdayIndex)

let holidayName = getPublicHolidayName(cellDate)
      if (!holidayName && publicHolidays && publicHolidays.length > 0) {
        const dbHoliday = publicHolidays.find(h => {
          const hDate = new Date(h.date)
          hDate.setHours(0, 0, 0, 0)
          return hDate.getTime() === cellDate.getTime()
        })
        if (dbHoliday) {
          holidayName = dbHoliday.name
        }
      }

const approvedLeave = (leaves || []).find(l => {
        if (l.status !== 'APPROVED') return false
        const s = new Date(l.start_date)
        s.setHours(0,0,0,0)
        const e = new Date(l.end_date)
        e.setHours(23,59,59,999)
        return cellDate >= s && cellDate <= e
      })

const cellDateStr = formatLocalDate(cellDate)
      const record = (calendarHistory || []).find(r => r.date.split('T')[0] === cellDateStr)

      let status = 'none'
      let tooltipText = ''

      if (joinDate && cellDate < joinDate) {
        status = 'pre-join'
        tooltipText = 'Before hire date'
      } else if (isFuture) {
        status = 'future'
        tooltipText = 'Future date'
      } else if (record) {
        if (record.clockIn) {
          status = 'present'
          if (record.clockOut) {
            tooltipText = `Present • In: ${formatTime(record.clockIn)} • Out: ${formatTime(record.clockOut)} (${parseFloat(record.hoursWorked).toFixed(2)} hrs)`
          } else {
            tooltipText = `Present (Working) • Clocked in at ${formatTime(record.clockIn)}`
          }
        }
      } else if (approvedLeave) {
        status = 'leave'
        tooltipText = `Approved Leave: ${approvedLeave.reason}`
      } else if (holidayName) {
        status = 'holiday'
        tooltipText = `Public Holiday: ${holidayName}`
      } else if (isWeekend) {
        status = 'weekend'
        tooltipText = 'Weekend / Off day'
      } else {
        status = 'absent'
        tooltipText = 'Absent (No clock-in record)'
      }

      cells.push({
        type: 'day',
        id: `day-${day}`,
        dayNumber: day,
        date: cellDate,
        isToday,
        isWeekend,
        status,
        tooltipText
      })
    }

    return cells
  }

  return (
    <DashboardLayout>
      <div className="topbar">
        <div className="topbar-title">My Attendance History</div>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => fetchHistory(currentPage)}
          disabled={historyLoading}
        >
          <RefreshCw size={14} className={historyLoading ? 'spin' : ''} /> Refresh Logs
        </button>
      </div>

      <div className="page-content page-content-viewport-locked">
        {}
        <div className="stats-grid mb-20">
          <div className="stat-card">
            <div className="stat-value text-violet">{presentRecords.length}</div>
            <div className="stat-label">Days Present</div>
            <div className="stat-change up">Logs found</div>
          </div>
          <div className="stat-card">
            <div className="stat-value text-gold">{totalHours.toFixed(1)} hrs</div>
            <div className="stat-label">Total Hours Worked</div>
            <div className="stat-change up">All shifts</div>
          </div>
          <div className="stat-card">
            <div className="stat-value text-green">{averageHours} hrs</div>
            <div className="stat-label">Average Work Hours</div>
            <div className="stat-change up">Per present day</div>
          </div>
          <div className="stat-card">
            <div className="stat-value text-blue">{clockinStartTime || '09:00'}</div>
            <div className="stat-label">Shift Start Policy</div>
            <div className="stat-change up">Threshold: {clockoutThresholdTime || '14:00'}</div>
          </div>
        </div>

        {}
        {onLeave && (
          <div className="on-leave-banner">
            <div className="on-leave-icon">
              <BedDouble size={26} />
            </div>
            <div className="on-leave-text">
              <span className="on-leave-title">You are on leave today</span>
              {leaveReason && (
                <span className="on-leave-sub">Reason: {leaveReason}</span>
              )}
              {leaveType && (
                <span className="on-leave-type-chip">
                  <BedDouble size={10} />
                  {leaveType}
                </span>
              )}
              {!leaveReason && !leaveType && (
                <span className="on-leave-sub">No clock-in is required during your approved leave period.</span>
              )}
            </div>
          </div>
        )}

        {}
        <div className="attendance-split-layout-locked">
          
          {}
          <div className="attendance-left-pane-locked">
            <div className="card">
              <div className="card-header flex-wrap-gap-10 margin-bottom-12">
                <div>
                  <div className="card-title">Attendance Activity Trail</div>
                  <p className="text-xxs text-muted margin-top-2">
                    View and filter your daily check-in/out records
                  </p>
                </div>
                {historyLoading && <span className="badge badge-amber">Loading history...</span>}
              </div>

              {}
              <form onSubmit={handleSearch} className="flex-wrap-align-center-gap-8 mb-16 pb-12 border-bottom-1 margin-bottom-12 padding-bottom-12">
                <div className="flex-align-center-gap-8 flex-wrap">
                  <span className="text-xs text-muted">Range:</span>
                  <div className="date-picker-wrapper date-picker-input-width">
                    {user?.date_format === 'BS' ? (
                      <NepaliDatePicker
                        selected={startDate}
                        onChange={(date) => setStartDate(date)}
                        placeholderText="Start date"
                        className="text-xs"
                      />
                    ) : (
                      <DatePicker
                        selected={startDate}
                        onChange={(date) => setStartDate(date)}
                        selectsStart
                        startDate={startDate}
                        endDate={endDate}
                        className="input text-xs padding-6-8"
                        placeholderText="Start date"
                      />
                    )}
                  </div>
                  <span className="text-xs text-muted">to</span>
                  <div className="date-picker-wrapper date-picker-input-width">
                    {user?.date_format === 'BS' ? (
                      <NepaliDatePicker
                        selected={endDate}
                        onChange={(date) => setEndDate(date)}
                        minDate={startDate}
                        placeholderText="End date"
                        className="text-xs"
                        align="right"
                      />
                    ) : (
                      <DatePicker
                        selected={endDate}
                        onChange={(date) => setEndDate(date)}
                        selectsEnd
                        startDate={startDate}
                        endDate={endDate}
                        minDate={startDate}
                        className="input text-xs padding-6-8"
                        placeholderText="End date"
                      />
                    )}
                  </div>
                  <button type="submit" className="btn btn-gold btn-xs padding-4-8">
                    Filter
                  </button>
                  {(startDate || endDate) && (
                    <button type="button" className="btn btn-outline btn-xs padding-4-8" onClick={handleClearFilters}>
                      Clear
                    </button>
                  )}
                </div>
              </form>

              {}
              <div className="table-wrap table-wrap-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Clock In</th>
                      <th>Clock Out</th>
                      <th>Hours Worked</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.slice(0, 10).map((rec) => (
                      <tr key={rec.id}>
                        <td>
                          <span className="font-semibold text-xs text-main">
                            {formatAppDate(rec.date, user?.date_format, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                          </span>
                        </td>
                        <td>
                          <span className={rec.clockIn ? 'text-green font-semibold' : 'text-muted'}>
                            {formatTime(rec.clockIn)}
                          </span>
                        </td>
                        <td>
                          <span className={rec.clockOut ? 'text-blue font-semibold' : 'text-muted'}>
                            {formatTime(rec.clockOut)}
                          </span>
                        </td>
                        <td>
                          {rec.hoursWorked != null ? (
                            <span className="attn-hours-pill">
                              {parseFloat(rec.hoursWorked).toFixed(2)} hrs
                            </span>
                          ) : rec.clockIn && !rec.clockOut ? (
                            <span className="text-gold font-size-11">In progress…</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={rec.clockIn ? (rec.clockOut ? 'clocked_out' : 'clocked_in') : 'absent'} />
                        </td>
                      </tr>
                    ))}
                    {records.length === 0 && !historyLoading && (
                      <tr>
                        <td colSpan="5" className="p-24 text-align-center text-muted">
                          No attendance history records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {}
              {historyPagination && historyPagination.totalPages > 1 && (
                <div className="flex-between-center mt-12 pt-10 border-top-1">
                  <span className="text-xxs text-muted">
                    Page {historyPagination.page} of {historyPagination.totalPages} ({historyPagination.total} logs)
                  </span>
                  <div className="flex-align-center-gap-8">
                    <button
                      className="btn btn-outline btn-xs"
                      disabled={historyPagination.page <= 1}
                      onClick={() => handlePageChange(historyPagination.page - 1)}
                    >
                      Previous
                    </button>
                    <button
                      className="btn btn-outline btn-xs"
                      disabled={historyPagination.page >= historyPagination.totalPages}
                      onClick={() => handlePageChange(historyPagination.page + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {}
          <div className="attendance-right-pane-locked">
            {calendarYear !== null && calendarMonth !== null && (
              <div className="card attendance-calendar-card">
                <div className="calendar-header-bar">
                  <div className="calendar-header-left">
                    <div className="calendar-icon-wrap">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <div className="calendar-header-title">Attendance Calendar</div>
                      <div className="calendar-header-subtitle">Your monthly attendance overview</div>
                    </div>
                  </div>
                  <div className="calendar-month-nav">
                    <button className="calendar-nav-btn" onClick={handlePrevMonth} title="Previous Month">
                      <ChevronLeft size={16} />
                    </button>
                    <span className="calendar-month-name">
                      {user?.date_format === 'BS' 
                        ? `${getNepaliMonthName(calendarMonth)} ${calendarYear}` 
                        : `${GREGORIAN_MONTHS[calendarMonth]} ${calendarYear}`}
                    </span>
                    <button className="calendar-nav-btn" onClick={handleNextMonth} title="Next Month">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                {}
                <div className="calendar-legend-inline">
                  <div className="calendar-legend-item">
                    <span className="legend-dot present"></span>
                    <span>Present</span>
                  </div>
                  <div className="calendar-legend-item">
                    <span className="legend-dot absent"></span>
                    <span>Absent</span>
                  </div>
                  <div className="calendar-legend-item">
                    <span className="legend-dot leave"></span>
                    <span>Leave</span>
                  </div>
                  <div className="calendar-legend-item">
                    <span className="legend-dot holiday"></span>
                    <span>Holiday</span>
                  </div>
                  <div className="calendar-legend-item">
                    <span className="legend-dot weekend"></span>
                    <span>Off</span>
                  </div>
                </div>

                <div className="calendar-grid-container">
                  <div className="calendar-weekdays">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="calendar-weekday">{day}</div>
                    ))}
                  </div>
                  <div className="calendar-days-grid">
                    {buildCalendarDays().map(cell => {
                      if (cell.type === 'empty') {
                        return <div key={cell.id} className="calendar-day-cell empty"></div>
                      }
                      return (
                        <div 
                          key={cell.id} 
                          className={`calendar-day-cell ${cell.status} ${cell.isToday ? 'today' : ''}`}
                        >
                          <span className="calendar-day-num">{cell.dayNumber}</span>
                          <span className="calendar-day-status-indicator"></span>
                          <div className="calendar-day-tooltip">{cell.tooltipText}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {}
                <div className="calendar-stats-footer">
                  <div className="calendar-stat-chip present">
                    <span className="calendar-stat-count">{presentRecords.length}</span>
                    <span className="calendar-stat-label">Days Present</span>
                  </div>
                  <div className="calendar-stat-chip hours">
                    <span className="calendar-stat-count">{totalHours.toFixed(0)}</span>
                    <span className="calendar-stat-label">Hours Worked</span>
                  </div>
                  <div className="calendar-stat-chip avg">
                    <span className="calendar-stat-count">{averageHours}</span>
                    <span className="calendar-stat-label">Avg Hrs/Day</span>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </DashboardLayout>
  )
}

export default MyAttendance
