import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/layout/DashboardLayout'
import { getTodayAttendanceStatus, updateAttendanceSettings } from '../api/attendanceActions'
import { updateDateFormat } from '../api/authActions'
import { getPayrollSettings, updatePayrollSettings } from '../api/payrollRunActions'
import { Clock, Save, Calendar as CalendarIcon, Users } from 'lucide-react'

function Settings() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const { clockinStartTime, clockoutThresholdTime, workDays } = useSelector((state) => state.attendance)
  const { settings: payrollSettings } = useSelector((state) => state.payrollRun)

const [inTime, setInTime] = useState('09:00')
  const [outTime, setOutTime] = useState('14:00')
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5])
  
  const [dateFormat, setDateFormat] = useState(user?.date_format || 'AD')
  const [isSavingPref, setIsSavingPref] = useState(false)
  const [payrollScheme, setPayrollScheme] = useState('BOTH')
  const [ssfNumber, setSsfNumber] = useState('')
  const [pfNumber, setPfNumber] = useState('')
  const [isSavingScheme, setIsSavingScheme] = useState(false)

  const isCompanyAdmin = ['ADMIN', 'SUPER_ADMIN', 'HR'].includes(user?.role)
  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role)

  useEffect(() => {
    if (isCompanyAdmin) {
      dispatch(getTodayAttendanceStatus())
      dispatch(getPayrollSettings())
    }
  }, [dispatch, isCompanyAdmin])

  useEffect(() => {
    if (clockinStartTime) {
      setInTime(clockinStartTime)
    }
    if (clockoutThresholdTime) {
      setOutTime(clockoutThresholdTime)
    }
    if (workDays) {
      setDays(workDays)
    }
  }, [clockinStartTime, clockoutThresholdTime, workDays])

  useEffect(() => {
    if (user?.date_format) {
      setDateFormat(user.date_format)
    }
  }, [user])

  const handleSaveAttendance = async (e) => {
    e.preventDefault()
    await dispatch(updateAttendanceSettings(inTime, outTime, days))
  }

  const handleSavePreferences = async (e) => {
    e.preventDefault()
    setIsSavingPref(true)
    await dispatch(updateDateFormat(dateFormat))
    setIsSavingPref(false)
  }

  useEffect(() => {
    if (payrollSettings?.scheme?.option) {
      setPayrollScheme(payrollSettings.scheme.option)
    }
    if (payrollSettings?.ssf_number !== undefined) {
      setSsfNumber(payrollSettings.ssf_number)
    }
    if (payrollSettings?.pf_number !== undefined) {
      setPfNumber(payrollSettings.pf_number)
    }
  }, [payrollSettings])

  const handleSaveScheme = async (e) => {
    e.preventDefault()
    setIsSavingScheme(true)
    await dispatch(updatePayrollSettings({
      ...payrollSettings,
      scheme: { option: payrollScheme },
      ssf_number: ssfNumber,
      pf_number: pfNumber
    }))
    setIsSavingScheme(false)
  }

  const handleDayToggle = (dayIndex) => {
    if (days.includes(dayIndex)) {
      setDays(days.filter(d => d !== dayIndex))
    } else {
      setDays([...days, dayIndex].sort())
    }
  }

