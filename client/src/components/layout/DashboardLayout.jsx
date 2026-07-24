import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import toast from 'react-hot-toast'
import Sidebar from './Sidebar'
import { getTodayAttendanceStatus, clockInEmployee } from '../../api/attendanceActions'
import { getBirthdayAlerts } from '../../api/employeeActions'
import { fetchCurrentUser } from '../../api/authActions'
import NepaliDate from 'nepali-date-converter'
import { getNepaliMonthName } from '../../utils/dateHelper'

function DashboardLayout({ children, isNonScrollable = false }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { attendance, clockinStartTime, clockoutThresholdTime, onLeave, isHalfDayLeave, halfDayPeriod, loading } = useSelector((state) => state.attendance)
  const [now, setNow] = useState(new Date())
  const [birthdays, setBirthdays] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [isDismissed, setIsDismissed] = useState(() => {
    return sessionStorage.getItem('birthday_alert_dismissed') === 'true'
  })

  const handleDismissBirthday = () => {
    sessionStorage.setItem('birthday_alert_dismissed', 'true')
    setIsDismissed(true)
  }

  useEffect(() => {
    if (!user) return

dispatch(fetchCurrentUser())

const interval = setInterval(() => {
      dispatch(fetchCurrentUser()).then((updatedUser) => {
        if (updatedUser && updatedUser.date_format !== user.date_format) {
          toast.success(`Calendar system updated to ${updatedUser.date_format === 'BS' ? 'Nepali (BS)' : 'English (AD)'} by administrator.`, {
            id: 'pref-sync-toast',
            duration: 5000
          })
        }
      })
    }, 60000)

    return () => clearInterval(interval)
  }, [dispatch, user?.date_format, !!user])

  useEffect(() => {
    if (user?.role === 'EMPLOYEE') {
      dispatch(getTodayAttendanceStatus())
    }
  }, [dispatch, user])

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      dispatch(getBirthdayAlerts()).then((data) => {
        if (data) {
          setBirthdays(data.birthdays || [])
          setUpcoming(data.upcoming || [])
        }
      })
    }
  }, [dispatch, user])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000)
    return () => clearInterval(timer)
  }, [])

  const canClockIn = (() => {
    const startTime = clockinStartTime || '09:00'
    const endTime = clockoutThresholdTime || '17:00'
    const [sHour, sMin] = startTime.split(':').map(Number)

    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kathmandu',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
    const [currentHour, currentMin] = timeFormatter.format(now).split(':').map(Number)

    const currentMins = currentHour * 60 + currentMin
    const startMins = sHour * 60 + sMin

if (isHalfDayLeave && halfDayPeriod === 'FIRST_HALF') {
      const [eHour, eMin] = endTime.split(':').map(Number)
      const endMins = eHour * 60 + eMin
      const midpointMins = Math.floor(startMins + (endMins - startMins) / 2)
      return currentMins >= midpointMins
    }

return currentMins >= startMins
  })()

  const handleClockIn = async () => {
    await dispatch(clockInEmployee())
  }

  const showClockInModal = (() => {
    
    if (user?.role !== 'EMPLOYEE' || loading || attendance) {
      return false
    }

if (onLeave) {
      return false
    }

return canClockIn
  })()

  return (
    <div className='app-layout'>
      {showClockInModal && (
        <div className='attendance-modal-overlay'>
          <div className='attendance-modal'>
            <div className="attendance-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="modal-svg">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <h3>Start Your Day</h3>
            <p>
              Hello, {user?.name}. Please clock in to record your attendance and track your working hours for today.
            </p>
            <button 
              className='btn btn-gold btn-lg sidebar-clock-btn' 
              onClick={handleClockIn}
            >
              Clock In Now
            </button>
          </div>
        </div>
      )}

      <button 
        className='mobile-menu-btn' 
        onClick={() => setIsSidebarOpen(true)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>

      {isSidebarOpen && (
        <div className='mobile-sidebar-overlay' onClick={() => setIsSidebarOpen(false)} />
      )}

      <Sidebar isOpen={isSidebarOpen} closeSidebar={() => setIsSidebarOpen(false)} />
      
      <div className='main-content' style={{ position: 'relative', overflowX: 'hidden' }}>
        {}
        <div className="ambient-glow glow-1" />
        <div className="ambient-glow glow-2" />
        <div className="ambient-glow glow-3" />

        {}
        {(birthdays.length > 0 || upcoming.length > 0) && !isDismissed && (
          <div className="birthday-banner-container">
            <div className="birthday-banner">
              <div className="birthday-banner-sparkles"></div>
              <div className="birthday-banner-left">
                <div className="birthday-avatar-stack">
                  {(birthdays.length > 0 ? birthdays : upcoming).slice(0, 5).map((b) => (
                    <div key={b.id} className="birthday-avatar" title={`${b.name} (${b.position})`}>
                      {b.profile_picture ? (
                        <img src={b.profile_picture} alt={b.name} />
                      ) : (
                        <span>{b.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="birthday-banner-text">
                  {birthdays.length > 0 ? (
                    <>
                      <span className="birthday-highlight">🎈 Coworker Birthdays Today!</span>
                      <span className="birthday-names">
                        Happy Birthday to {birthdays.map((b, idx) => (
                          <strong key={b.id}>
                            {b.name} ({b.position}){idx < birthdays.length - 1 ? ', ' : ''}
                          </strong>
                        ))}! 🎉 Have a fantastic day! 🎂✨
                      </span>
                    </>
                  ) : (
                    <span className="birthday-highlight">📅 Upcoming Birthdays (Next 7 Days)</span>
                  )}
                  {upcoming.length > 0 && (
                    <div className="upcoming-birthdays-list" style={{ marginTop: birthdays.length > 0 ? '6px' : '0px', fontSize: '0.85rem', opacity: 0.9 }}>
                      Upcoming this week: {upcoming.map((b, idx) => {
                        let displayDate = b.dateStr;
                        if (user?.date_format === 'BS' && b.date_of_birth) {
                          try {
                            const npDate = new NepaliDate(new Date(b.date_of_birth));
                            displayDate = `${getNepaliMonthName(npDate.getMonth())} ${npDate.getDate()}`;
                          } catch (e) {
                            console.error(e);
                          }
                        }
                        return (
                          <span key={b.id} style={{ fontWeight: '500' }}>
                            {b.name} ({b.position}) on <strong>{displayDate}</strong>{idx < upcoming.length - 1 ? ', ' : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <button className="birthday-banner-close" onClick={handleDismissBirthday} aria-label="Dismiss birthday alert">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="icon-16">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

export default DashboardLayout