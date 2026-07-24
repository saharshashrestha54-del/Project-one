import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { getShifts, createShift, editShift, deleteShift } from '../api/shiftActions'
import { getAllEmployees, editEmployee, assignShiftToGroupAction, getEmployeeGroups } from '../api/employeeActions'
import { Plus, Trash2, Edit, Users, Clock, CheckCircle } from 'lucide-react'
import ConfirmationModal from '../components/ConfirmationModal'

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

function Shifts() {
  const dispatch = useDispatch()
  const { shifts, loading: shiftsLoading } = useSelector((state) => state.shifts)
  const { employees, loading: employeesLoading, groups } = useSelector((state) => state.employees)
  const { user } = useSelector((state) => state.auth)

  const isShiftMutator = ['ADMIN', 'SUPER_ADMIN', 'HR'].includes(user?.role)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingShift, setEditingShift] = useState(null)
  
  const [form, setForm] = useState({
    name: '',
    start_time: '09:00',
    end_time: '17:00',
  })

  const [assignType, setAssignType] = useState('employee') 
  const [assignForm, setAssignForm] = useState({
    employeeId: '',
    groupId: '',
    shiftId: '',
  })

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [showOverwriteModal, setShowOverwriteModal] = useState(false)
  const [overwriteDetails, setOverwriteDetails] = useState({ message: '', groupId: '', shiftId: '' })

  const [sortField, setSortField] = useState(null)
  const [sortDirection, setSortDirection] = useState(null)
  const [shiftSortCycle, setShiftSortCycle] = useState(null) 

  const handleSort = (field) => {
    if (field === 'shift') {
      if (sortField !== 'shift') {
        setSortField('shift')
        setShiftSortCycle('morning')
      } else {
        if (shiftSortCycle === 'morning') {
          setShiftSortCycle('day')
        } else if (shiftSortCycle === 'day') {
          setShiftSortCycle('night')
        } else {
          setSortField(null)
          setShiftSortCycle(null)
        }
      }
      setSortDirection(null)
    } else {
      setShiftSortCycle(null)
      const isDefaultAsc = ['employee', 'department', 'hours'].includes(field)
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
  }

  const getSortedEmployees = () => {
    if (!sortField) return employees

    return [...employees].sort((a, b) => {
      if (sortField === 'shift' && shiftSortCycle) {
        const getShiftCategory = (emp) => {
          if (!emp.shift) return 'default'
          const name = (emp.shift.name || '').toLowerCase()
          if (name.includes('morning')) return 'morning'
          if (name.includes('day') || name.includes('standard')) return 'day'
          if (name.includes('night')) return 'night'
          return 'other'
        }

        const catA = getShiftCategory(a)
        const catB = getShiftCategory(b)

        if (catA === shiftSortCycle && catB !== shiftSortCycle) return -1
        if (catA !== shiftSortCycle && catB === shiftSortCycle) return 1

        const nameA = a.shift?.name || ''
        const nameB = b.shift?.name || ''
        return nameA.localeCompare(nameB)
      }

      let valA, valB
      if (sortField === 'employee') {
        valA = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase()
        valB = `${b.first_name || ''} ${b.last_name || ''}`.trim().toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'department') {
        valA = (a.department || '').toLowerCase()
        valB = (b.department || '').toLowerCase()
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (sortField === 'hours') {
        valA = a.shift ? `${a.shift.start_time}-${a.shift.end_time}` : 'company policy hours'
        valB = b.shift ? `${b.shift.start_time}-${b.shift.end_time}` : 'company policy hours'
        return sortDirection === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      return 0
    })
  }

  useEffect(() => {
    dispatch(getShifts())
    dispatch(getAllEmployees())
    dispatch(getEmployeeGroups())
  }, [dispatch])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    let success
    if (editingShift) {
      success = await dispatch(editShift(editingShift.id, form))
    } else {
      success = await dispatch(createShift(form))
    }
    if (success) {
      setIsModalOpen(false)
      setEditingShift(null)
      setForm({ name: '', start_time: '09:00', end_time: '17:00' })
    }
  }

  const handleEdit = (shift) => {
    setEditingShift(shift)
    setForm({
      name: shift.name,
      start_time: shift.start_time,
      end_time: shift.end_time,
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this shift?')) {
      await dispatch(deleteShift(id))
      dispatch(getAllEmployees()) 
    }
  }

  const handleAssignSubmit = async (e) => {
    e.preventDefault()
    if (assignType === 'employee') {
      const employee = employees.find(emp => emp.id === Number(assignForm.employeeId))
      if (!employee) return

      const updateData = {
        ...employee,
        shift_id: assignForm.shiftId ? Number(assignForm.shiftId) : null
      }
      
      const success = await dispatch(editEmployee(employee.id, updateData))
      if (success) {
        setIsAssignModalOpen(false)
        setAssignForm({ employeeId: '', groupId: '', shiftId: '' })
        dispatch(getShifts()) 
        dispatch(getAllEmployees()) 
      }
    } else {
      if (!assignForm.groupId) return
      const result = await dispatch(assignShiftToGroupAction(assignForm.groupId, assignForm.shiftId, false))
      if (result && result.warning) {
        setOverwriteDetails({
          message: `${result.message}\n\nAffected employees: ${result.names.join(', ')}${result.count > 5 ? '...' : ''}`,
          groupId: assignForm.groupId,
          shiftId: assignForm.shiftId
        })
        setShowOverwriteModal(true)
      } else if (result && result.success) {
        setIsAssignModalOpen(false)
        setAssignForm({ employeeId: '', groupId: '', shiftId: '' })
        dispatch(getShifts()) 
        dispatch(getAllEmployees()) 
      }
    }
  }

  return (
    <DashboardLayout isNonScrollable={true}>
      <div className='topbar'>
        <div className='topbar-title'>Shift Management</div>
        <div className='flex-align-center-gap-8'>
          <button 
            className='btn btn-outline btn-sm'
            onClick={() => {
              setIsAssignModalOpen(true)
              setAssignForm({ employeeId: '', shiftId: '' })
            }}
          >
            <Users size={14} /> Assign Employees
          </button>
          {isShiftMutator && (
            <button 
              className='btn btn-gold btn-sm'
              onClick={() => {
                setEditingShift(null)
                setForm({ name: '', start_time: '09:00', end_time: '17:00' })
                setIsModalOpen(true)
              }}
            >
              <Plus size={14} /> Add New Shift
            </button>
          )}
        </div>
      </div>

      <div className='page-content page-content-viewport-locked'>
        {}
        <div className='stats-grid mb-20'>
          <KpiCard
            icon={<Clock size={18} color="#A78BFA" />}
            label="Configured Shifts"
            value={shifts.length}
            accentColor="#7C3AED"
            sub={`${shifts.length} shift schedule${shifts.length !== 1 ? 's' : ''} defined`}
          />
          <KpiCard
            icon={<Users size={18} color="#34D399" />}
            label="Employees Assigned"
            value={employees.filter(e => e.shift_id).length}
            accentColor="#10B981"
            sub="Have a custom shift assigned"
          />
          <KpiCard
            icon={<CheckCircle size={18} color="#60A5FA" />}
            label="On Default Schedule"
            value={employees.filter(e => !e.shift_id).length}
            accentColor="#3B82F6"
            sub="Using company policy hours"
          />
        </div>

        <div className="section-label">Shift Schedules</div>
        <div className='card mb-20'>
          <div className='card-header'>
            <div className='card-title'>Configured Shifts</div>
          </div>
          
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th>Shift Name</th>
                  <th>Start Time (Clock-in Allowed)</th>
                  <th>End Time (Clock-out Threshold)</th>
                  <th>Assigned Employees</th>
                  {isShiftMutator && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {shifts.map((shift) => (
                  <tr key={shift.id}>
                    <td>
                      <span className='font-bold text-main'>{shift.name}</span>
                    </td>
                    <td>
                      <span className='font-semibold text-green'>{shift.start_time}</span>
                    </td>
                    <td>
                      <span className='font-semibold text-violet'>{shift.end_time}</span>
                    </td>
                    <td>
                      <span className='badge badge-blue'>{shift.employee_count} Employees</span>
                    </td>
                    {isShiftMutator && (
                      <td>
                        <div className='salaries-actions-row'>
                          <button 
                            className='btn btn-outline btn-xs'
                            onClick={() => handleEdit(shift)}
                          >
                            <Edit size={12} /> Edit
                          </button>
                          <button 
                            className='btn btn-outline btn-xs btn-remove-red'
                            onClick={() => handleDelete(shift.id)}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {shifts.length === 0 && !shiftsLoading && (
                  <tr>
                    <td colSpan="5" className='padding-48 text-center text-muted'>
                      No shifts defined. Click "Add New Shift" to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="section-label">Employee Shift Roster</div>
        <div className='card'>
          <div className='card-header'>
            <div className='card-title'>Employee Shift Roster</div>
            {user?.role === 'DEPARTMENT_HEAD' && (
              <span className='badge badge-amber text-xxs'>Showing only your department</span>
            )}
          </div>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort('employee')} className='th-sortable'>
                    Employee <span className="sort-indicator">{sortField === 'employee' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('department')} className='th-sortable'>
                    Department <span className="sort-indicator">{sortField === 'department' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('shift')} className='th-sortable'>
                    Current Shift <span className="sort-indicator">{sortField === 'shift' ? `(${shiftSortCycle.toUpperCase()})` : '⇅'}</span>
                  </th>
                  <th onClick={() => handleSort('hours')} className='th-sortable'>
                    Shift Hours <span className="sort-indicator">{sortField === 'hours' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {getSortedEmployees().map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <span className='font-semibold text-main'>{emp.first_name} {emp.last_name}</span>
                    </td>
                    <td>{emp.department || '—'}</td>
                    <td>
                      {emp.shift ? (
                        <span className='badge badge-green'>{emp.shift.name}</span>
                      ) : (
                        <span className='badge badge-amber'>Global Settings (Default)</span>
                      )}
                    </td>
                    <td>
                      {emp.shift ? (
                        <span className='text-xs text-muted'>{emp.shift.start_time} - {emp.shift.end_time}</span>
                      ) : (
                        <span className='text-xs text-muted'>Company Policy Hours</span>
                      )}
                    </td>
                  </tr>
                ))}
                {employees.length === 0 && !employeesLoading && (
                  <tr>
                    <td colSpan="4" className='padding-48 text-center text-muted'>
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {}
      {isModalOpen && (
        <div className="contract-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>{editingShift ? 'Edit Shift Settings' : 'Create New Shift'}</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setIsModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="contract-modal-body">
                <div className='input-group'>
                  <label className='input-label'>Shift Name</label>
                  <input 
                    type="text" 
                    name="name" 
                    value={form.name} 
                    onChange={handleChange} 
                    className='input w-full'
                    placeholder='e.g. Morning Shift, Night Shift'
                    required 
                  />
                </div>
                <div className='shift-form-row'>
                  <div className='input-group'>
                    <label className='input-label'>Start Time</label>
                    <input 
                      type="time" 
                      name="start_time" 
                      value={form.start_time} 
                      onChange={handleChange} 
                      className='input w-full'
                      required 
                    />
                  </div>
                  <div className='input-group'>
                    <label className='input-label'>End Time</label>
                    <input 
                      type="time" 
                      name="end_time" 
                      value={form.end_time} 
                      onChange={handleChange} 
                      className='input w-full'
                      required 
                    />
                  </div>
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm">Save Shift</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {}
      {isAssignModalOpen && (
        <div className="contract-modal-overlay" onClick={() => setIsAssignModalOpen(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Assign Shift</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setIsAssignModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="contract-modal-body">
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', background: 'var(--bg3)', padding: '4px', borderRadius: 'var(--radius-sm)' }}>
                  <button
                    type="button"
                    className={`btn btn-xs ${assignType === 'employee' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ flex: 1, border: 'none', borderRadius: 'var(--radius-xs)' }}
                    onClick={() => { setAssignType('employee'); setAssignForm({ employeeId: '', groupId: '', shiftId: '' }); }}
                  >
                    Individual Employee
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${assignType === 'group' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ flex: 1, border: 'none', borderRadius: 'var(--radius-xs)' }}
                    onClick={() => { setAssignType('group'); setAssignForm({ employeeId: '', groupId: '', shiftId: '' }); }}
                  >
                    Employee Group
                  </button>
                </div>

                {assignType === 'employee' ? (
                  <div className='input-group'>
                    <label className='input-label'>Select Employee</label>
                    <select 
                      name="employeeId" 
                      value={assignForm.employeeId} 
                      onChange={(e) => {
                        const val = e.target.value;
                        const emp = employees.find(x => x.id === Number(val));
                        setAssignForm({
                          ...assignForm,
                          employeeId: val,
                          shiftId: emp && emp.shift_id ? String(emp.shift_id) : ''
                        });
                      }} 
                      className='input w-full settings-textarea-style'
                      required
                    >
                      <option value="">-- Choose Employee --</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.position})</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className='input-group'>
                    <label className='input-label'>Select Group</label>
                    <select 
                      name="groupId" 
                      value={assignForm.groupId} 
                      onChange={(e) => {
                        const val = e.target.value;
                        const grp = groups.find(x => x.id === Number(val));
                        setAssignForm({
                          ...assignForm,
                          groupId: val,
                          shiftId: grp && grp.shift_id ? String(grp.shift_id) : ''
                        });
                      }} 
                      className='input w-full settings-textarea-style'
                      required
                    >
                      <option value="">-- Choose Group --</option>
                      {groups.map(g => (
                        <option key={g.id} value={g.id}>{g.name} ({g.member_count} Members)</option>
                      ))}
                    </select>
                    <span className='input-hint text-muted'>Assigning to a group updates the shifts of all active members in that group.</span>
                  </div>
                )}

                <div className='input-group mt-16'>
                  <label className='input-label'>Assign Shift</label>
                  <select 
                    name="shiftId" 
                    value={assignForm.shiftId} 
                    onChange={(e) => setAssignForm({ ...assignForm, shiftId: e.target.value })} 
                    className='input w-full settings-textarea-style'
                  >
                    <option value="">Global / Default Settings</option>
                    {[...shifts].sort((a, b) => {
                      if (a.id === Number(assignForm.shiftId)) return -1;
                      if (b.id === Number(assignForm.shiftId)) return 1;
                      return 0;
                    }).map(shift => (
                      <option key={shift.id} value={shift.id}>
                        {shift.name} ({shift.start_time} - {shift.end_time}){shift.id === Number(assignForm.shiftId) ? ' (Current)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setIsAssignModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm">Assign Shift</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={showOverwriteModal}
        onClose={() => setShowOverwriteModal(false)}
        onConfirm={async () => {
          const result = await dispatch(assignShiftToGroupAction(overwriteDetails.groupId, overwriteDetails.shiftId, true))
          if (result && result.success) {
            setShowOverwriteModal(false)
            setIsAssignModalOpen(false)
            setAssignForm({ employeeId: '', groupId: '', shiftId: '' })
            dispatch(getShifts())
            dispatch(getAllEmployees())
          }
        }}
        title="Overwrite Active Shift Assignments"
        message={overwriteDetails.message}
        confirmText="Overwrite Shifts"
        cancelText="Cancel"
        type="warning"
      />
    </DashboardLayout>
  )
}

export default Shifts