return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>System Settings</div>
      </div>

      <div className='page-content'>
        {isCompanyAdmin ? (
          <div className="settings-grid-container">
            {}
            <div className="settings-left-pane">
              <div className='card'>
                <div className='card-header settings-card-header'>
                  <div className="settings-header-icon-container">
                    <Clock size={20} />
                  </div>
                  <div>
                    <div className='card-title'>Working Days Policy</div>
                    <p className="settings-header-description">
                      Configure the weekly working days for your organization
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveAttendance} className="settings-form-container">
                  <div className='settings-grid-layout'>
                    <div className='input-group'>
                      <label className='input-label'>Global Clock-In Time</label>
                      <input 
                        type="time" 
                        className='input w-full' 
                        value={inTime} 
                        onChange={(e) => setInTime(e.target.value)} 
                        required 
                      />
                      <p className="settings-input-hint">Default time employees must clock in by.</p>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Global Clock-Out Threshold</label>
                      <input 
                        type="time" 
                        className='input w-full' 
                        value={outTime} 
                        onChange={(e) => setOutTime(e.target.value)} 
                        required 
                      />
                      <p className="settings-input-hint">Earliest time employees can clock out.</p>
                    </div>
                  </div>

                  <div className="settings-days-section">
                    <label className="input-label">Company Working Days</label>
                    <p className="settings-input-hint">
                      Select the days of the week that are working days. Non-selected days will be automatically treated as weekends/off-days in the logs.
                    </p>
                    <div className="settings-days-grid">
                      {[
                        { label: 'Sunday', index: 0 },
                        { label: 'Monday', index: 1 },
                        { label: 'Tuesday', index: 2 },
                        { label: 'Wednesday', index: 3 },
                        { label: 'Thursday', index: 4 },
                        { label: 'Friday', index: 5 },
                        { label: 'Saturday', index: 6 },
                      ].map(day => (
                        <label key={day.index} className="settings-day-checkbox-label">
                          <input
                            type="checkbox"
                            className="settings-day-checkbox"
                            checked={days.includes(day.index)}
                            onChange={() => handleDayToggle(day.index)}
                          />
                          <span>{day.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className='settings-submit-btn-wrap'>
                    <button type="submit" className='btn btn-gold btn-sm settings-btn-content'>
                      <Save size={16} />
                      Save Organization Policy
                    </button>
                  </div>
                </form>
              </div>

              {}
              <div className='card mt-20'>
                <div className='card-header settings-card-header'>
                  <div className="settings-header-icon-container settings-header-icon-violet">
                    <Save size={20} />
                  </div>
                  <div>
                    <div className='card-title'>SSF & PF Contribution Scheme (FY 2083/84)</div>
                    <p className="settings-header-description">
                      Configure how Social Security Fund (SSF) and Provident Fund (PF) are applied to your payroll runs
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveScheme} className="settings-form-container">
                  <div className='input-group'>
                    <label className='input-label'>Payroll Contribution Scheme</label>
                    <div className='settings-input-container'>
                      <select 
                        className='input w-full settings-textarea-style' 
                        value={payrollScheme}
                        onChange={(e) => setPayrollScheme(e.target.value)}
                      >
                        <option value="BOTH">Both (Standard SSF for SSF-registered; Voluntary PF for opt-in employees)</option>
                        <option value="SSF">SSF Only (Only standard SSF calculations for SSF-registered employees)</option>
                        <option value="PF">PF Only (Only standard 10% PF calculations for everyone opted-in/SSF-registered)</option>
                      </select>
                    </div>
                    <p className="settings-input-hint">
                      This selection changes how the system calculates employee deductions during payroll generation:
                      <br />• <strong>Both</strong>: SSF (11% employee / 20% employer of Gross) and PF (10% / 10% of Basic) are available.
                      <br />• <strong>SSF Only</strong>: PF calculations are skipped.
                      <br />• <strong>PF Only</strong>: Standard PF (10% / 10% of Basic) is calculated for all eligible employees.
                    </p>
                  </div>

                  <div className='input-group mt-16'>
                    <label className='input-label'>Corporate SSF ID / Number</label>
                    <input 
                      type="text" 
                      className='input w-full' 
                      placeholder="Enter corporate SSF registration number"
                      value={ssfNumber} 
                      onChange={(e) => setSsfNumber(e.target.value)} 
                    />
                  </div>

                  <div className='input-group mt-16'>
                    <label className='input-label'>Corporate PF ID / Number</label>
                    <input 
                      type="text" 
                      className='input w-full' 
                      placeholder="Enter corporate PF registration number"
                      value={pfNumber} 
                      onChange={(e) => setPfNumber(e.target.value)} 
                    />
                  </div>

                  <div className='settings-submit-btn-wrap mt-10'>
                    <button type="submit" className='btn btn-gold btn-sm settings-btn-content' disabled={isSavingScheme}>
                      <Save size={16} />
                      {isSavingScheme ? 'Saving Scheme...' : 'Save Scheme Configuration'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {}
            <div className="settings-right-pane">
              {}
              {isAdmin && (
                <div className='card'>
                  <div className='card-header settings-card-header'>
                    <div className="settings-header-icon-container settings-header-icon-violet">
                      <CalendarIcon size={20} />
                    </div>
                    <div>
                      <div className='card-title'>Company Calendar System</div>
                      <p className="settings-header-description">
                        Set the calendar system used across the entire organization
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleSavePreferences} className="settings-form-container">
                    <div className='settings-grid-layout'>
                      <div className='input-group'>
                        <label className='input-label'>Organization-wide Calendar System</label>
                        <div className='settings-input-container'>
                          <select 
                            className='input w-full settings-textarea-style' 
                            value={dateFormat}
                            onChange={(e) => setDateFormat(e.target.value)}
                          >
                            <option value="AD">English Calendar (AD - Gregorian)</option>
                            <option value="BS">Nepali Calendar (BS - Bikram Sambat)</option>
                          </select>
                        </div>
                        <p className="settings-input-hint">
                          ⚠️ This applies to <strong>all users</strong> in your organization — changing it will update
                          the calendar display and date entry format for every employee and admin immediately.
                        </p>
                      </div>
                    </div>

                    <div className='settings-submit-btn-wrap'>
                      <button type="submit" className='btn btn-gold btn-sm settings-btn-content' disabled={isSavingPref}>
                        <Save size={16} />
                        {isSavingPref ? 'Saving...' : 'Apply Company-wide'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {}
              <div className='card'>
                <div className='card-header settings-card-header'>
                  <div className="settings-header-icon-container settings-header-icon-violet">
                    <Users size={20} />
                  </div>
                  <div>
                    <div className='card-title'>Shift Configuration</div>
                    <p className="settings-header-description">
                      Create, update, and delete company shifts, and assign employees to shifts
                    </p>
                  </div>
                </div>
                <div className="settings-form-container">
                  <p className="settings-input-hint margin-bottom-12">
                    Shift schedules override the global organization policy for assigned employees. Setting up shifts allows flexible tracking for night or rotational shifts.
                  </p>
                  <div className='settings-submit-btn-wrap'>
                    <button 
                      type="button" 
                      className='btn btn-gold btn-sm settings-btn-content'
                      onClick={() => navigate('/shifts')}
                    >
                      Configure & Assign Shifts
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        ) : (
          
          <div className="employee-settings-centered">
            <div className='card text-center card-centered-max'>
              <div className="settings-header-icon-container settings-header-icon-violet settings-header-icon-centered">
                <CalendarIcon size={24} />
              </div>
              <div className='card-title mb-8'>Preferences & Settings</div>
              <p className="settings-header-description text-xs text-muted">
                System preferences and calendar styles are configured globally by your administrator and applied automatically to all accounts.
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

export default Settings
