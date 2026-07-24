import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logoutUser } from '../../api/authActions'
import { getMyProfile } from '../../api/employeeActions'
import { clockInEmployee, clockOutEmployee } from '../../api/attendanceActions'

function Sidebar({ isOpen, closeSidebar }) {
  const location = useLocation()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate('/login')
  }

  const { myProfile } = useSelector((state) => state.employees)
  const { attendance, clockinStartTime, clockoutThresholdTime, thresholdTime, onLeave, isHalfDayLeave, halfDayPeriod, leaveType } = useSelector((state) => state.attendance)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    if (user?.role === 'EMPLOYEE' && !myProfile) {
      dispatch(getMyProfile())
    }
  }, [dispatch, user, myProfile])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000)
    return () => clearInterval(timer)
  }, [])

  const canClockIn = (() => {
    const startTime = clockinStartTime || '09:00'
    const endTime = clockoutThresholdTime || thresholdTime || '14:00'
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

  const canClockOut = (() => {
    const limitTime = clockoutThresholdTime || thresholdTime || '14:00'
    if (!limitTime || !attendance) return false
    const [tHour, tMin] = limitTime.split(':').map(Number)
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kathmandu',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
    const [currentHour, currentMin] = timeFormatter.format(now).split(':').map(Number)
    return currentHour > tHour || (currentHour === tHour && currentMin >= tMin)
  })()

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase()
    : 'U'

  const employeeLinks = [
    {
      section: 'My Portal',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
        { label: 'My Profile', path: '/profile', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> },
        { label: 'Leave Requests', path: '/leaves', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"/></svg> },
        { label: 'My Attendance', path: '/my-attendance', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { label: 'My Salary', path: '/my-salaries', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> },
      ]
    }
  ]

  const adminLinks = [
    {
      section: 'Overview',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
        { label: 'Employees', path: '/employees', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
        { label: 'Attendance', path: '/attendance', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { label: 'Leave Approvals', path: '/leave-approvals', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> },
        { label: 'Leave Management', path: '/leave-management', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg> },
      ]
    },
    {
      section: 'Payroll',
      items: [
        { label: 'Payroll', path: '/payroll-runs', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg> },
        { label: 'Leave Settlements', path: '/leave-settlements', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
      ]
    },
    {
      section: 'Reports',
      items: [
        { label: 'Shifts', path: '/shifts', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { label: 'Settings', path: '/settings', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M5.93 4.93a10 10 0 0 0 0 14.14"/></svg> },
        { label: 'Audit Logs', path: '/audit-logs', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> },
      ]
    },
    {
      section: 'Billing & System',
      items: [
        { label: 'Subscription Plans', path: '/plans', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg> }
      ]
    }
  ]

  const hrLinks = [
    {
      section: 'Overview',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
        { label: 'Attendance', path: '/attendance', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { label: 'Leave Approvals', path: '/leave-approvals', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> },
        { label: 'Leave Management', path: '/leave-management', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg> },
        { label: 'Leave Settlements', path: '/leave-settlements', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
        { label: 'Payroll', path: '/payroll-runs', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg> },
        { label: 'Audit Logs', path: '/audit-logs', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> },
      ]
    }
  ]

  const deptHeadLinks = [
    {
      section: 'Overview',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
        { label: 'Attendance', path: '/attendance', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { label: 'Leave Approvals', path: '/leave-approvals', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> },
        { label: 'Leave Management', path: '/leave-management', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg> },
        { label: 'Audit Logs', path: '/audit-logs', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> },
      ]
    }
  ]

  const superAdminLinks = [
    {
      section: 'System Admin',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> }
      ]
    }
  ]

  const getLinks = () => {
    if (user?.role === 'SUPER_ADMIN') return superAdminLinks
    if (user?.role === 'HR') return hrLinks
    if (user?.role === 'DEPARTMENT_HEAD') return deptHeadLinks
    if (user?.role === 'ADMIN') return adminLinks
    return employeeLinks
  }

  const getSubtitle = () => {
    if (user?.role === 'SUPER_ADMIN') return 'System Portal'
    if (user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'DEPARTMENT_HEAD') return 'Admin Panel'
    return 'Employee Portal'
  }

  const links = getLinks()

  return (
    <aside className={`sidebar ${isOpen ? 'mobile-open' : ''}`}>
      <div className='sidebar-logo'>
        <div className='logo-mark'>M</div>
        <div>
          <div className='logo-text'>Mercury Payroll</div>
          <div className='logo-sub'>{getSubtitle()}</div>
        </div>
        <button className='sidebar-close-btn' onClick={closeSidebar}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      {links.map(group => (
        <div key={group.section}>
          <div className='sidebar-section'>{group.section}</div>
          {group.items.map(item => (
            <Link
              key={item.label + item.path}
              to={item.path}
              state={item.state}
              className={`sidebar-item ${location.pathname === item.path && (!item.state || location.state?.tab === item.state?.tab) ? 'active' : ''}`}
              onClick={closeSidebar}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </div>
      ))}

      <div className='sidebar-footer'>
        {user?.role === 'EMPLOYEE' && (
          <div className="sidebar-clock-container">
            {onLeave ? (
              <div className="sidebar-on-leave">
                <span className="sidebar-clock-indicator leave"></span>
                <span>On Leave{leaveType ? ` — ${leaveType}` : ''}</span>
              </div>
            ) : !attendance ? (
              !canClockIn ? (
                <button 
                  className='btn btn-outline btn-sm sidebar-clock-btn-disabled' 
                  disabled
                  title={`Clock-in is locked until ${clockinStartTime || '09:00'}`}
                >
                  <span className="sidebar-clock-indicator offline"></span>
                  Locked ({clockinStartTime || '09:00'})
                </button>
              ) : (
                <button 
                  className='btn btn-gold btn-sm sidebar-clock-btn' 
                  onClick={() => dispatch(clockInEmployee())}
                >
                  <span className="sidebar-clock-indicator offline"></span>
                  Clock In
                </button>
              )
            ) : attendance.clock_out ? (
              <div className="sidebar-clocked-out-summary">
                <div className="sidebar-clocked-out-title">Clocked Out</div>
                Worked: {parseFloat(attendance.hours_worked).toFixed(2)} hrs
              </div>
            ) : !canClockOut ? (
              <button 
                className='btn btn-outline btn-sm sidebar-clock-btn-disabled' 
                disabled
                title={`Cannot clock out before threshold limit: ${clockoutThresholdTime || thresholdTime || '14:00'}`}
              >
                <span className="sidebar-clock-indicator active"></span>
                Clocked In (Locked until {clockoutThresholdTime || thresholdTime || '14:00'})
              </button>
            ) : (
              <button 
                className='btn btn-outline btn-sm sidebar-clock-btn-out' 
                onClick={() => dispatch(clockOutEmployee())}
              >
                <span className="sidebar-clock-indicator active"></span>
                Clock Out
              </button>
            )}
          </div>
        )}

        <div className='sidebar-user'>
          <div className='user-avatar'>
            {user?.role === 'EMPLOYEE' && myProfile?.profile_picture ? (
              <img src={myProfile.profile_picture} alt="Profile" className="user-avatar-img" />
            ) : (
              initials
            )}
          </div>
          <div>
            <div className='logo-text'>{user?.name}</div>
            <div className='logo-sub'>{user?.role ? user.role.replace(/_/g, ' ') : ''}</div>
          </div>
        </div>
        <button
          className='btn btn-outline btn-sm sidebar-logout-btn'
          onClick={handleLogout}
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
