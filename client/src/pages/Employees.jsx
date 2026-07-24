import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/layout/DashboardLayout'
import { Pencil, Trash2, Calendar, Users, Plus, Search, ShieldAlert, Coins, TrendingUp, UserX, Building2, ChevronDown } from 'lucide-react'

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
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'
import NepaliDate from 'nepali-date-converter'
import ConfirmationModal from '../components/ConfirmationModal'
import Allowances from './Allowances'
import {
  getAllEmployees,
  createEmployee,
  editEmployee,
  terminateEmployee,
  getTenantStructure,
  assignShiftToGroupAction,
  getEmployeeGroups,
  createEmployeeGroup,
  deleteEmployeeGroup,
  addEmployeeGroupMembers,
  removeEmployeeGroupMember
} from '../api/employeeActions'
import { getShifts } from '../api/shiftActions'
import {
  getLeaveTypes,
  allocateToGroup,
  grantInstantGroupLeave
} from '../api/leaveActions'
import { clearError } from '../features/employees/employeeSlice'
import toast from 'react-hot-toast'
import { getAllowanceTypes } from '../api/allowanceTypeActions'
import {
  getEmployeeAllowances,
  assignAllowanceToEmployee,
  updateEmployeeAllowance,
  deleteEmployeeAllowance
} from '../api/employeeAllowanceActions'

const initialForm = {
  name: '',
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone: '',
  branch_id: '',
  department_id: '',
  position: '',
  basic_salary: '',
  bank_account: '',
  bank_name: '',
  ssf_number: '',
  voluntary_pf: false,
  cit_number: '',
  cit_contribution_amount: '',
  join_date: null,
  date_of_birth: null,
  contract_type: '',
  contract_document: '',
  shift_id: '',
  custom_clock_in: '',
  custom_clock_out: '',
  role: 'EMPLOYEE'
}

function Employees() {
  const dispatch = useDispatch()
  const location = useLocation()
  const navigate = useNavigate()
  const { employees, structure, groups, loading, error } = useSelector(state => state.employees)
  const { shifts } = useSelector(state => state.shifts)
  const { user } = useSelector(state => state.auth)
  const { leaveTypes } = useSelector(state => state.leaves)
  const { allowanceTypes } = useSelector(state => state.allowanceTypes)
  const { allowances: employeeAllowances, loading: allowancesLoading } = useSelector(state => state.employeeAllowances)
  const currentYear = user?.date_format === 'BS' ? new NepaliDate().getYear() : new Date().getFullYear()

  const [activeTab, setActiveTab] = useState('list') 
  const [activeMenuId, setActiveMenuId] = useState(null)
  const [showGroupModal, setShowGroupModal] = useState(false)
  const [groupForm, setGroupForm] = useState({ name: '', description: '' })
  const [selectedGroupId, setSelectedGroupId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedEmpIds, setSelectedEmpIds] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [filterBranchId, setFilterBranchId] = useState('')
  const [filterDeptId, setFilterDeptId] = useState('')
  const [createFilterBranchId, setCreateFilterBranchId] = useState('')
  const [createFilterDeptId, setCreateFilterDeptId] = useState('')
  const [createSearchTerm, setCreateSearchTerm] = useState('')
  const [createSelectedEmpIds, setCreateSelectedEmpIds] = useState([])

const [showAssignShiftModal, setShowAssignShiftModal] = useState(false)
  const [targetGroupId, setTargetGroupId] = useState(null)
  const [selectedShiftId, setSelectedShiftId] = useState('')
  const [showOverwriteModal, setShowOverwriteModal] = useState(false)
  const [overwriteDetails, setOverwriteDetails] = useState({ message: '', groupId: '', shiftId: '' })

  const [showAllocateLeavesModal, setShowAllocateLeavesModal] = useState(false)
  const [selectedLeaveTypeId, setSelectedLeaveTypeId] = useState('')
  const [allocatedDays, setAllocatedDays] = useState('')
  const [allocatedYear, setAllocatedYear] = useState(currentYear)

  const [showInstantLeaveModal, setShowInstantLeaveModal] = useState(false)
  const [instantLeaveTypeId, setInstantLeaveTypeId] = useState('')
  const [instantStartDate, setInstantStartDate] = useState(null)
  const [instantEndDate, setInstantEndDate] = useState(null)
  const [instantReason, setInstantReason] = useState('')

const [selectedAllowanceEmployee, setSelectedAllowanceEmployee] = useState(null)
  const [showAllowancesModal, setShowAllowancesModal] = useState(false)
  const [newAllowanceForm, setNewAllowanceForm] = useState({
    allowance_type_id: '',
    amount: '',
    is_recurring: true
  })

  const [showForm, setShowForm] = useState(false)
  const [formTab, setFormTab] = useState('account')
  const [form, setForm] = useState(initialForm)

  const [editingEmployee, setEditingEmployee] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [showPassword, setShowPassword] = useState(false)

  const [activeContractDoc, setActiveContractDoc] = useState(null)

  const [passwordError, setPasswordError] = useState(null)
  const [phoneError, setPhoneError] = useState(null)

  const [terminationTargetId, setTerminationTargetId] = useState(null)
  const [terminationReason, setTerminationReason] = useState('')
  const [terminationDate, setTerminationDate] = useState(new Date())
  const [showTerminationModal, setShowTerminationModal] = useState(false)
  const [showDeleteGroupModal, setShowDeleteGroupModal] = useState(false)
  const [groupToDeleteId, setGroupToDeleteId] = useState(null)

const dateType = user?.date_format || 'AD'

  const handleContractUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be less than 2MB')
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      setForm(prev => ({ ...prev, contract_document: reader.result }))
    }
    reader.readAsDataURL(file)
  }

  const handleEditContractUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be less than 2MB')
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      setEditForm(prev => ({ ...prev, contract_document: reader.result }))
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    dispatch(getTenantStructure())
    dispatch(getShifts())
    dispatch(getEmployeeGroups())
    dispatch(getLeaveTypes())
  }, [dispatch])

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
      if (sortField === 'status') {
        valA = a.is_active ? 1 : 0
        valB = b.is_active ? 1 : 0
        return sortDirection === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  useEffect(() => {
    dispatch(getAllEmployees())
    dispatch(clearError())
    return () => {
      dispatch(clearError())
    }
  }, [dispatch])

  useEffect(() => {
    if (location.state?.tab === 'groups') {
      setActiveTab('groups')
      if (location.state?.selectedId) {
        setSelectedGroupId(location.state.selectedId)
      }
    }
  }, [location.state])

  useEffect(() => {
    const handleOutsideClick = () => setActiveMenuId(null)
    window.addEventListener('click', handleOutsideClick)
    return () => window.removeEventListener('click', handleOutsideClick)
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name === 'phone') {
      const numericValue = value.replace(/\D/g, '')
      if (numericValue.length > 10) return
      setForm({ ...form, [name]: numericValue })
      if (numericValue.length > 0 && numericValue.length < 10) {
        setPhoneError('Phone number must be exactly 10 digits')
      } else {
        setPhoneError(null)
      }
    } else if (name === 'password') {
      setForm({ ...form, [name]: value })
      if (value.length > 0 && value.length < 8) {
        setPasswordError('Password must be at least 8-12 chars, uppercase, lowercase, number & special character')
      } else {
        setPasswordError(null)
      }
    } else if (name === 'shift_id') {
      if (value) {
        setForm({ ...form, shift_id: value, custom_clock_in: '', custom_clock_out: '' })
      } else {
        setForm({ ...form, shift_id: value })
      }
    } else if (name === 'custom_clock_in' || name === 'custom_clock_out') {
      setForm({ ...form, [name]: value, shift_id: '' })
    } else {
      setForm({ ...form, [name]: value })
    }
  }

  const handleDateChange = (date) => {
    setForm({ ...form, join_date: date })
  }

  const handleEditChange = (e) => {
    const { name, value } = e.target
    if (name === 'phone') {
      const numericValue = value.replace(/\D/g, '')
      if (numericValue.length > 10) return
      setEditForm({ ...editForm, [name]: numericValue })
      if (numericValue.length > 0 && numericValue.length < 10) {
        setPhoneError('Phone number must be exactly 10 digits')
      } else {
        setPhoneError(null)
      }
    } else if (name === 'shift_id') {
      if (value) {
        setEditForm({ ...editForm, shift_id: value, custom_clock_in: '', custom_clock_out: '' })
      } else {
        setEditForm({ ...editForm, shift_id: value })
      }
    } else if (name === 'custom_clock_in' || name === 'custom_clock_out') {
      setEditForm({ ...editForm, [name]: value, shift_id: '' })
    } else {
      setEditForm({ ...editForm, [name]: value })
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }
    if (form.phone && form.phone.length !== 10) {
      setPhoneError('Phone number must be exactly 10 digits')
      return
    }
    const formatDate = (date) => {
      if (!date) return ''
      const d = new Date(date)
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
      return d.toISOString().split('T')[0]
    }
    const payload = {
      ...form,
      role: form.role || 'EMPLOYEE',
      branch_id: Number(form.branch_id),
      department_id: Number(form.department_id),
      basic_salary: Number(form.basic_salary),
      join_date: formatDate(form.join_date),
      date_of_birth: form.date_of_birth ? formatDate(form.date_of_birth) : null,
      shift_id: form.shift_id ? Number(form.shift_id) : null,
      custom_clock_in: form.custom_clock_in || null,
      custom_clock_out: form.custom_clock_out || null,
      cit_contribution_amount: form.cit_contribution_amount ? Number(form.cit_contribution_amount) : 0
    }
    const success = await dispatch(createEmployee(payload))
    if (success) {
      setForm(initialForm)
      setShowForm(false)
      setPasswordError(null)
      setPhoneError(null)
    }
  }

const handleEditClick = (employee) => {
    setEditingEmployee(employee)
    setEditForm({
      first_name: employee.first_name || '',
      last_name: employee.last_name || '',
      phone: employee.phone || '',
      branch_id: employee.branch_id || '',
      department_id: employee.department_id || '',
      position: employee.position || '',
      basic_salary: employee.basic_salary || '',
      bank_account: employee.bank_account || '',
      bank_name: employee.bank_name || '',
      ssf_number: employee.ssf_number || '',
      cit_number: employee.cit_number || '',
      cit_contribution_amount: employee.cit_contribution_amount || '',
      contract_type: employee.contract_type || '',
      contract_document: employee.contract_document || '',
      shift_id: employee.shift_id || '',
      custom_clock_in: employee.custom_clock_in || '',
      custom_clock_out: employee.custom_clock_out || '',
      date_of_birth: employee.date_of_birth ? new Date(employee.date_of_birth) : null,
      role: employee.role || 'EMPLOYEE',
    })
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    const formatDate = (date) => {
      if (!date) return null
      const d = new Date(date)
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
      return d.toISOString().split('T')[0]
    }
    const payload = {
      ...editForm,
      role: editForm.role || 'EMPLOYEE',
      branch_id: Number(editForm.branch_id),
      department_id: Number(editForm.department_id),
      basic_salary: Number(editForm.basic_salary),
      date_of_birth: editForm.date_of_birth ? formatDate(editForm.date_of_birth) : null,
      shift_id: editForm.shift_id ? Number(editForm.shift_id) : null,
      custom_clock_in: editForm.custom_clock_in || null,
      custom_clock_out: editForm.custom_clock_out || null,
      cit_contribution_amount: editForm.cit_contribution_amount ? Number(editForm.cit_contribution_amount) : 0
    }
    const success = await dispatch(editEmployee(editingEmployee.id, payload))
    if (success) {
      setEditingEmployee(null)
    }
  }

  const handleTerminate = (employeeId) => {
    setTerminationTargetId(employeeId)
    setTerminationReason('')
    setTerminationDate(new Date())
    setShowTerminationModal(true)
  }

const handleCreateGroupSubmit = async (e) => {
    e.preventDefault()
    if (!groupForm.name.trim()) return toast.error('Name is required')
    setSubmitting(true)
    const newGroup = await dispatch(createEmployeeGroup(groupForm))
    if (newGroup) {
      if (createSelectedEmpIds.length > 0) {
        await dispatch(addEmployeeGroupMembers(newGroup.id, createSelectedEmpIds.map(Number)))
      }
      setGroupForm({ name: '', description: '' })
      setCreateFilterBranchId('')
      setCreateFilterDeptId('')
      setCreateSearchTerm('')
      setCreateSelectedEmpIds([])
      setShowGroupModal(false)
    }
    setSubmitting(false)
  }

  const handleDeleteGroupClick = (id) => {
    setGroupToDeleteId(id)
    setShowDeleteGroupModal(true)
  }

  const handleAddMembersSubmit = async (e) => {
    e.preventDefault()
    if (!selectedGroupId) return toast.error('Please select a group first')
    if (selectedEmpIds.length === 0) return toast.error('Select at least one employee')
    setSubmitting(true)
    const ok = await dispatch(addEmployeeGroupMembers(selectedGroupId, selectedEmpIds.map(Number)))
    setSubmitting(false)
    if (ok) {
      setSelectedEmpIds([])
    }
  }

  const handleRemoveMemberClick = async (groupId, empId) => {
    if (window.confirm('Remove employee from this group?')) {
      await dispatch(removeEmployeeGroupMember(groupId, empId))
    }
  }

  const handleAssignShiftGroupSubmit = async (e) => {
    e.preventDefault()
    if (!targetGroupId) return
    setSubmitting(true)
    const result = await dispatch(assignShiftToGroupAction(targetGroupId, selectedShiftId, false))
    if (result && result.warning) {
      setSubmitting(false)
      setOverwriteDetails({
        message: `${result.message}\n\nAffected employees: ${result.names.join(', ')}${result.count > 5 ? '...' : ''}`,
        groupId: targetGroupId,
        shiftId: selectedShiftId
      })
      setShowOverwriteModal(true)
    } else {
      setSubmitting(false)
      if (result && result.success) {
        setShowAssignShiftModal(false)
        setSelectedShiftId('')
        setTargetGroupId(null)
        dispatch(getAllEmployees()) 
      }
    }
  }

  const handleAllocateGroupLeavesSubmit = async (e) => {
    e.preventDefault()
    if (!targetGroupId || !selectedLeaveTypeId || !allocatedDays) return toast.error('All fields are required')
    setSubmitting(true)
    const success = await dispatch(allocateToGroup({
      group_id: Number(targetGroupId),
      leave_type_id: Number(selectedLeaveTypeId),
      year: Number(allocatedYear),
      total_allocated: Number(allocatedDays)
    }))
    setSubmitting(false)
    if (success) {
      setShowAllocateLeavesModal(false)
      setSelectedLeaveTypeId('')
      setAllocatedDays('')
      setTargetGroupId(null)
    }
  }

  const handleGrantInstantGroupLeaveSubmit = async (e) => {
    e.preventDefault()
    if (!targetGroupId || !instantLeaveTypeId || !instantStartDate || !instantEndDate || !instantReason.trim()) {
      return toast.error('All fields are required')
    }
    const fmt = d => {
      if (!d) return ''
      const x = new Date(d)
      x.setMinutes(x.getMinutes() - x.getTimezoneOffset())
      return x.toISOString().split('T')[0]
    }
    setSubmitting(true)
    const success = await dispatch(grantInstantGroupLeave({
      group_id: Number(targetGroupId),
      leave_type_id: Number(instantLeaveTypeId),
      start_date: fmt(instantStartDate),
      end_date: fmt(instantEndDate),
      reason: instantReason
    }))
    setSubmitting(false)
    if (success) {
      setShowInstantLeaveModal(false)
      setInstantLeaveTypeId('')
      setInstantStartDate(null)
      setInstantEndDate(null)
      setInstantReason('')
      setTargetGroupId(null)
    }
  }

const handleOpenAllowancesModal = (employee) => {
    setSelectedAllowanceEmployee(employee)
    dispatch(getEmployeeAllowances(employee.id))
    dispatch(getAllowanceTypes())
    setNewAllowanceForm({ allowance_type_id: '', amount: '', is_recurring: true })
    setShowAllowancesModal(true)
  }

  const handleAssignAllowance = async (e) => {
    e.preventDefault()
    if (!newAllowanceForm.allowance_type_id || !newAllowanceForm.amount) {
      return toast.error('Please fill all fields')
    }
    const success = await dispatch(assignAllowanceToEmployee(selectedAllowanceEmployee.id, {
      allowance_type_id: Number(newAllowanceForm.allowance_type_id),
      amount: Number(newAllowanceForm.amount),
      is_recurring: Boolean(newAllowanceForm.is_recurring)
    }))
    if (success) {
      setNewAllowanceForm({ allowance_type_id: '', amount: '', is_recurring: true })
    }
  }

  const handleToggleAllowanceStatus = async (allowance) => {
    await dispatch(updateEmployeeAllowance(selectedAllowanceEmployee.id, allowance.id, {
      is_active: !allowance.is_active
    }))
  }

  const handleToggleRecurrenceStatus = async (allowance) => {
    await dispatch(updateEmployeeAllowance(selectedAllowanceEmployee.id, allowance.id, {
      is_recurring: !allowance.is_recurring
    }))
  }

  const handleDeleteAllowance = async (allowanceId) => {
    if (window.confirm('Are you sure you want to remove this allowance assignment?')) {
      await dispatch(deleteEmployeeAllowance(selectedAllowanceEmployee.id, allowanceId))
    }
  }

  const getRecurrenceBadge = (ea) => {
    if (ea.is_recurring) {
      return <span className='badge badge-blue' style={{ marginLeft: '8px', fontSize: '9px' }}>Recurring</span>;
    }
    const createdDate = new Date(ea.created_at);
    const today = new Date();
    const isExpired = today.getFullYear() > createdDate.getFullYear() || 
                     (today.getFullYear() === createdDate.getFullYear() && today.getMonth() > createdDate.getMonth());
    
    if (isExpired) {
      return <span className='badge badge-red' style={{ marginLeft: '8px', fontSize: '9px' }}>One-time (Expired)</span>;
    } else {
      return <span className='badge badge-amber' style={{ marginLeft: '8px', fontSize: '9px' }}>One-time</span>;
    }
  };

return (
    <DashboardLayout isNonScrollable={true}>
      <div className='topbar'>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className='topbar-title'>
            {activeTab === 'list' ? 'Employees' : activeTab === 'groups' ? 'Employee Groups' : 'Allowances Management'}
          </div>
          <span style={{
            background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)',
            borderRadius: '10px', padding: '2px 8px', fontSize: '9px', color: 'var(--violet2)',
            fontFamily: 'var(--font-head)', letterSpacing: '0.5px'
          }}>
            {employees.length} TOTAL
          </span>
        </div>
        <div className='flex-align-center gap-8'>
          {activeTab === 'list' ? (
            <button className='btn btn-gold btn-sm' onClick={() => { setShowForm(!showForm); setEditingEmployee(null); }}>
              {showForm ? 'Close' : '+ Add Employee'}
            </button>
          ) : activeTab === 'groups' ? (
            <button className='btn btn-gold btn-sm' onClick={() => setShowGroupModal(true)}>
              + Add Group
            </button>
          ) : null}
        </div>
      </div>

      <div className='page-content page-content-viewport-locked'>
        {}
        <div className='stats-grid mb-20'>
          <KpiCard
            icon={<Users size={18} color="#A78BFA" />}
            label="Total Employees"
            value={employees.length}
            accentColor="#7C3AED"
            sub={`${employees.filter(e => e.is_active !== false).length} active currently`}
          />
          <KpiCard
            icon={<TrendingUp size={18} color="#34D399" />}
            label="Active Employees"
            value={employees.filter(e => e.is_active !== false).length}
            accentColor="#10B981"
            sub="Currently employed"
          />
          <KpiCard
            icon={<UserX size={18} color="#F87171" />}
            label="Terminated"
            value={employees.filter(e => e.is_active === false).length}
            accentColor="#EF4444"
            sub="No longer active"
          />
          <KpiCard
            icon={<Building2 size={18} color="#60A5FA" />}
            label="Departments"
            value={[...new Set(employees.map(e => e.department).filter(Boolean))].length}
            accentColor="#3B82F6"
            sub="Across all branches"
          />
        </div>

        <div className='leave-tab-container mb-20'>
          <button
            onClick={() => { setActiveTab('list'); setShowForm(false); setEditingEmployee(null); }}
            className={`btn ${activeTab === 'list' ? 'btn-gold' : 'btn-outline'}`}
          >
            <Users size={14} /> Employees List
          </button>
          <button
            onClick={() => setActiveTab('groups')}
            className={`btn ${activeTab === 'groups' ? 'btn-gold' : 'btn-outline'}`}
          >
            <Users size={14} /> Employee Groups
          </button>
          <button
            onClick={() => setActiveTab('allowances')}
            className={`btn ${activeTab === 'allowances' ? 'btn-gold' : 'btn-outline'}`}
          >
            <Coins size={14} /> Allowances
          </button>
        </div>

        <div className='employee-workspace-scroll'>
          {}
          {showForm && (
            <div className='card mb-20'>
              <div className='card-header flex-align-center-gap-8' style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div className='card-title'>Add Employee</div>
                <div className="btn-group" style={{ display: 'flex', background: 'var(--bg3)', borderRadius: 'var(--radius-sm)', padding: '2px' }}>
                  <button
                    type="button"
                    className={`btn btn-xs ${formTab === 'account' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}
                    onClick={() => setFormTab('account')}
                  >
                    1. Account
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${formTab === 'personal' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}
                    onClick={() => setFormTab('personal')}
                  >
                    2. Personal
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${formTab === 'work_bank' ? 'btn-gold' : 'btn-outline'}`}
                    style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}
                    onClick={() => setFormTab('work_bank')}
                  >
                    3. Work & Bank
                  </button>
                </div>
              </div>
              <form onSubmit={handleCreate} className='p-24'>
                {error && <div className='alert alert-error mb-16 salaries-grid-full-width'>{error}</div>}

                {}
                {formTab === 'account' && (
                  <div className='grid-2 mb-20'>
                    <div className='input-group'>
                      <label className='input-label'>Login Name</label>
                      <input className='input' name='name' value={form.name} onChange={handleChange} required />
                      <span className='input-hint text-muted'>Full username of the user</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Login Email</label>
                      <input className='input' name='email' type='email' value={form.email} onChange={handleChange} required />
                      <span className='input-hint text-muted'>Used to log in to their personal portal</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Temporary Password</label>
                      <div className='input-icon-wrap'>
                        <input
                          className='input input-with-icon'
                          name='password'
                          type={showPassword ? 'text' : 'password'}
                          value={form.password}
                          onChange={handleChange}
                          placeholder='••••••••'
                          required
                        />
                        <button
                          type='button'
                          className='input-icon-btn'
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='icon-16'>
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='icon-16'>
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {passwordError ? <span className='input-hint text-red'>{passwordError}</span> : <span className='input-hint text-muted'>Must be at least 8 characters long</span>}
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>System Role</label>
                      <select className='input' name='role' value={form.role} onChange={handleChange}>
                        <option value='EMPLOYEE'>Employee</option>
                        <option value='HR'>HR (Branch Admin)</option>
                        <option value='DEPARTMENT_HEAD'>Department Head</option>
                      </select>
                      <span className='input-hint text-muted'>Defines system access permissions</span>
                    </div>
                  </div>
                )}
 
                {}
                {formTab === 'personal' && (
                  <div className='grid-2 mb-20'>
                    <div className='input-group'>
                      <label className='input-label'>First Name</label>
                      <input className='input' name='first_name' value={form.first_name} onChange={handleChange} required />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Last Name</label>
                      <input className='input' name='last_name' value={form.last_name} onChange={handleChange} required />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Phone</label>
                      <input className='input' name='phone' value={form.phone} onChange={handleChange} />
                      {phoneError ? <span className='input-hint text-red'>{phoneError}</span> : <span className='input-hint text-muted'>10-digit mobile number</span>}
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Join Date</label>
                      <div className='date-picker-wrapper'>
                        {dateType === 'AD' ? (
                          <DatePicker
                            selected={form.join_date}
                            onChange={handleDateChange}
                            className='input'
                            placeholderText='Select join date'
                            dateFormat='yyyy-MM-dd'
                            required
                          />
                        ) : (
                          <NepaliDatePicker
                            selected={form.join_date}
                            onChange={handleDateChange}
                            placeholderText='Select join date'
                            required
                          />
                        )}
                        {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                      </div>
                      <span className='input-hint text-muted'>Official date of onboarding</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Date of Birth</label>
                      <div className='date-picker-wrapper'>
                        {dateType === 'AD' ? (
                          <DatePicker
                            selected={form.date_of_birth}
                            onChange={(date) => setForm({ ...form, date_of_birth: date })}
                            className='input'
                            placeholderText='Select date of birth'
                            dateFormat='yyyy-MM-dd'
                            maxDate={new Date()}
                            showYearDropdown
                            showMonthDropdown
                            dropdownMode='select'
                            yearDropdownItemNumber={100}
                            scrollableYearDropdown
                          />
                        ) : (
                          <NepaliDatePicker
                            selected={form.date_of_birth}
                            onChange={(date) => setForm({ ...form, date_of_birth: date })}
                            placeholderText='Select date of birth'
                            maxDate={new Date()}
                          />
                        )}
                        {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                      </div>
                      <span className='input-hint text-muted'>Employee's date of birth</span>
                    </div>
                  </div>
                )}

                {/* STEP 3: Work & Bank Details */}
                {formTab === 'work_bank' && (
                  <div className='grid-2 mb-20'>
                    <div className='input-group'>
                      <label className='input-label'>Branch</label>
                      <select className='input' name='branch_id' value={form.branch_id} onChange={handleChange} required>
                        <option value=''>Select Branch</option>
                        {structure.map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Department</label>
                      <select className='input' name='department_id' value={form.department_id} onChange={handleChange} required disabled={!form.branch_id}>
                        <option value=''>Select Department</option>
                        {structure.find(b => b.id === Number(form.branch_id))?.departments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Position</label>
                      <input className='input' name='position' value={form.position} onChange={handleChange} required />
                      <span className='input-hint text-muted'>Job title or role name</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Basic Salary</label>
                      <input className='input' name='basic_salary' type='number' value={form.basic_salary} onChange={handleChange} required />
                      <span className='input-hint text-muted'>Base monthly salary in NRs</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Assign Shift</label>
                      <select className='input' name='shift_id' value={form.shift_id} onChange={handleChange}>
                        <option value=''>Global / Default Settings</option>
                        {shifts.map(shift => (
                          <option key={shift.id} value={shift.id}>{shift.name} ({shift.start_time} - {shift.end_time})</option>
                        ))}
                      </select>
                      <span className='input-hint text-muted'>Predefined work hours policy</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Custom Clock-In (HH:MM)</label>
                      <input
                        type='time'
                        className='input'
                        name='custom_clock_in'
                        value={form.custom_clock_in}
                        onChange={handleChange}
                        disabled={!!form.shift_id}
                      />
                      <span className='input-hint text-muted'>Use only if overriding shift rules</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Custom Clock-Out (HH:MM)</label>
                      <input
                        type='time'
                        className='input'
                        name='custom_clock_out'
                        value={form.custom_clock_out}
                        onChange={handleChange}
                        disabled={!!form.shift_id}
                      />
                      <span className='input-hint text-muted'>Use only if overriding shift rules</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Contract Type</label>
                      <select className='input' name='contract_type' value={form.contract_type} onChange={handleChange} required>
                        <option value=''>Select Contract Type</option>
                        <option value='Permanent'>Permanent</option>
                        <option value='Contractor'>Contractor</option>
                        <option value='Part-Time'>Part-Time</option>
                        <option value='Intern'>Intern</option>
                      </select>
                      <span className='input-hint text-muted'>Nature of employment</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Bank Name</label>
                      <input className='input' name='bank_name' value={form.bank_name} onChange={handleChange} />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Bank Account</label>
                      <input className='input' name='bank_account' value={form.bank_account} onChange={handleChange} />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>SSF Number</label>
                      <input className='input' name='ssf_number' value={form.ssf_number} onChange={handleChange} placeholder='e.g. 100000000000' />
                      <span className='input-hint text-muted'>If empty, 1% SST applies. For PF, configure it as a custom deduction in their profile.</span>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>CIT Number</label>
                      <input className='input' name='cit_number' value={form.cit_number} onChange={handleChange} placeholder='e.g. 900000000000' />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>CIT Monthly Contribution (NRs)</label>
                      <input className='input' name='cit_contribution_amount' type='number' value={form.cit_contribution_amount} onChange={handleChange} placeholder='e.g. 5000' />
                    </div>
                    <div className='input-group salaries-grid-full-width flex-align-center gap-10 mt-10' style={{ display: 'flex', alignItems: 'center', gridColumn: 'span 2' }}>
                      <input 
                        type="checkbox" 
                        id="create_voluntary_pf" 
                        name="voluntary_pf" 
                        checked={form.voluntary_pf} 
                        onChange={(e) => setForm(prev => ({ ...prev, voluntary_pf: e.target.checked }))} 
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <label htmlFor="create_voluntary_pf" style={{ fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: '#fff' }}>
                        Voluntarily Enroll in Provident Fund (PF) (Deducts 10% from basic salary)
                      </label>
                    </div>
                    <div className='input-group' style={{ gridColumn: 'span 2' }}>
                      <label className='input-label'>Contract Document</label>
                      <input
                        id="file-input-contract"
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={handleContractUpload}
                        className='display-none'
                      />
                      {form.contract_document ? (
                        <div className="document-upload-card">
                          <div className="document-upload-card-content">
                            <span className="document-upload-card-title">Contract Attached</span>
                            <span className="document-upload-card-sub">Uploaded successfully</span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs document-upload-card-remove"
                            onClick={() => setForm(prev => ({ ...prev, contract_document: '' }))}
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => document.getElementById('file-input-contract')?.click()}
                          className="document-dropzone"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="icon-16">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                          </svg>
                          <span className="document-dropzone-title">Click to upload contract</span>
                          <span className="document-dropzone-sub">Max size 2MB</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Footer / Step Actions */}
                <div className='flex-align-end gap-8 border-top-1 pt-16' style={{ justifyContent: 'flex-end' }}>
                  <button type='button' className='btn btn-outline btn-sm' onClick={() => { setShowForm(false); setFormTab('account'); }}>Cancel</button>
                  {formTab !== 'account' && (
                    <button type='button' className='btn btn-outline btn-sm' onClick={() => {
                      if (formTab === 'personal') setFormTab('account');
                      if (formTab === 'work_bank') setFormTab('personal');
                    }}>Back</button>
                  )}
                  {formTab !== 'work_bank' ? (
                    <button type='button' className='btn btn-gold btn-sm' onClick={() => {
                      if (formTab === 'account') setFormTab('personal');
                      else if (formTab === 'personal') setFormTab('work_bank');
                    }}>Next</button>
                  ) : (
                    <button type='submit' className='btn btn-gold btn-sm'>Create</button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* Redundant inline edit form removed */}

          {activeTab === 'list' ? (
            <div className='card'>
              <div className='card-header'>
                <div className='card-title'>Employee List</div>
                {loading && <span className='badge badge-amber'>Loading</span>}
              </div>
              <div className='table-wrap'>
                <table>
                  <thead>
                    <tr>
                      <th onClick={() => handleSort('name')} className='th-sortable'>
                        Name <span className="sort-indicator">{sortField === 'name' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleSort('branch')} className='th-sortable'>
                        Branch <span className="sort-indicator">{sortField === 'branch' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleSort('department')} className='th-sortable'>
                        Department <span className="sort-indicator">{sortField === 'department' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleSort('position')} className='th-sortable'>
                        Position <span className="sort-indicator">{sortField === 'position' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleSort('basic_salary')} className='th-sortable'>
                        Basic Salary <span className="sort-indicator">{sortField === 'basic_salary' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleSort('status')} className='th-sortable'>
                        Status <span className="sort-indicator">{sortField === 'status' ? (sortDirection === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th>Contract</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getSortedEmployees().map((e) => (
                      <tr key={e.id}>
                        <td>
                          <div className="flex-align-center-gap-8">
                            <div className={`attn-avatar ${e.profile_picture ? 'user-avatar' : 'bg-avatar-gray'}`}>
                              {e.profile_picture ? (
                                <img src={e.profile_picture} alt="Profile" className="user-avatar-img" />
                              ) : (
                                e.first_name.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div>
                              <Link to={`/employees/${e.id}`} className="text-semibold text-xs text-main employee-name-link" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                                {e.first_name} {e.last_name}
                              </Link>
                              <div className="text-xxs text-muted">{e.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{e.branch || <span className="text-muted">—</span>}</td>
                        <td>{e.department}</td>
                        <td>{e.position}</td>
                        <td>{e.basic_salary}</td>
                        <td>
                          <span className={`badge ${e.is_active ? 'badge-green' : 'badge-red'}`}>
                            {e.is_active ? 'Active' : 'Terminated'}
                          </span>
                        </td>
                        <td>
                          <div className="attn-filter-group">
                            <span>{e.contract_type || <span className="text-muted">—</span>}</span>
                            {e.contract_document && (
                              <button
                                type="button"
                                className="contract-badge"
                                onClick={() => setActiveContractDoc(e.contract_document)}
                                title="View Contract Document"
                              >
                                📄 View
                              </button>
                            )}
                          </div>
                        </td>
                        <td className='salaries-table-actions-cell' style={{ overflow: 'visible' }}>
                          <style>{`
                            .relative-actions-container {
                              position: relative;
                              display: inline-block;
                            }
                            .actions-dropdown-card {
                              position: absolute;
                              right: 0;
                              top: calc(100% + 6px);
                              width: 220px;
                              background: var(--bg2) !important;
                              border: 1px solid var(--border) !important;
                              border-radius: 12px;
                              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.4);
                              z-index: 999;
                              overflow: hidden;
                              text-align: left;
                            }
                            .dropdown-item-btn {
                              width: 100%;
                              display: flex;
                              align-items: center;
                              gap: 10px;
                              padding: 8px 12px;
                              background: none;
                              border: none;
                              text-align: left;
                              cursor: pointer;
                              transition: background 0.15s ease;
                            }
                            .dropdown-item-btn:hover {
                              background: rgba(124, 58, 237, 0.1) !important;
                            }
                            .dropdown-item-btn:disabled {
                              cursor: not-allowed;
                              opacity: 0.5;
                            }
                            .dropdown-item-btn-danger {
                              width: 100%;
                              display: flex;
                              align-items: center;
                              gap: 10px;
                              padding: 8px 12px;
                              background: none;
                              border: none;
                              text-align: left;
                              cursor: pointer;
                              transition: background 0.15s ease;
                            }
                            .dropdown-item-btn-danger:hover {
                              background: rgba(239, 68, 68, 0.1) !important;
                            }
                            .dropdown-item-btn-danger:disabled {
                              cursor: not-allowed;
                              opacity: 0.5;
                            }
                          `}</style>
                          <div className="relative-actions-container">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm flex-align-center gap-4"
                              style={{
                                padding: '4px 12px',
                                borderRadius: '20px',
                                borderColor: activeMenuId === e.id ? 'var(--violet2)' : 'rgba(124,58,237,0.3)',
                                background: activeMenuId === e.id ? 'rgba(124,58,237,0.1)' : 'transparent',
                                color: activeMenuId === e.id ? 'var(--violet2)' : 'var(--text)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '11px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                              }}
                              onClick={(event) => {
                                event.stopPropagation();
                                setActiveMenuId(activeMenuId === e.id ? null : e.id);
                              }}
                            >
                              <span>Manage</span>
                              <ChevronDown size={12} style={{
                                transform: activeMenuId === e.id ? 'rotate(180deg)' : 'none',
                                transition: 'transform 0.2s ease'
                              }} />
                            </button>

                            {activeMenuId === e.id && (
                              <div className="actions-dropdown-card" onClick={(event) => event.stopPropagation()}>
                                <div style={{
                                  padding: '8px 12px',
                                  borderBottom: '1px solid var(--border)',
                                  fontSize: '9px',
                                  fontWeight: '700',
                                  color: 'var(--violet2)',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.5px'
                                }}>
                                  Employee Controls
                                </div>
                                <div style={{ padding: '4px' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigate(`/employees/${e.id}`, { state: { tab: 'personal' } });
                                      setActiveMenuId(null);
                                    }}
                                    className="dropdown-item-btn"
                                  >
                                    <div style={{
                                      background: 'rgba(59, 130, 246, 0.15)',
                                      color: '#3B82F6',
                                      borderRadius: '6px',
                                      padding: '6px',
                                      display: 'flex'
                                    }}>
                                      <Pencil size={12} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text)' }}>Edit Profile</span>
                                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Modify contract & details</span>
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleOpenAllowancesModal(e);
                                      setActiveMenuId(null);
                                    }}
                                    disabled={!e.is_active}
                                    className="dropdown-item-btn"
                                  >
                                    <div style={{
                                      background: 'rgba(245, 158, 11, 0.15)',
                                      color: '#F59E0B',
                                      borderRadius: '6px',
                                      padding: '6px',
                                      display: 'flex'
                                    }}>
                                      <Coins size={12} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text)' }}>Manage Allowances</span>
                                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Add or edit allowances</span>
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigate(`/employees/${e.id}`, { state: { tab: 'terminate' } });
                                      setActiveMenuId(null);
                                    }}
                                    disabled={!e.is_active}
                                    className="dropdown-item-btn-danger"
                                  >
                                    <div style={{
                                      background: 'rgba(239, 68, 68, 0.15)',
                                      color: '#EF4444',
                                      borderRadius: '6px',
                                      padding: '6px',
                                      display: 'flex'
                                    }}>
                                      <Trash2 size={12} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text)' }}>Terminate</span>
                                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Deactivate employment</span>
                                    </div>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {employees.length === 0 && (
                      <tr>
                        <td colSpan='8' className='p-12 text-muted'>No employees yet</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'groups' ? (
            <div className='groups-container'>
              <div className='card mb-20 p-16 bg-violet-dim flex-align-center gap-12' style={{ border: '1px solid rgba(139, 92, 246, 0.15)', borderRadius: 'var(--radius-sm)', marginBottom: '20px' }}>
                <ShieldAlert size={18} className='text-violet' style={{ flexShrink: 0 }} />
                <div>
                  <h4 className='font-bold text-main text-xs'>Simplify Management with Groups</h4>
                  <p className='text-muted font-normal' style={{ fontSize: '11px', marginTop: '2px', lineHeight: 1.4 }}>
                    Groups let you bundle employees (like shift crews, branches, or department divisions) together. You can assign shifts, allocate leaves, or grant instant leaves to everyone in the group at once.
                  </p>
                </div>
              </div>
              <div className='grid-2'>
                {/* Left Column: Groups List */}
                <div className='card'>
                  <div className='card-header'>
                    <div className='card-title'>All Groups</div>
                  </div>
                  <div className='p-20 leave-group-grid'>
                    {groups.map((g) => (
                      <div
                        key={g.id}
                        className={`leave-group-card ${selectedGroupId === g.id ? 'active' : ''}`}
                        onClick={() => { setSelectedGroupId(g.id); setSelectedEmpIds([]); setFilterBranchId(''); setFilterDeptId(''); }}
                        style={{ cursor: 'pointer', padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg2)', display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', marginBottom: '16px' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className='font-bold text-main'>{g.name}</span>
                          <button
                            type='button'
                            className='btn btn-danger btn-xs icon-btn btn-remove-red'
                            onClick={(e) => { e.stopPropagation(); handleDeleteGroupClick(g.id); }}
                            title='Delete Group'
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <p className='text-muted text-xs'>{g.description || 'No description'}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                          <span className='badge badge-blue'>{g.member_count} Members</span>
                          {g.shift ? (
                            <span className='badge badge-green' title={`Hours: ${g.shift.start_time} - ${g.shift.end_time}`}>
                              {g.shift.name}
                            </span>
                          ) : (
                            <span className='badge badge-amber'>Global Settings</span>
                          )}
                          <span className='text-xxs text-muted'>By: {g.creator_name || 'System'}</span>
                        </div>

                        {/* Action buttons */}
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            type='button'
                            className='btn btn-outline btn-xs'
                            onClick={() => { setTargetGroupId(g.id); setSelectedShiftId(g.shift_id ? String(g.shift_id) : ''); setShowAssignShiftModal(true); }}
                          >
                            📅 Assign Shift
                          </button>
                          <button
                            type='button'
                            className='btn btn-outline btn-xs'
                            onClick={() => { setTargetGroupId(g.id); setSelectedLeaveTypeId(''); setAllocatedDays(''); setShowAllocateLeavesModal(true); }}
                          >
                            🎁 Allocate Leaves
                          </button>
                          <button
                            type='button'
                            className='btn btn-outline btn-xs'
                            onClick={() => { setTargetGroupId(g.id); setInstantLeaveTypeId(''); setInstantStartDate(null); setInstantEndDate(null); setInstantReason(''); setShowInstantLeaveModal(true); }}
                          >
                            ⚡ Instant Leave
                          </button>
                        </div>
                      </div>
                    ))}
                    {groups.length === 0 && (
                      <p className='text-muted text-center p-20'>No employee groups created yet. Click "+ Add Group" to create one.</p>
                    )}
                  </div>
                </div>

                {/* Right Column: Manage Members */}
                <div className='card'>
                  {selectedGroupId ? (
                    (() => {
                      const activeGroup = groups.find(g => g.id === selectedGroupId)
                      if (!activeGroup) return <p className='p-20 text-muted'>Group not found</p>

                      const nonGroupEmployees = employees.filter(emp => {
                        const activeStatus = emp.is_active !== false
                        const notInGroup = !activeGroup.members.some(m => m.id === emp.id)
                        const matchBranch = filterBranchId ? emp.branch_id === Number(filterBranchId) : true
                        const matchDept = filterDeptId ? emp.department_id === Number(filterDeptId) : true
                        return activeStatus && notInGroup && matchBranch && matchDept
                      })

                      const filteredEmployees = nonGroupEmployees.filter(emp => {
                        const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase()
                        const dept = (emp.department || '').toLowerCase()
                        const pos = (emp.position || '').toLowerCase()
                        const q = searchTerm.toLowerCase()
                        return fullName.includes(q) || dept.includes(q) || pos.includes(q)
                      })

                      return (
                        <>
                          <div className='card-header flex-between-center'>
                            <div className='card-title'>Group: {activeGroup.name}</div>
                            <span className='badge badge-gold'>{activeGroup.members.length} Members</span>
                          </div>
                          
                          <div className='p-20'>
                            {/* Add Members UI */}
                            <form onSubmit={handleAddMembersSubmit} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '20px', marginBottom: '20px' }}>
                              <h4 className='text-xs font-semibold text-main mb-10'>Add Members to Group</h4>
                              
                              <div className='grid-2 mb-12'>
                                <div className='input-group'>
                                  <label className='input-label'>Filter Branch</label>
                                  <select 
                                    className='input' 
                                    value={filterBranchId} 
                                    onChange={(e) => {
                                      setFilterBranchId(e.target.value)
                                      setFilterDeptId('')
                                    }}
                                  >
                                    <option value=''>All Branches</option>
                                    {structure.map(b => (
                                      <option key={b.id} value={b.id}>{b.name}</option>
                                    ))}
                                  </select>
                                </div>
                                <div className='input-group'>
                                  <label className='input-label'>Filter Department</label>
                                  <select 
                                    className='input' 
                                    value={filterDeptId} 
                                    onChange={(e) => setFilterDeptId(e.target.value)}
                                    disabled={!filterBranchId}
                                  >
                                    <option value=''>All Departments</option>
                                    {structure.find(b => b.id === Number(filterBranchId))?.departments.map(d => (
                                      <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              <div className='flex-align-center gap-8 mb-12'>
                                <div className='input-icon-wrap w-full'>
                                  <input
                                    type='text'
                                    placeholder='Search employee name, department...'
                                    className='input input-with-icon'
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                  />
                                  <span className='input-icon-left'><Search size={14} /></span>
                                </div>
                              </div>

                              <div className='flex-align-center flex-between-center mb-8'>
                                <span className='text-xxs font-bold text-muted uppercase tracking-wider'>Matching Employees ({filteredEmployees.length})</span>
                                {filteredEmployees.length > 0 && (
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', userSelect: 'none' }} className='text-xs text-main font-semibold'>
                                    <input
                                      type='checkbox'
                                      checked={filteredEmployees.every(emp => selectedEmpIds.includes(emp.id))}
                                      onChange={() => {
                                        const allSel = filteredEmployees.every(emp => selectedEmpIds.includes(emp.id))
                                        if (allSel) {
                                          setSelectedEmpIds(prev => prev.filter(id => !filteredEmployees.some(emp => emp.id === id)))
                                        } else {
                                          const ids = filteredEmployees.map(emp => emp.id)
                                          setSelectedEmpIds(prev => [...new Set([...prev, ...ids])])
                                        }
                                      }}
                                    />
                                    Select All
                                  </label>
                                )}
                              </div>

                              <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px', background: 'var(--bg3)', marginBottom: '12px' }}>
                                {filteredEmployees.map(emp => {
                                  const isChecked = selectedEmpIds.includes(emp.id)
                                  const initials = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase()
                                  return (
                                    <div 
                                      key={emp.id}
                                      onClick={() => {
                                        if (isChecked) {
                                          setSelectedEmpIds(selectedEmpIds.filter(id => id !== emp.id))
                                        } else {
                                          setSelectedEmpIds([...selectedEmpIds, emp.id])
                                        }
                                      }}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        padding: '6px 8px',
                                        borderRadius: 'var(--radius-sm)',
                                        background: isChecked ? 'rgba(124, 58, 237, 0.15)' : 'var(--bg2)',
                                        border: isChecked ? '1px solid var(--violet2)' : '1px solid var(--border)',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                      }}
                                    >
                                      <input
                                        type='checkbox'
                                        checked={isChecked}
                                        onChange={() => {}}
                                        style={{ pointerEvents: 'none' }}
                                      />
                                      <div className='user-avatar' style={{ width: '24px', height: '24px', fontSize: '9px', background: isChecked ? 'linear-gradient(135deg, var(--violet), var(--violet2))' : 'linear-gradient(135deg, var(--surface2), var(--surface))' }}>
                                        {initials}
                                      </div>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                                        <span className='text-xs font-semibold text-main' style={{ color: isChecked ? 'var(--text)' : 'var(--text2)' }}>
                                          {emp.first_name} {emp.last_name}
                                        </span>
                                        <span className='text-xxs text-muted' style={{ fontSize: '9px' }}>
                                          {emp.position} • {emp.department}
                                        </span>
                                      </div>
                                    </div>
                                  )
                                })}
                                {filteredEmployees.length === 0 && (
                                  <p className='text-muted text-center text-xs p-10'>No matching employees to add</p>
                                )}
                              </div>

                              <button type='submit' className='btn btn-gold btn-sm w-full' disabled={selectedEmpIds.length === 0 || submitting}>
                                <Plus size={14} /> Add Selected to Group ({selectedEmpIds.length})
                              </button>
                            </form>

                            {/* Existing Members list */}
                            <h4 className='text-xs font-semibold text-main mb-10'>Current Members ({activeGroup.members.length})</h4>
                            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                              <table className='w-full'>
                                <thead>
                                  <tr>
                                    <th className='text-left text-xxs font-bold text-muted uppercase tracking-wider pb-6'>Name</th>
                                    <th className='text-left text-xxs font-bold text-muted uppercase tracking-wider pb-6'>Department</th>
                                    <th className='text-right text-xxs font-bold text-muted uppercase tracking-wider pb-6'>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {activeGroup.members.map(m => (
                                    <tr key={m.id}>
                                      <td className='text-xs text-main py-8'>{m.name}</td>
                                      <td className='text-xs text-muted py-8'>{m.department}</td>
                                      <td className='text-right py-8'>
                                        <button
                                          type='button'
                                          className='btn btn-danger btn-xs btn-remove-red'
                                          onClick={() => handleRemoveMemberClick(selectedGroupId, m.id)}
                                          title='Remove Member'
                                        >
                                          Remove
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                  {activeGroup.members.length === 0 && (
                                    <tr>
                                      <td colSpan='3' className='text-muted text-center py-10 text-xs'>No members in group yet</td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </>
                      )
                    })()
                  ) : (
                    <div className='p-40 text-center text-muted'>
                      <Users size={48} style={{ margin: '0 auto 16px', color: 'var(--text-muted)' }} />
                      <p className='text-sm'>Select a group from the list to view its members and manage group settings.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
          {activeTab === 'allowances' && (
            <Allowances embed={true} />
          )}
        </div>
      </div>

      {activeContractDoc && (
        <div className="contract-modal-overlay" onClick={() => setActiveContractDoc(null)}>
          <div className="contract-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Employee Contract Document</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setActiveContractDoc(null)}>×</button>
            </div>
            <div className="contract-modal-body">
              {activeContractDoc.startsWith('data:application/pdf') ? (
                <iframe src={activeContractDoc} title="Contract PDF" className="contract-iframe" />
              ) : (
                <img src={activeContractDoc} alt="Contract Document" className="contract-preview-img" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Group Modal */}
      {showGroupModal && (
        <div className="contract-modal-overlay" onClick={() => setShowGroupModal(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Create Employee Group</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setShowGroupModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateGroupSubmit}>
              <div className="contract-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className='input-group'>
                  <label className='input-label'>Group Name</label>
                  <input
                    type="text"
                    value={groupForm.name}
                    onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                    className='input w-full'
                    placeholder='e.g. Morning Crew, Tech Support'
                    required
                  />
                </div>
                <div className='input-group'>
                  <label className='input-label'>Description</label>
                  <textarea
                    value={groupForm.description || ''}
                    onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                    className='input w-full'
                    style={{ height: '50px', resize: 'none' }}
                    placeholder='Brief description of this group...'
                  />
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', marginTop: '10px' }}>
                  <h4 className='text-xs font-semibold text-main mb-8'>Select Employees to Add</h4>
                  
                  <div className='grid-2 mb-10'>
                    <div className='input-group'>
                      <label className='input-label'>Filter Branch</label>
                      <select 
                        className='input' 
                        value={createFilterBranchId} 
                        onChange={(e) => {
                          setCreateFilterBranchId(e.target.value)
                          setCreateFilterDeptId('')
                        }}
                      >
                        <option value=''>All Branches</option>
                        {structure.map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Filter Department</label>
                      <select 
                        className='input' 
                        value={createFilterDeptId} 
                        onChange={(e) => setCreateFilterDeptId(e.target.value)}
                        disabled={!createFilterBranchId}
                      >
                        <option value=''>All Departments</option>
                        {structure.find(b => b.id === Number(createFilterBranchId))?.departments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className='input-group mb-10'>
                    <input
                      type='text'
                      placeholder='Search employee name...'
                      className='input'
                      value={createSearchTerm}
                      onChange={(e) => setCreateSearchTerm(e.target.value)}
                    />
                  </div>

                  {(() => {
                    const createNonGroupEmployees = employees.filter(emp => {
                      const activeStatus = emp.is_active !== false
                      const matchBranch = createFilterBranchId ? emp.branch_id === Number(createFilterBranchId) : true
                      const matchDept = createFilterDeptId ? emp.department_id === Number(createFilterDeptId) : true
                      return activeStatus && matchBranch && matchDept
                    })
                    const createFilteredEmployees = createNonGroupEmployees.filter(emp => {
                      const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase()
                      const dept = (emp.department || '').toLowerCase()
                      const pos = (emp.position || '').toLowerCase()
                      const q = createSearchTerm.toLowerCase()
                      return fullName.includes(q) || dept.includes(q) || pos.includes(q)
                    })

                    return (
                      <>
                        <div className='flex-align-center flex-between-center mb-8'>
                          <span className='text-xxs font-bold text-muted uppercase tracking-wider'>Matching Employees ({createFilteredEmployees.length})</span>
                          {createFilteredEmployees.length > 0 && (
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', userSelect: 'none' }} className='text-xs text-main font-semibold'>
                              <input
                                type='checkbox'
                                checked={createFilteredEmployees.every(emp => createSelectedEmpIds.includes(emp.id))}
                                onChange={() => {
                                  const allSel = createFilteredEmployees.every(emp => createSelectedEmpIds.includes(emp.id))
                                  if (allSel) {
                                    setCreateSelectedEmpIds(prev => prev.filter(id => !createFilteredEmployees.some(emp => emp.id === id)))
                                  } else {
                                    const ids = createFilteredEmployees.map(emp => emp.id)
                                    setCreateSelectedEmpIds(prev => [...new Set([...prev, ...ids])])
                                  }
                                }}
                              />
                              Select All
                            </label>
                          )}
                        </div>

                        <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px', background: 'var(--bg3)', marginBottom: '8px' }}>
                          {createFilteredEmployees.map(emp => {
                            const isChecked = createSelectedEmpIds.includes(emp.id)
                            const initials = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase()
                            return (
                              <div 
                                key={emp.id}
                                onClick={() => {
                                  if (isChecked) {
                                    setCreateSelectedEmpIds(createSelectedEmpIds.filter(id => id !== emp.id))
                                  } else {
                                    setCreateSelectedEmpIds([...createSelectedEmpIds, emp.id])
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  padding: '6px 8px',
                                  borderRadius: 'var(--radius-sm)',
                                  background: isChecked ? 'rgba(124, 58, 237, 0.15)' : 'var(--bg2)',
                                  border: isChecked ? '1px solid var(--violet2)' : '1px solid var(--border)',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                <input
                                  type='checkbox'
                                  checked={isChecked}
                                  onChange={() => {}}
                                  style={{ pointerEvents: 'none' }}
                                />
                                <div className='user-avatar' style={{ width: '24px', height: '24px', fontSize: '9px', background: isChecked ? 'linear-gradient(135deg, var(--violet), var(--violet2))' : 'linear-gradient(135deg, var(--surface2), var(--surface))' }}>
                                  {initials}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                                  <span className='text-xs font-semibold text-main' style={{ color: isChecked ? 'var(--text)' : 'var(--text2)' }}>
                                    {emp.first_name} {emp.last_name}
                                  </span>
                                  <span className='text-xxs text-muted' style={{ fontSize: '9px' }}>
                                    {emp.position} • {emp.department}
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                          {createFilteredEmployees.length === 0 && (
                            <p className='text-muted text-center text-xs p-10'>No matching employees found</p>
                          )}
                        </div>
                      </>
                    )
                  })()}
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowGroupModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>Create Group ({createSelectedEmpIds.length} Selected)</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Shift to Group Modal */}
      {showAssignShiftModal && (
        <div className="contract-modal-overlay" onClick={() => setShowAssignShiftModal(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Assign Shift to Group: {groups.find(g => g.id === targetGroupId)?.name}</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setShowAssignShiftModal(false)}>×</button>
            </div>
            <form onSubmit={handleAssignShiftGroupSubmit}>
              <div className="contract-modal-body">
                <div className='input-group'>
                  <label className='input-label'>Select Shift</label>
                  <select
                    value={selectedShiftId}
                    onChange={(e) => setSelectedShiftId(e.target.value)}
                    className='input w-full settings-textarea-style'
                  >
                    <option value="">Global / Default Settings</option>
                    {[...shifts].sort((a, b) => {
                      if (a.id === Number(selectedShiftId)) return -1;
                      if (b.id === Number(selectedShiftId)) return 1;
                      return 0;
                    }).map(shift => (
                      <option key={shift.id} value={shift.id}>
                        {shift.name} ({shift.start_time} - {shift.end_time}){shift.id === Number(selectedShiftId) ? ' (Current)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAssignShiftModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>Assign Shift</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allocate Leaves to Group Modal */}
      {showAllocateLeavesModal && (
        <div className="contract-modal-overlay" onClick={() => setShowAllocateLeavesModal(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Allocate Leave Balance to Group: {groups.find(g => g.id === targetGroupId)?.name}</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setShowAllocateLeavesModal(false)}>×</button>
            </div>
            <form onSubmit={handleAllocateGroupLeavesSubmit}>
              <div className="contract-modal-body">
                <div className='input-group'>
                  <label className='input-label'>Select Leave Type</label>
                  <select
                    value={selectedLeaveTypeId}
                    onChange={(e) => setSelectedLeaveTypeId(e.target.value)}
                    className='input w-full settings-textarea-style'
                    required
                  >
                    <option value="">-- Choose Leave Type --</option>
                    {leaveTypes.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({(t.paid_type === 'FULL' || (!t.paid_type && t.is_paid)) ? 'Fully Paid' : t.paid_type === 'HALF' ? 'Half Paid' : 'Unpaid'})
                      </option>
                    ))}
                  </select>
                </div>
                <div className='input-group mt-16'>
                  <label className='input-label'>Year</label>
                  <input
                    type="number"
                    value={allocatedYear}
                    onChange={(e) => setAllocatedYear(Number(e.target.value))}
                    className='input w-full'
                    min="2000"
                    max="2100"
                    required
                  />
                </div>
                <div className='input-group mt-16'>
                  <label className='input-label'>Total Days Allocated</label>
                  <input
                    type="number"
                    value={allocatedDays}
                    onChange={(e) => setAllocatedDays(e.target.value)}
                    className='input w-full'
                    placeholder='e.g. 15'
                    required
                  />
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAllocateLeavesModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>Allocate</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grant Instant Leave to Group Modal */}
      {showInstantLeaveModal && (
        <div className="contract-modal-overlay" onClick={() => setShowInstantLeaveModal(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Grant Instant Leave to Group: {groups.find(g => g.id === targetGroupId)?.name}</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setShowInstantLeaveModal(false)}>×</button>
            </div>
            <form onSubmit={handleGrantInstantGroupLeaveSubmit}>
              <div className="contract-modal-body">
                <div className='input-group'>
                  <label className='input-label'>Select Leave Type</label>
                  <select
                    value={instantLeaveTypeId}
                    onChange={(e) => setInstantLeaveTypeId(e.target.value)}
                    className='input w-full settings-textarea-style'
                    required
                  >
                    <option value="">-- Choose Leave Type --</option>
                    {leaveTypes.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({(t.paid_type === 'FULL' || (!t.paid_type && t.is_paid)) ? 'Fully Paid' : t.paid_type === 'HALF' ? 'Half Paid' : 'Unpaid'})
                      </option>
                    ))}
                  </select>
                </div>
                <div className='shift-form-row mt-16'>
                  <div className='input-group'>
                    <label className='input-label'>Start Date</label>
                    <div className='date-picker-wrapper'>
                      {dateType === 'AD' ? (
                        <DatePicker
                          selected={instantStartDate}
                          onChange={setInstantStartDate}
                          className='input w-full'
                          placeholderText='Start Date'
                          dateFormat='yyyy-MM-dd'
                          required
                        />
                      ) : (
                        <NepaliDatePicker
                          selected={instantStartDate}
                          onChange={setInstantStartDate}
                          placeholderText='Start Date'
                          required
                        />
                      )}
                      {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                    </div>
                  </div>
                  <div className='input-group'>
                    <label className='input-label'>End Date</label>
                    <div className='date-picker-wrapper'>
                      {dateType === 'AD' ? (
                        <DatePicker
                          selected={instantEndDate}
                          onChange={setInstantEndDate}
                          minDate={instantStartDate}
                          className='input w-full'
                          placeholderText='End Date'
                          dateFormat='yyyy-MM-dd'
                          required
                        />
                      ) : (
                        <NepaliDatePicker
                          selected={instantEndDate}
                          onChange={setInstantEndDate}
                          minDate={instantStartDate}
                          placeholderText='End Date'
                          required
                        />
                      )}
                      {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                    </div>
                  </div>
                </div>
                <div className='input-group mt-16'>
                  <label className='input-label'>Reason</label>
                  <textarea
                    value={instantReason}
                    onChange={(e) => setInstantReason(e.target.value)}
                    className='input w-full'
                    style={{ height: '80px', resize: 'none' }}
                    placeholder='Reason for instant leave...'
                    required
                  />
                </div>
              </div>
              <div className="shift-modal-footer">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowInstantLeaveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>Grant Leave</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Redundant termination modal removed */}

      {/* Group Shift Overwrite Confirmation Modal */}
      <ConfirmationModal
        isOpen={showOverwriteModal}
        onClose={() => setShowOverwriteModal(false)}
        onConfirm={async () => {
          setSubmitting(true)
          const result = await dispatch(assignShiftToGroupAction(overwriteDetails.groupId, overwriteDetails.shiftId, true))
          setSubmitting(false)
          if (result && result.success) {
            setShowOverwriteModal(false)
            setShowAssignShiftModal(false)
            setSelectedShiftId('')
            setTargetGroupId(null)
            dispatch(getAllEmployees())
          }
        }}
        title="Overwrite Active Shift Assignments"
        message={overwriteDetails.message}
        confirmText="Overwrite Shifts"
        cancelText="Cancel"
        type="warning"
      />

      {/* Group Deletion Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteGroupModal}
        onClose={() => { setShowDeleteGroupModal(false); setGroupToDeleteId(null); }}
        onConfirm={async () => {
          if (groupToDeleteId) {
            await dispatch(deleteEmployeeGroup(groupToDeleteId))
            if (selectedGroupId === groupToDeleteId) {
              setSelectedGroupId(null)
            }
            setShowDeleteGroupModal(false)
            setGroupToDeleteId(null)
          }
        }}
        title="Delete Employee Group"
        message="Are you sure you want to delete this group? All members inside the group will be removed from the group, and group shift configurations will be cleared. This action cannot be undone."
        confirmText="Delete Group"
        cancelText="Cancel"
        type="danger"
      />

      {/* Manage Employee Allowances Modal */}
      {showAllowancesModal && selectedAllowanceEmployee && (
        <div className="contract-modal-overlay" onClick={() => setShowAllowancesModal(false)}>
          <div className="contract-modal shift-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="contract-modal-header">
              <h3>Manage Allowances: {selectedAllowanceEmployee.first_name} {selectedAllowanceEmployee.last_name}</h3>
              <button type="button" className="contract-modal-close-btn" onClick={() => setShowAllowancesModal(false)}>×</button>
            </div>
            
            <div className="contract-modal-body">
              {/* Existing Allowances */}
              <div className="mb-20">
                <h4 className="text-xs font-semibold text-main mb-10">Assigned Allowances</h4>
                {allowancesLoading ? (
                  <p className="text-muted text-xs">Loading allowances...</p>
                ) : employeeAllowances.length === 0 ? (
                  <p className="text-muted text-xs bg-muted-dim p-12 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                    No specific allowances assigned to this employee.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {employeeAllowances.map((ea) => (
                      <div
                        key={ea.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          background: 'var(--bg2)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <div>
                          <div className="text-xs font-semibold text-main flex-align-center gap-8">
                            <span>{ea.allowance_type?.name}</span>
                            {getRecurrenceBadge(ea)}
                          </div>
                          <div className="text-xxs text-muted mt-2">
                            {ea.allowance_type?.is_percentage ? 'Percentage based' : 'Fixed Amount'} • {ea.allowance_type?.is_taxable ? 'Flat Amount' : 'Fixed Amount'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <span className="text-xs font-bold text-main">
                            {ea.allowance_type?.is_percentage ? `${ea.amount}%` : `NRs ${Number(ea.amount).toLocaleString()}`}
                          </span>
                          
                          {/* Toggle Recurring status switch */}
                          <div className="premium-switch-container">
                            <label className="premium-switch">
                              <input
                                type="checkbox"
                                checked={ea.is_recurring}
                                onChange={() => handleToggleRecurrenceStatus(ea)}
                              />
                              <span className="premium-slider"></span>
                            </label>
                            <span 
                              className="premium-switch-label" 
                              style={{ color: ea.is_recurring ? 'var(--violet2)' : 'var(--text3)' }}
                            >
                              {ea.is_recurring ? 'Recurring' : 'One-time'}
                            </span>
                          </div>

                          <button
                            type="button"
                            className="btn btn-danger btn-xs icon-btn"
                            onClick={() => handleDeleteAllowance(ea.id)}
                            title="Remove assignment"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assign New Allowance Form */}
              <form onSubmit={handleAssignAllowance} style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                <h4 className="text-xs font-semibold text-main mb-12">Assign New Allowance</h4>
                <div className="grid-2 gap-12">
                  <div className="input-group">
                    <label className="input-label">Allowance Type</label>
                    <select
                      value={newAllowanceForm.allowance_type_id}
                      onChange={(e) => setNewAllowanceForm({ ...newAllowanceForm, allowance_type_id: e.target.value })}
                      className="input w-full"
                      required
                    >
                      <option value="">-- Select Type --</option>
                      {allowanceTypes
                        .filter(type => type.is_active && !type.is_deleted && !employeeAllowances.some(ea => ea.allowance_type_id === type.id))
                        .map(type => (
                           <option key={type.id} value={type.id}>
                             {type.name} ({type.is_percentage ? 'Percentage' : 'Fixed Amount'})
                           </option>
                        ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">
                      {newAllowanceForm.allowance_type_id && allowanceTypes.find(t => t.id === Number(newAllowanceForm.allowance_type_id))?.is_percentage
                        ? 'Percentage Value (%)'
                        : 'Amount (NRs)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="e.g. 2000 or 10"
                      value={newAllowanceForm.amount}
                      onChange={(e) => setNewAllowanceForm({ ...newAllowanceForm, amount: e.target.value })}
                      className="input w-full"
                      required
                    />
                  </div>
                </div>
                
                <div className="input-group mt-12">
                  <label className="input-label">Allowance Frequency</label>
                  <select
                    value={newAllowanceForm.is_recurring === false ? "false" : "true"}
                    onChange={(e) => setNewAllowanceForm({ ...newAllowanceForm, is_recurring: e.target.value === "true" })}
                    className="input w-full"
                  >
                    <option value="true">Recurring (every month)</option>
                    <option value="false">One-time (only for current month)</option>
                  </select>
                </div>

                <div className="mt-16 flex-align-end" style={{ justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>
                    Assign Allowance
                  </button>
                </div>
              </form>
            </div>
            
            <div className="confirm-modal-footer">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAllowancesModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}

export default Employees

