import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import DashboardLayout from '../components/layout/DashboardLayout'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'
import NepaliDate from 'nepali-date-converter'
import ConfirmationModal from '../components/ConfirmationModal'
import {
  getLeaveTypes, createLeaveType, deleteLeaveType,
  getLeaveGroups, createLeaveGroup, deleteLeaveGroup, addGroupMembers, removeGroupMember,
  getAllBalances, allocateToEmployee, allocateToGroup,
  getPublicHolidays, createPublicHoliday, deletePublicHoliday,
  grantInstantEmployeeLeave, grantInstantGroupLeave
} from '../api/leaveActions'
import { getActiveEmployees } from '../api/employeeActions'
import { formatDate } from '../utils/dateHelper'
import { Plus, Trash2, Users, Calendar, Settings, Globe, Search, UserCheck, Award, Zap, HeartPulse, Compass, Palmtree, Baby, Grid, List, CalendarDays, Sun, SunDim, CheckCircle, BarChart2 } from 'lucide-react'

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

function getLeaveTypeTheme(name) {
  const lowercase = (name || '').toLowerCase();
  if (lowercase.includes('sick')) {
    return {
      icon: <HeartPulse size={20} />,
      colorClass: 'sick-theme',
      gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(239, 68, 68, 0.02))',
      border: 'rgba(239, 68, 68, 0.25)',
      indicator: '#ef4444'
    };
  }
  if (lowercase.includes('casual')) {
    return {
      icon: <Compass size={20} />,
      colorClass: 'casual-theme',
      gradient: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(59, 130, 246, 0.02))',
      border: 'rgba(59, 130, 246, 0.25)',
      indicator: '#3b82f6'
    };
  }
  if (lowercase.includes('annual') || lowercase.includes('vacation')) {
    return {
      icon: <Palmtree size={20} />,
      colorClass: 'annual-theme',
      gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(16, 185, 129, 0.02))',
      border: 'rgba(16, 185, 129, 0.25)',
      indicator: '#10b981'
    };
  }
  if (lowercase.includes('maternity') || lowercase.includes('paternity') || lowercase.includes('parental')) {
    return {
      icon: <Baby size={20} />,
      colorClass: 'parental-theme',
      gradient: 'linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(139, 92, 246, 0.02))',
      border: 'rgba(139, 92, 246, 0.25)',
      indicator: '#8b5cf6'
    };
  }
  return {
    icon: <CalendarDays size={20} />,
    colorClass: 'default-theme',
    gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(245, 158, 11, 0.02))',
    border: 'rgba(245, 158, 11, 0.25)',
    indicator: 'var(--gold, #d4af37)'
  };
}

export default function LeaveManagement() {
  const dispatch = useDispatch()
  const { user } = useSelector(state => state.auth)
  const { leaveTypes, groups, allBalances, publicHolidays, loading } = useSelector(state => state.leaves)
  const { employees } = useSelector(state => state.employees)

  const [activeTab, setActiveTab] = useState(
    ['ADMIN', 'SUPER_ADMIN'].includes(user?.role) ? 'types' : 'instant'
  ) 
  const dateType = user?.date_format || 'AD'

const [typesViewMode, setTypesViewMode] = useState('grid') 
  const [holidaysViewMode, setHolidaysViewMode] = useState('grid') 

  const [confirmModalConfig, setConfirmModalConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    type: 'warning',
    onConfirm: null
  })

  const triggerConfirmation = (config) => {
    setConfirmModalConfig({
      ...config,
      isOpen: true
    })
  }

  const closeConfirmation = () => {
    setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))
  }

const [memberSortField, setMemberSortField] = useState(null)
  const [memberSortDir, setMemberSortDir] = useState(null)
  const [balanceSortField, setBalanceSortField] = useState(null)
  const [balanceSortDir, setBalanceSortDir] = useState(null)

  const [groupSortField, setGroupSortField] = useState(null)
  const [groupSortDir, setGroupSortDir] = useState(null)

  const [typeSortField, setTypeSortField] = useState(null)
  const [typeSortDir, setTypeSortDir] = useState(null)

  const [holidaySortField, setHolidaySortField] = useState(null)
  const [holidaySortDir, setHolidaySortDir] = useState(null)

  const handleBalanceSort = (field) => {
    const isDefaultAsc = ['employee', 'department', 'type'].includes(field)
    if (balanceSortField !== field) {
      setBalanceSortField(field)
      setBalanceSortDir(isDefaultAsc ? 'asc' : 'desc')
    } else {
      if (balanceSortDir === (isDefaultAsc ? 'asc' : 'desc')) {
        setBalanceSortDir(isDefaultAsc ? 'desc' : 'asc')
      } else {
        setBalanceSortField(null)
        setBalanceSortDir(null)
      }
    }
  }

  const getSortedBalances = () => {
    if (!balanceSortField || !balanceSortDir) return allBalances
    return [...allBalances].sort((a, b) => {
      let valA, valB
      if (balanceSortField === 'employee') {
        valA = (a.employee_name || '').toLowerCase()
        valB = (b.employee_name || '').toLowerCase()
        return balanceSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (balanceSortField === 'department') {
        valA = (a.department || '').toLowerCase()
        valB = (b.department || '').toLowerCase()
        return balanceSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (balanceSortField === 'type') {
        valA = (a.leave_type_name || '').toLowerCase()
        valB = (b.leave_type_name || '').toLowerCase()
        return balanceSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (balanceSortField === 'year') {
        valA = Number(a.year) || 0
        valB = Number(b.year) || 0
        return balanceSortDir === 'desc' ? valB - valA : valA - valB
      }
      if (balanceSortField === 'allocated') {
        valA = Number(a.total_allocated) || 0
        valB = Number(b.total_allocated) || 0
        return balanceSortDir === 'desc' ? valB - valA : valA - valB
      }
      if (balanceSortField === 'used') {
        valA = Number(a.used) || 0
        valB = Number(b.used) || 0
        return balanceSortDir === 'desc' ? valB - valA : valA - valB
      }
      if (balanceSortField === 'remaining') {
        valA = Number(a.remaining) || 0
        valB = Number(b.remaining) || 0
        return balanceSortDir === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  const handleGroupSort = (field) => {
    const isDefaultAsc = ['name', 'creator'].includes(field)
    if (groupSortField !== field) {
      setGroupSortField(field)
      setGroupSortDir(isDefaultAsc ? 'asc' : 'desc')
    } else {
      if (groupSortDir === (isDefaultAsc ? 'asc' : 'desc')) {
        setGroupSortDir(isDefaultAsc ? 'desc' : 'asc')
      } else {
        setGroupSortField(null)
        setGroupSortDir(null)
      }
    }
  }

  const getSortedGroups = () => {
    if (!groupSortField || !groupSortDir) return groups
    return [...groups].sort((a, b) => {
      let valA, valB
      if (groupSortField === 'name') {
        valA = (a.name || '').toLowerCase()
        valB = (b.name || '').toLowerCase()
        return groupSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (groupSortField === 'members') {
        valA = Number(a.member_count) || 0
        valB = Number(b.member_count) || 0
        return groupSortDir === 'desc' ? valB - valA : valA - valB
      }
      if (groupSortField === 'creator') {
        valA = (a.creator_name || '').toLowerCase()
        valB = (b.creator_name || '').toLowerCase()
        return groupSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      return 0
    })
  }

  const handleTypeSort = (field) => {
    const isDefaultAsc = ['name', 'description', 'type'].includes(field)
    if (typeSortField !== field) {
      setTypeSortField(field)
      setTypeSortDir(isDefaultAsc ? 'asc' : 'desc')
    } else {
      if (typeSortDir === (isDefaultAsc ? 'asc' : 'desc')) {
        setTypeSortDir(isDefaultAsc ? 'desc' : 'asc')
      } else {
        setTypeSortField(null)
        setTypeSortDir(null)
      }
    }
  }

  const getSortedTypes = () => {
    if (!typeSortField || !typeSortDir) return leaveTypes
    return [...leaveTypes].sort((a, b) => {
      let valA, valB
      if (typeSortField === 'name') {
        valA = (a.name || '').toLowerCase()
        valB = (b.name || '').toLowerCase()
        return typeSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (typeSortField === 'description') {
        valA = (a.description || '').toLowerCase()
        valB = (b.description || '').toLowerCase()
        return typeSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (typeSortField === 'type') {
        valA = a.is_paid ? 1 : 0
        valB = b.is_paid ? 1 : 0
        return typeSortDir === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  const handleHolidaySort = (field) => {
    const isDefaultAsc = ['name'].includes(field)
    if (holidaySortField !== field) {
      setHolidaySortField(field)
      setHolidaySortDir(isDefaultAsc ? 'asc' : 'desc')
    } else {
      if (holidaySortDir === (isDefaultAsc ? 'asc' : 'desc')) {
        setHolidaySortDir(isDefaultAsc ? 'desc' : 'asc')
      } else {
        setHolidaySortField(null)
        setHolidaySortDir(null)
      }
    }
  }

  const getSortedHolidays = () => {
    if (!holidaySortField || !holidaySortDir) return publicHolidays
    return [...publicHolidays].sort((a, b) => {
      let valA, valB
      if (holidaySortField === 'name') {
        valA = (a.name || '').toLowerCase()
        valB = (b.name || '').toLowerCase()
        return holidaySortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (holidaySortField === 'date') {
        valA = new Date(a.date).getTime()
        valB = new Date(b.date).getTime()
        return holidaySortDir === 'desc' ? valB - valA : valA - valB
      }
      return 0
    })
  }

  const handleMemberSort = (field) => {
    const isDefaultAsc = ['name', 'department'].includes(field)
    if (memberSortField !== field) {
      setMemberSortField(field)
      setMemberSortDir(isDefaultAsc ? 'asc' : 'desc')
    } else {
      if (memberSortDir === (isDefaultAsc ? 'asc' : 'desc')) {
        setMemberSortDir(isDefaultAsc ? 'desc' : 'asc')
      } else {
        setMemberSortField(null)
        setMemberSortDir(null)
      }
    }
  }

  const getSortedMembers = (members) => {
    if (!members) return []
    if (!memberSortField || !memberSortDir) return members
    return [...members].sort((a, b) => {
      let valA, valB
      if (memberSortField === 'name') {
        valA = (a.name || '').toLowerCase()
        valB = (b.name || '').toLowerCase()
        return memberSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      if (memberSortField === 'department') {
        valA = (a.department || '').toLowerCase()
        valB = (b.department || '').toLowerCase()
        return memberSortDir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB)
      }
      return 0
    })
  }

  const currentYear = user?.date_format === 'BS' ? new NepaliDate().getYear() : new Date().getFullYear()

const [typeForm, setTypeForm] = useState({ name: '', description: '', is_paid: true, paid_type: 'FULL' })
  const [groupForm, setGroupForm] = useState({ name: '', description: '', work_days: [0, 1, 2, 3, 4, 5] })
  const [holidayForm, setHolidayForm] = useState({ name: '', date: null })
  const [balanceForm, setBalanceForm] = useState({ employee_id: '', leave_type_id: '', year: currentYear, total_allocated: '' })
  const [groupBalanceForm, setGroupBalanceForm] = useState({ group_id: '', leave_type_id: '', year: currentYear, total_allocated: '' })
  const [instantEmployeeForm, setInstantEmployeeForm] = useState({ employee_id: '', leave_type_id: '', start_date: null, end_date: null, reason: '', duration_type: 'FULL_DAY', half_day_period: 'FIRST_HALF' })
  const [instantGroupForm, setInstantGroupForm] = useState({ group_id: '', leave_type_id: '', start_date: null, end_date: null, reason: '', duration_type: 'FULL_DAY', half_day_period: 'FIRST_HALF' })
  const [groupDayOffForm, setGroupDayOffForm] = useState({ name: '', start_date: null, end_date: null })

const [submitting, setSubmitting] = useState(false)

const [selectedGroupId, setSelectedGroupId] = useState(null)
  const [selectedEmpIds, setSelectedEmpIds] = useState([])
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    dispatch(getLeaveTypes())
    dispatch(getLeaveGroups())
    dispatch(getPublicHolidays(currentYear))
    dispatch(getAllBalances(currentYear))
    dispatch(getActiveEmployees())
  }, [dispatch, currentYear])

const handleCreateType = async (e) => {
    e.preventDefault()
    if (!typeForm.name.trim()) return toast.error('Name is required')
    setSubmitting(true)
    const ok = await dispatch(createLeaveType(typeForm))
    setSubmitting(false)
    if (ok) setTypeForm({ name: '', description: '', is_paid: true, paid_type: 'FULL', allow_encashment: false })
  }

  const handleDeleteType = (id) => {
    triggerConfirmation({
      title: 'Delete Leave Type',
      message: 'Are you sure you want to delete this leave type? All associated balances will be removed.',
      confirmText: 'Delete',
      type: 'danger',
      onConfirm: async () => {
        await dispatch(deleteLeaveType(id))
        closeConfirmation()
      }
    })
  }

const handleCreateGroup = async (e) => {
    e.preventDefault()
    if (!groupForm.name.trim()) return toast.error('Name is required')
    setSubmitting(true)
    const result = await dispatch(createLeaveGroup(groupForm))
    setSubmitting(false)
    if (result) {
      setGroupForm({ name: '', description: '', work_days: [0, 1, 2, 3, 4, 5] })
    }
  }

  const handleDeleteGroup = (id) => {
    triggerConfirmation({
      title: 'Delete Group',
      message: 'Are you sure you want to delete this group?',
      confirmText: 'Delete',
      type: 'danger',
      onConfirm: async () => {
        await dispatch(deleteLeaveGroup(id))
        if (selectedGroupId === id) setSelectedGroupId(null)
        closeConfirmation()
      }
    })
  }

  const handleAddMembers = async (e) => {
    e.preventDefault()
    if (!selectedGroupId) return toast.error('Select a group first')
    if (selectedEmpIds.length === 0) return toast.error('Select at least one employee')
    setSubmitting(true)
    const ok = await dispatch(addGroupMembers(selectedGroupId, selectedEmpIds.map(Number)))
    setSubmitting(false)
    if (ok) setSelectedEmpIds([])
  }

  const handleRemoveMember = (groupId, empId) => {
    triggerConfirmation({
      title: 'Remove Member',
      message: 'Are you sure you want to remove this employee from the group?',
      confirmText: 'Remove',
      type: 'danger',
      onConfirm: async () => {
        await dispatch(removeGroupMember(groupId, empId))
        closeConfirmation()
      }
    })
  }

  const fmt = d => {
    if (!d) return ''
    const x = new Date(d)
    x.setMinutes(x.getMinutes() - x.getTimezoneOffset())
    return x.toISOString().split('T')[0]
  }

const handleAllocateIndividual = async (e) => {
    e.preventDefault()
    const { employee_id, leave_type_id, year, total_allocated } = balanceForm
    if (!employee_id || !leave_type_id || !total_allocated) return toast.error('All fields are required')
    setSubmitting(true)
    const ok = await dispatch(allocateToEmployee({
      employee_id: Number(employee_id),
      leave_type_id: Number(leave_type_id),
      year: Number(year),
      total_allocated: Number(total_allocated)
    }))
    setSubmitting(false)
    if (ok) {
      setBalanceForm({ ...balanceForm, total_allocated: '' })
      dispatch(getAllBalances(year))
    }
  }

  const handleAllocateGroup = async (e) => {
    e.preventDefault()
    const { group_id, leave_type_id, year, total_allocated } = groupBalanceForm
    if (!group_id || !leave_type_id || !total_allocated) return toast.error('All fields are required')
    setSubmitting(true)
    const ok = await dispatch(allocateToGroup({
      group_id: Number(group_id),
      leave_type_id: Number(leave_type_id),
      year: Number(year),
      total_allocated: Number(total_allocated)
    }))
    setSubmitting(false)
    if (ok) {
      setGroupBalanceForm({ ...groupBalanceForm, total_allocated: '' })
      dispatch(getAllBalances(year))
    }
  }

const handleCreateHoliday = async (e) => {
    e.preventDefault()
    if (!holidayForm.name.trim() || !holidayForm.date) return toast.error('Both fields are required')
    setSubmitting(true)
    const ok = await dispatch(createPublicHoliday({
      ...holidayForm,
      date: fmt(holidayForm.date)
    }))
    setSubmitting(false)
    if (ok) {
      setHolidayForm({ name: '', date: null })
      dispatch(getPublicHolidays(currentYear))
    }
  }

  const handleDeleteHoliday = (id) => {
    triggerConfirmation({
      title: 'Delete Public Holiday',
      message: 'Are you sure you want to delete this public holiday?',
      confirmText: 'Delete',
      type: 'danger',
      onConfirm: async () => {
        await dispatch(deletePublicHoliday(id))
        closeConfirmation()
      }
    })
  }

const handleGrantInstantEmployee = async (e) => {
    e.preventDefault()
    const { employee_id, leave_type_id, start_date, end_date, reason, duration_type, half_day_period } = instantEmployeeForm
    if (!employee_id || !leave_type_id || !start_date || (!end_date && duration_type !== 'HALF_DAY') || !reason) {
      return toast.error('All fields are required')
    }
    setSubmitting(true)
    const ok = await dispatch(grantInstantEmployeeLeave({
      employee_id: Number(employee_id),
      leave_type_id: Number(leave_type_id),
      start_date: fmt(start_date),
      end_date: duration_type === 'HALF_DAY' ? fmt(start_date) : fmt(end_date),
      reason,
      duration_type,
      half_day_period: duration_type === 'HALF_DAY' ? half_day_period : null
    }))
    setSubmitting(false)
    if (ok) {
      setInstantEmployeeForm({ employee_id: '', leave_type_id: '', start_date: null, end_date: null, reason: '', duration_type: 'FULL_DAY', half_day_period: 'FIRST_HALF' })
      dispatch(getAllBalances(currentYear))
    }
  }

  const handleGrantInstantGroup = async (e) => {
    e.preventDefault()
    const { group_id, leave_type_id, start_date, end_date, reason, duration_type, half_day_period } = instantGroupForm
    if (!group_id || !leave_type_id || !start_date || (!end_date && duration_type !== 'HALF_DAY') || !reason) {
      return toast.error('All fields are required')
    }
    setSubmitting(true)
    const ok = await dispatch(grantInstantGroupLeave({
      group_id: Number(group_id),
      leave_type_id: Number(leave_type_id),
      start_date: fmt(start_date),
      end_date: duration_type === 'HALF_DAY' ? fmt(start_date) : fmt(end_date),
      reason,
      duration_type,
      half_day_period: duration_type === 'HALF_DAY' ? half_day_period : null
    }))
    setSubmitting(false)
    if (ok) {
      setInstantGroupForm({ group_id: '', leave_type_id: '', start_date: null, end_date: null, reason: '', duration_type: 'FULL_DAY', half_day_period: 'FIRST_HALF' })
      dispatch(getAllBalances(currentYear))
    }
  }

  const handleSetGroupDayOff = async (e) => {
    e.preventDefault()
    if (!groupDayOffForm.name.trim() || !groupDayOffForm.start_date || !groupDayOffForm.end_date) {
      return toast.error('All fields are required')
    }
    setSubmitting(true)
    const ok = await dispatch(createPublicHoliday({
      name: groupDayOffForm.name,
      date: fmt(groupDayOffForm.start_date),
      end_date: fmt(groupDayOffForm.end_date),
      group_id: activeGroup.id
    }))
    setSubmitting(false)
    if (ok) {
      setGroupDayOffForm({ name: '', start_date: null, end_date: null })
      dispatch(getPublicHolidays(currentYear))
    }
  }

  const activeGroup = groups.find(g => g.id === selectedGroupId)

const nonGroupEmployees = employees.filter(emp => {
    if (!activeGroup) return true
    return !activeGroup.members.some(m => m.id === emp.id)
  })

const filteredEmployees = nonGroupEmployees.filter(emp => {
    const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase()
    const dept = (emp.department || '').toLowerCase()
    const pos = (emp.position || '').toLowerCase()
    const q = searchTerm.toLowerCase()
    return fullName.includes(q) || dept.includes(q) || pos.includes(q)
  })

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className='topbar-title'>Leave Management</div>
          <span style={{
            background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)',
            borderRadius: '10px', padding: '2px 8px', fontSize: '9px', color: 'var(--violet2)',
            fontFamily: 'var(--font-head)', letterSpacing: '0.5px'
          }}>
            {leaveTypes.length} TYPES
          </span>
        </div>
        {loading && <span className='badge badge-amber'>Loading</span>}
      </div>

      <div className='page-content'>
        {}
        <div className='stats-grid mb-20'>
          <KpiCard
            icon={<BarChart2 size={18} color="#A78BFA" />}
            label="Leave Types"
            value={leaveTypes.length}
            accentColor="#7C3AED"
            sub={`${leaveTypes.filter(t => t.is_paid).length} paid, ${leaveTypes.filter(t => !t.is_paid).length} unpaid`}
          />
          <KpiCard
            icon={<Users size={18} color="#34D399" />}
            label="Leave Groups"
            value={groups.length}
            accentColor="#10B981"
            sub="Employee groupings for leave"
          />
          <KpiCard
            icon={<Globe size={18} color="#FCD34D" />}
            label="Public Holidays"
            value={publicHolidays.length}
            accentColor="#F5A623"
            sub="This fiscal year"
          />
        </div>

        <div className="section-label">Navigation</div>
        {}
        <div className='leave-tab-container'>
          {['ADMIN', 'SUPER_ADMIN'].includes(user?.role) && (
            <>
              <button
                onClick={() => setActiveTab('types')}
                className={`btn ${activeTab === 'types' ? 'btn-gold' : 'btn-outline'}`}
              >
                <Settings size={14} /> Leave Types
              </button>
              <button
                onClick={() => setActiveTab('groups')}
                className={`btn ${activeTab === 'groups' ? 'btn-gold' : 'btn-outline'}`}
              >
                <Users size={14} /> Leave Groups
              </button>
              <button
                onClick={() => setActiveTab('balances')}
                className={`btn ${activeTab === 'balances' ? 'btn-gold' : 'btn-outline'}`}
              >
                <Award size={14} /> Allocate Balances
              </button>
              <button
                onClick={() => setActiveTab('holidays')}
                className={`btn ${activeTab === 'holidays' ? 'btn-gold' : 'btn-outline'}`}
              >
                <Globe size={14} /> Public Holidays
              </button>
            </>
          )}
          <button
            onClick={() => setActiveTab('instant')}
            className={`btn ${activeTab === 'instant' ? 'btn-gold' : 'btn-outline'}`}
          >
            <Zap size={14} /> Grant Instant Leave
          </button>
        </div>

        {}
        {activeTab === 'types' && (
          <div className='grid-2'>
            {}
            <div className='card'>
              <div className='card-header'>
                <div className='card-title'>Add New Leave Type</div>
              </div>
              <form onSubmit={handleCreateType} className='leave-flex-gap-14'>
                <div className='input-group'>
                  <label className='input-label'>Leave Name *</label>
                  <input
                    className='input'
                    type='text'
                    placeholder='e.g. Annual Leave, Sick Leave'
                    value={typeForm.name}
                    onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className='input-group'>
                  <label className='input-label'>Description</label>
                  <input
                    className='input'
                    type='text'
                    placeholder='Short description...'
                    value={typeForm.description || ''}
                    onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                  />
                </div>
                <div className='input-group'>
                  <label className='input-label'>Payment Policy *</label>
                  <select
                    className='input'
                    value={typeForm.paid_type || (typeForm.is_paid ? 'FULL' : 'NONE')}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTypeForm({
                        ...typeForm,
                        paid_type: val,
                        is_paid: val !== 'NONE'
                      });
                    }}
                  >
                    <option value='FULL'>Fully Paid</option>
                    <option value='HALF'>Half Paid</option>
                    <option value='NONE'>Unpaid</option>
                  </select>
                </div>

                <div className='input-group'>
                  <label className='input-label'>Encashment Permission *</label>
                  <select
                    className='input'
                    value={typeForm.allow_encashment ? 'YES' : 'NO'}
                    onChange={(e) => {
                      setTypeForm({
                        ...typeForm,
                        allow_encashment: e.target.value === 'YES'
                      });
                    }}
                  >
                    <option value='NO'>No — Cannot be encashed</option>
                    <option value='YES'>Yes — Allowed for encashment</option>
                  </select>
                </div>

                <div className='leave-form-actions-margin'>
                  <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                    <Plus size={14} /> Create Leave Type
                  </button>
                </div>
              </form>
            </div>

            {}
            <div className='card'>
              <div className='card-header' style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className='card-title'>Existing Leave Types</div>
                <div className='view-toggle-group'>
                  <button
                    type='button'
                    className={`view-toggle-btn ${typesViewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setTypesViewMode('grid')}
                  >
                    <Grid size={12} /> Grid
                  </button>
                  <button
                    type='button'
                    className={`view-toggle-btn ${typesViewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setTypesViewMode('table')}
                  >
                    <List size={12} /> Table
                  </button>
                </div>
              </div>

              {typesViewMode === 'grid' ? (
                <div className='leave-type-grid' style={{ padding: '20px' }}>
                  {getSortedTypes().map((t) => {
                    const theme = getLeaveTypeTheme(t.name)
                    return (
                      <div
                        key={t.id}
                        className={`leave-type-card ${theme.colorClass}`}
                        style={{
                          background: theme.gradient,
                          borderColor: theme.border,
                          borderWidth: '1px',
                          borderStyle: 'solid',
                        }}
                      >
                        <div className='leave-type-glow' style={{ backgroundColor: theme.indicator }} />
                        <div className='leave-type-header'>
                          <div className='leave-type-title-area'>
                            <span className='leave-type-card-name'>{t.name}</span>
                            <span className={`badge ${(t.paid_type === 'FULL' || (!t.paid_type && t.is_paid)) ? 'badge-green' :
                                (t.paid_type === 'HALF') ? 'badge-amber' : 'badge-violet'
                              }`} style={{ width: 'fit-content', marginTop: 4 }}>
                              {(t.paid_type === 'FULL' || (!t.paid_type && t.is_paid)) ? 'Fully Paid' :
                                (t.paid_type === 'HALF') ? 'Half Paid' : 'Unpaid'}
                            </span>
                          </div>
                          <div
                            className='leave-type-icon-wrapper'
                            style={{ color: theme.indicator, background: `${theme.indicator}15` }}
                          >
                            {theme.icon}
                          </div>
                        </div>
                        <div className='leave-type-desc'>
                          {t.description || 'No description provided.'}
                        </div>
                        <div className='leave-type-footer' style={{ justifyContent: 'flex-end' }}>
                          <button
                            className='btn btn-danger btn-xs'
                            style={{ padding: '4px' }}
                            onClick={() => handleDeleteType(t.id)}
                            title='Delete Leave Type'
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                  {leaveTypes.length === 0 && (
                    <div className='text-muted' style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '24px' }}>
                      No leave types created yet.
                    </div>
                  )}
                </div>
              ) : (
                <div className='table-wrap'>
                  <table>
                    <thead>
                      <tr>
                        <th onClick={() => handleTypeSort('name')} className='table-sort-header'>
                          Name <span className='sort-indicator'>{typeSortField === 'name' ? (typeSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                        </th>
                        <th onClick={() => handleTypeSort('description')} className='table-sort-header'>
                          Description <span className='sort-indicator'>{typeSortField === 'description' ? (typeSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                        </th>
                        <th onClick={() => handleTypeSort('type')} className='table-sort-header'>
                          Type <span className='sort-indicator'>{typeSortField === 'type' ? (typeSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                        </th>
                        <th style={{ width: 60, textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getSortedTypes().map((t) => (
                        <tr key={t.id}>
                          <td className='leave-text-bold'>{t.name}</td>
                          <td>{t.description || '—'}</td>
                          <td>
                            <span className={`badge ${(t.paid_type === 'FULL' || (!t.paid_type && t.is_paid)) ? 'badge-green' :
                                (t.paid_type === 'HALF') ? 'badge-amber' : 'badge-violet'
                              }`}>
                              {(t.paid_type === 'FULL' || (!t.paid_type && t.is_paid)) ? 'Fully Paid' :
                                (t.paid_type === 'HALF') ? 'Half Paid' : 'Unpaid'}
                            </span>
                          </td>
                          <td className='leave-text-center'>
                            <button
                              className='btn btn-danger btn-xs leave-padding-4'
                              onClick={() => handleDeleteType(t.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {leaveTypes.length === 0 && (
                        <tr>
                          <td colSpan='4' className='leave-empty-table-cell text-muted'>
                            No leave types created yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {}
        {activeTab === 'groups' && (
          <div className='leave-flex-column-20'>
            <div className='grid-2'>
              {}
              <div className='card'>
                <div className='card-header'>
                  <div className='card-title'>Create Leave Group</div>
                </div>
                <form onSubmit={handleCreateGroup} className='leave-flex-gap-14'>
                  <div className='input-group'>
                    <label className='input-label'>Group Name *</label>
                    <input
                      className='input'
                      type='text'
                      placeholder='e.g. Engineering, Sales & Marketing'
                      value={groupForm.name}
                      onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className='input-group'>
                    <label className='input-label'>Description</label>
                    <input
                      className='input'
                      type='text'
                      placeholder='Purpose of the group...'
                      value={groupForm.description || ''}
                      onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                    />
                  </div>
                  <div className="settings-days-section" style={{ marginTop: '10px' }}>
                    <label className="input-label" style={{ fontSize: '11px', fontWeight: 'bold' }}>Group Working Days</label>
                    <p className="text-xxs text-muted" style={{ marginBottom: '8px', fontSize: '10px' }}>
                      Select the working days for this group. Unselected days will be treated as off-days/weekends.
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '8px' }}>
                      {[
                        { label: 'Sunday', index: 0 },
                        { label: 'Monday', index: 1 },
                        { label: 'Tuesday', index: 2 },
                        { label: 'Wednesday', index: 3 },
                        { label: 'Thursday', index: 4 },
                        { label: 'Friday', index: 5 },
                        { label: 'Saturday', index: 6 },
                      ].map(day => (
                        <label key={day.index} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer', color: 'var(--text2)' }}>
                          <input
                            type="checkbox"
                            style={{ cursor: 'pointer' }}
                            checked={(groupForm.work_days || [0, 1, 2, 3, 4, 5]).includes(day.index)}
                            onChange={() => {
                              const currentDays = groupForm.work_days || [0, 1, 2, 3, 4, 5];
                              let newDays;
                              if (currentDays.includes(day.index)) {
                                newDays = currentDays.filter(d => d !== day.index);
                              } else {
                                newDays = [...currentDays, day.index].sort();
                              }
                              setGroupForm({ ...groupForm, work_days: newDays });
                            }}
                          />
                          <span>{day.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className='leave-form-actions-margin'>
                    <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                      <Plus size={14} /> Create Group
                    </button>
                  </div>
                </form>
              </div>

              {}
              <div className='card'>
                <div className='card-header' style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className='card-title'>Leave Groups</div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Sort by:</span>
                    <select
                      className='input'
                      style={{ padding: '4px 8px', fontSize: '11px', height: 'auto', width: 'auto' }}
                      value={groupSortField || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) {
                          setGroupSortField(null);
                          setGroupSortDir(null);
                        } else {
                          handleGroupSort(val);
                        }
                      }}
                    >
                      <option value=''>Default</option>
                      <option value='name'>Name</option>
                      <option value='members'>Members</option>
                      <option value='creator'>Created By</option>
                    </select>
                    {groupSortField && (
                      <button
                        type='button'
                        className='btn btn-outline btn-xs'
                        style={{ padding: '4px 8px' }}
                        onClick={() => setGroupSortDir(groupSortDir === 'asc' ? 'desc' : 'asc')}
                      >
                        {groupSortDir === 'asc' ? '▲' : '▼'}
                      </button>
                    )}
                  </div>
                </div>
                <div className='leave-group-grid' style={{ padding: '20px' }}>
                  {getSortedGroups().map((g) => (
                    <div
                      key={g.id}
                      className={`leave-group-card ${selectedGroupId === g.id ? 'active' : ''}`}
                      onClick={() => setSelectedGroupId(g.id)}
                    >
                      <div className='leave-group-card-header'>
                        <span className='leave-group-name'>{g.name}</span>
                        <span className='leave-group-members-badge'>
                          {g.member_count} Member{g.member_count !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className='leave-group-desc'>
                        {g.description || 'No description provided for this group.'}
                      </div>
                      {g.work_days && (
                        <div style={{ marginTop: '8px', fontSize: '10px', color: 'var(--text3)' }}>
                          <strong>Work Days: </strong>
                          {g.work_days.map(d => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')}
                        </div>
                      )}
                      <div className='leave-group-card-footer'>
                        <span>By: {g.creator_name || 'System'}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type='button'
                            className={`btn ${selectedGroupId === g.id ? 'btn-gold' : 'btn-outline'} btn-xs`}
                            onClick={(e) => { e.stopPropagation(); setSelectedGroupId(g.id); }}
                          >
                            Manage
                          </button>
                          <button
                            type='button'
                            className='btn btn-danger btn-xs'
                            style={{ padding: '4px' }}
                            onClick={(e) => { e.stopPropagation(); handleDeleteGroup(g.id); }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {groups.length === 0 && (
                    <div className='text-muted' style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '24px' }}>
                      No groups found. Create one to bulk allocate leaves.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {}
            {activeGroup && (
              <div className='card leave-gold-border-card'>
                <div className='card-header'>
                  <div className='card-title'>
                    Manage Members: <span className='leave-color-gold'>{activeGroup.name}</span>
                  </div>
                </div>

                <div className='grid-2'>
                  {}
                  <div>
                    <h4 className='leave-mb-12'>Current Members ({activeGroup.members.length})</h4>
                    <div className='table-wrap leave-members-list-scroll'>
                      <table>
                        <thead>
                          <tr>
                            <th onClick={() => handleMemberSort('name')} className='table-sort-header'>
                              Name <span className='sort-indicator'>{memberSortField === 'name' ? (memberSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                            </th>
                            <th onClick={() => handleMemberSort('department')} className='table-sort-header'>
                              Department <span className='sort-indicator'>{memberSortField === 'department' ? (memberSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                            </th>
                            <th style={{ width: 60, textAlign: 'center' }}>Remove</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getSortedMembers(activeGroup.members).map((m) => (
                            <tr key={m.id}>
                              <td className='leave-text-medium'>{m.name}</td>
                              <td>{m.department}</td>
                              <td className='leave-text-center'>
                                <button
                                  className='btn btn-danger btn-xs leave-padding-3'
                                  onClick={() => handleRemoveMember(activeGroup.id, m.id)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {activeGroup.members.length === 0 && (
                            <tr>
                              <td colSpan='3' className='leave-empty-table-cell text-muted'>
                                No members in this group yet. Add employees below.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {}
                  <div>
                    <h4 className='leave-mb-12'>Add Employees to Group</h4>

                    {}
                    <div className='leave-search-wrap' style={{ marginBottom: '12px' }}>
                      <div style={{ position: 'relative', width: '100%' }}>
                        <input
                          type='text'
                          className='input'
                          style={{ paddingLeft: '32px', height: '36px', fontSize: '12px', width: '100%' }}
                          placeholder='Search by name or department...'
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', color: 'var(--text-muted)', opacity: 0.7, pointerEvents: 'none' }}>
                          <Search size={14} />
                        </span>
                      </div>
                    </div>

                    <div className='leave-selection-actions'>
                      <button
                        type='button'
                        className='btn btn-outline btn-xs'
                        onClick={() => setSelectedEmpIds(nonGroupEmployees.map(e => e.id))}
                      >
                        Select All
                      </button>
                      <button
                        type='button'
                        className='btn btn-outline btn-xs'
                        onClick={() => setSelectedEmpIds([])}
                      >
                        Clear Selection
                      </button>
                    </div>

                    <form onSubmit={handleAddMembers} className='leave-flex-gap-10'>
                      <div className='leave-checklist-container'>
                        {filteredEmployees.map(emp => {
                          const isChecked = selectedEmpIds.includes(emp.id)
                          const initials = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase()

                          const toggleEmp = () => {
                            if (isChecked) {
                              setSelectedEmpIds(selectedEmpIds.filter(id => id !== emp.id))
                            } else {
                              setSelectedEmpIds([...selectedEmpIds, emp.id])
                            }
                          }

                          return (
                            <div
                              key={emp.id}
                              onClick={toggleEmp}
                              className={`leave-checklist-item ${isChecked ? 'selected' : ''}`}
                            >
                              <input
                                type='checkbox'
                                checked={isChecked}
                                onChange={() => { }} 
                                className='pointer-events-none'
                              />
                              <div className='leave-avatar-circle'>
                                {initials}
                              </div>
                              <div className='leave-info-wrap'>
                                <div className='leave-info-title'>
                                  {emp.first_name} {emp.last_name}
                                </div>
                                <div className='leave-info-sub'>
                                  {emp.position} • {emp.department}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                        {filteredEmployees.length === 0 && (
                          <div className='leave-empty-table-cell text-muted'>
                            No matching employees found.
                          </div>
                        )}
                      </div>

                      <div className='leave-form-actions-margin'>
                        <button
                          type='submit'
                          className='btn btn-gold btn-sm'
                          disabled={submitting || selectedEmpIds.length === 0}
                        >
                          <Plus size={14} /> Add Selected ({selectedEmpIds.length})
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {activeGroup && (
              <div className='card leave-gold-border-card' style={{ marginTop: '20px' }}>
                <div className='card-header'>
                  <div className='card-title'>Set Group Selective Days Off (Holidays)</div>
                </div>
                <div style={{ padding: '16px' }}>
                  <form onSubmit={handleSetGroupDayOff} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', alignItems: 'end' }}>
                    <div className='input-group'>
                      <label className='input-label'>Day Off Name / Reason *</label>
                      <input
                        className='input'
                        type='text'
                        placeholder='e.g. Group Holiday, Custom Off Day'
                        value={groupDayOffForm.name}
                        onChange={(e) => setGroupDayOffForm({ ...groupDayOffForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Start Date *</label>
                      <div className='date-picker-wrapper'>
                        {dateType === 'AD' ? (
                          <DatePicker
                            selected={groupDayOffForm.start_date}
                            onChange={(d) => setGroupDayOffForm({ ...groupDayOffForm, start_date: d, end_date: groupDayOffForm.end_date || d })}
                            className='input'
                            placeholderText='Select start date'
                            required
                          />
                        ) : (
                          <NepaliDatePicker
                            selected={groupDayOffForm.start_date}
                            onChange={(d) => setGroupDayOffForm({ ...groupDayOffForm, start_date: d, end_date: groupDayOffForm.end_date || d })}
                            placeholderText='Select start date'
                            required
                          />
                        )}
                        {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                      </div>
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>End Date *</label>
                      <div className='date-picker-wrapper'>
                        {dateType === 'AD' ? (
                          <DatePicker
                            selected={groupDayOffForm.end_date}
                            onChange={(d) => setGroupDayOffForm({ ...groupDayOffForm, end_date: d })}
                            minDate={groupDayOffForm.start_date}
                            className='input'
                            placeholderText='Select end date'
                            required
                          />
                        ) : (
                          <NepaliDatePicker
                            selected={groupDayOffForm.end_date}
                            onChange={(d) => setGroupDayOffForm({ ...groupDayOffForm, end_date: d })}
                            minDate={groupDayOffForm.start_date}
                            placeholderText='Select end date'
                            required
                          />
                        )}
                        {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                      </div>
                    </div>
                    <div>
                      <button type='submit' className='btn btn-gold btn-sm' style={{ width: '100%', height: '36px' }} disabled={submitting}>
                        <Zap size={14} /> Set Days Off
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {}
        {activeTab === 'balances' && (
          <div className='leave-flex-column-20'>
            <div className='grid-2'>
              {}
              <div className='card'>
                <div className='card-header'>
                  <div className='card-title'>Allocate to Single Employee</div>
                </div>
                <form onSubmit={handleAllocateIndividual} className='leave-flex-gap-12'>
                  <div className='input-group'>
                    <label className='input-label'>Employee *</label>
                    <select
                      className='input'
                      value={balanceForm.employee_id}
                      onChange={(e) => setBalanceForm({ ...balanceForm, employee_id: e.target.value })}
                      required
                    >
                      <option value=''>Select Employee</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.first_name} {emp.last_name} ({emp.department})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className='grid-2'>
                    <div className='input-group'>
                      <label className='input-label'>Leave Type *</label>
                      <select
                        className='input'
                        value={balanceForm.leave_type_id}
                        onChange={(e) => setBalanceForm({ ...balanceForm, leave_type_id: e.target.value })}
                        required
                      >
                        <option value=''>Select Leave Type</option>
                        {leaveTypes.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className='input-group'>
                      <label className='input-label'>Year *</label>
                      <input
                        className='input'
                        type='number'
                        value={balanceForm.year}
                        onChange={(e) => setBalanceForm({ ...balanceForm, year: Number(e.target.value) })}
                        required
                      />
                    </div>
                  </div>

                  <div className='input-group'>
                    <label className='input-label'>Total Days Allocated *</label>
                    <input
                      className='input'
                      type='number'
                      min='0'
                      max='365'
                      placeholder='e.g. 18'
                      value={balanceForm.total_allocated}
                      onChange={(e) => setBalanceForm({ ...balanceForm, total_allocated: e.target.value })}
                      required
                    />
                    <span className="form-hint">Number of paid or unpaid leave days allowed for this employee for the selected year.</span>
                  </div>

                  <div className='leave-form-actions-margin'>
                    <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                      <UserCheck size={14} /> Allocate Balance
                    </button>
                  </div>
                </form>
              </div>

              {}
              <div className='card'>
                <div className='card-header'>
                  <div className='card-title'>Bulk Allocate to Group</div>
                </div>
                <form onSubmit={handleAllocateGroup} className='leave-flex-gap-12'>
                  <div className='input-group'>
                    <label className='input-label'>Leave Group *</label>
                    <select
                      className='input'
                      value={groupBalanceForm.group_id}
                      onChange={(e) => setGroupBalanceForm({ ...groupBalanceForm, group_id: e.target.value })}
                      required
                    >
                      <option value=''>Select Leave Group</option>
                      {groups.map(g => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.member_count} members)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className='grid-2'>
                    <div className='input-group'>
                      <label className='input-label'>Leave Type *</label>
                      <select
                        className='input'
                        value={groupBalanceForm.leave_type_id}
                        onChange={(e) => setGroupBalanceForm({ ...groupBalanceForm, leave_type_id: e.target.value })}
                        required
                      >
                        <option value=''>Select Leave Type</option>
                        {leaveTypes.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className='input-group'>
                      <label className='input-label'>Year *</label>
                      <input
                        className='input'
                        type='number'
                        value={groupBalanceForm.year}
                        onChange={(e) => setGroupBalanceForm({ ...groupBalanceForm, year: Number(e.target.value) })}
                        required
                      />
                    </div>
                  </div>

                  <div className='input-group'>
                    <label className='input-label'>Total Days Allocated *</label>
                    <input
                      className='input'
                      type='number'
                      min='0'
                      max='365'
                      placeholder='e.g. 18'
                      value={groupBalanceForm.total_allocated}
                      onChange={(e) => setGroupBalanceForm({ ...groupBalanceForm, total_allocated: e.target.value })}
                      required
                    />
                  </div>

                  <div className='leave-form-actions-margin'>
                    <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                      <Users size={14} /> Bulk Allocate
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {}
            <div className='card'>
              <div className='card-header'>
                <div className='card-title'>Current Allocated Balances ({allBalances.length})</div>
              </div>
              <div className='table-wrap leave-balances-table-scroll'>
                <table>
                  <thead>
                    <tr>
                      <th onClick={() => handleBalanceSort('employee')} className='table-sort-header'>
                        Employee <span className='sort-indicator'>{balanceSortField === 'employee' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleBalanceSort('department')} className='table-sort-header'>
                        Department <span className='sort-indicator'>{balanceSortField === 'department' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleBalanceSort('type')} className='table-sort-header'>
                        Leave Type <span className='sort-indicator'>{balanceSortField === 'type' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleBalanceSort('year')} className='table-sort-header leave-text-center'>
                        Year <span className='sort-indicator'>{balanceSortField === 'year' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleBalanceSort('allocated')} className='table-sort-header leave-text-center'>
                        Allocated <span className='sort-indicator'>{balanceSortField === 'allocated' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleBalanceSort('used')} className='table-sort-header leave-text-center'>
                        Utilization <span className='sort-indicator'>{balanceSortField === 'used' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                      <th onClick={() => handleBalanceSort('remaining')} className='table-sort-header leave-text-center'>
                        Remaining <span className='sort-indicator'>{balanceSortField === 'remaining' ? (balanceSortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {getSortedBalances().map((b) => (
                      <tr key={b.id}>
                        <td className='leave-text-bold'>{b.employee_name}</td>
                        <td>{b.department || '—'}</td>
                        <td>{b.leave_type_name}</td>
                        <td className='leave-text-center'>{b.year}</td>
                        <td className='leave-text-center leave-text-bold'>{b.total_allocated}</td>
                        <td className='leave-text-center' style={{ verticalAlign: 'middle' }}>
                          <div className='utilization-container'>
                            <div className='utilization-stats'>
                              <span style={{ color: b.used > 0 ? 'var(--orange)' : 'var(--text-muted)' }}>{b.used} d</span>
                              <span>{Math.round(b.total_allocated > 0 ? (b.used / b.total_allocated) * 100 : 0)}%</span>
                            </div>
                            <div className='utilization-mini-bar'>
                              <div
                                className='utilization-fill'
                                style={{
                                  width: `${b.total_allocated > 0 ? Math.min(100, Math.round((b.used / b.total_allocated) * 100)) : 0}%`,
                                  backgroundColor: b.used > 0 ? 'var(--orange, #f5a623)' : 'rgba(255, 255, 255, 0.1)'
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className='leave-text-center' style={{ verticalAlign: 'middle' }}>
                          <span className={`badge ${b.remaining > 0 ? 'badge-green' : 'badge-red'}`} style={{ display: 'inline-block', minWidth: '32px', textAlign: 'center', fontWeight: 'bold' }}>
                            {b.remaining}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {allBalances.length === 0 && (
                      <tr>
                        <td colSpan='7' className='leave-empty-table-cell text-muted'>
                          No balances allocated yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {}
        {activeTab === 'holidays' && (
          <div className='grid-2'>
            {}
            <div className='card'>
              <div className='card-header'>
                <div className='card-title'>Add Public Holiday</div>
              </div>
              <form onSubmit={handleCreateHoliday} className='leave-flex-gap-14'>
                <div className='input-group'>
                  <label className='input-label'>Holiday Name *</label>
                  <input
                    className='input'
                    type='text'
                    placeholder='e.g. Dashain, New Year'
                    value={holidayForm.name}
                    onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className='input-group'>
                  <label className='input-label'>Date *</label>
                  <div className='date-picker-wrapper'>
                    {dateType === 'AD' ? (
                      <DatePicker
                        selected={holidayForm.date}
                        onChange={(d) => setHolidayForm({ ...holidayForm, date: d })}
                        className='input'
                        placeholderText='Select holiday date'
                        required
                      />
                    ) : (
                      <NepaliDatePicker
                        selected={holidayForm.date}
                        onChange={(d) => setHolidayForm({ ...holidayForm, date: d })}
                        placeholderText='Select holiday date'
                        required
                      />
                    )}
                    {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                  </div>
                </div>
                <div className='leave-form-actions-margin'>
                  <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                    <Plus size={14} /> Add Holiday
                  </button>
                </div>
              </form>
            </div>

            {}
            <div className='card'>
              <div className='card-header' style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className='card-title'>Public Holidays Calendar ({publicHolidays.length})</div>
                <div className='view-toggle-group'>
                  <button
                    type='button'
                    className={`view-toggle-btn ${holidaysViewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setHolidaysViewMode('grid')}
                  >
                    <Grid size={12} /> Grid
                  </button>
                  <button
                    type='button'
                    className={`view-toggle-btn ${holidaysViewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setHolidaysViewMode('table')}
                  >
                    <List size={12} /> Table
                  </button>
                </div>
              </div>

              {holidaysViewMode === 'grid' ? (
                <div className='holiday-grid' style={{ padding: '20px' }}>
                  {getSortedHolidays().map((h) => {
                    const parts = h.date.split('T')[0].split('-')
                    const year = parseInt(parts[0], 10)
                    const monthIndex = parseInt(parts[1], 10) - 1
                    const dayNum = parseInt(parts[2], 10)

                    const localD = new Date(year, monthIndex, dayNum)
                    const month = localD.toLocaleString('en-US', { month: 'short' }).toUpperCase()
                    const weekday = localD.toLocaleString('en-US', { weekday: 'short' })

                    return (
                      <div key={h.id} className='holiday-calendar-card'>
                        <div className='holiday-cal-header'>
                          {month}
                        </div>
                        <span className='holiday-cal-day'>{dayNum}</span>
                        <span className='holiday-cal-weekday'>{weekday}</span>
                        <div className='holiday-cal-footer' title={h.name}>
                          {h.name}
                        </div>
                        <div className='holiday-delete-overlay'>
                          <button
                            type='button'
                            className='btn btn-danger btn-xs'
                            style={{ padding: '3px', borderRadius: '4px' }}
                            onClick={() => handleDeleteHoliday(h.id)}
                            title='Delete Holiday'
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                  {publicHolidays.length === 0 && (
                    <div className='text-muted' style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '24px' }}>
                      No holidays registered.
                    </div>
                  )}
                </div>
              ) : (
                <div className='table-wrap'>
                  <table>
                    <thead>
                      <tr>
                        <th onClick={() => handleHolidaySort('name')} className='table-sort-header'>
                          Name <span className='sort-indicator'>{holidaySortField === 'name' ? (holidaySortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                        </th>
                        <th onClick={() => handleHolidaySort('date')} className='table-sort-header'>
                          Date <span className='sort-indicator'>{holidaySortField === 'date' ? (holidaySortDir === 'desc' ? '▼' : '▲') : '⇅'}</span>
                        </th>
                        <th style={{ width: 60, textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getSortedHolidays().map((h) => (
                        <tr key={h.id}>
                          <td className='leave-text-bold'>{h.name}</td>
                          <td>{formatDate(h.date, user?.date_format)}</td>
                          <td className='leave-text-center'>
                            <button
                              className='btn btn-danger btn-xs leave-padding-4'
                              onClick={() => handleDeleteHoliday(h.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {publicHolidays.length === 0 && (
                        <tr>
                          <td colSpan='3' className='leave-empty-table-cell text-muted'>
                            No holidays registered.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {}
        {activeTab === 'instant' && (
          <div className='grid-2'>
            {}
            <div className='card leave-premium-form-panel'>
              <div className='card-header'>
                <div className='card-title'>Grant Leave to Single Employee</div>
              </div>
              <form onSubmit={handleGrantInstantEmployee} className='leave-flex-gap-12'>
                <div className='input-group'>
                  <label className='input-label'>Employee *</label>
                  <select
                    className='input'
                    value={instantEmployeeForm.employee_id}
                    onChange={(e) => setInstantEmployeeForm({ ...instantEmployeeForm, employee_id: e.target.value })}
                    required
                  >
                    <option value=''>Select Employee</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name} ({emp.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div className='input-group'>
                  <label className='input-label'>Leave Type *</label>
                  <select
                    className='input'
                    value={instantEmployeeForm.leave_type_id}
                    onChange={(e) => setInstantEmployeeForm({ ...instantEmployeeForm, leave_type_id: e.target.value })}
                    required
                  >
                    <option value=''>Select Leave Type</option>
                    {leaveTypes.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className='input-group'>
                  <label className='input-label'>Duration</label>
                  <div className='leave-duration-picker'>
                    <div
                      className={`leave-duration-card ${instantEmployeeForm.duration_type === 'FULL_DAY' ? 'active' : ''}`}
                      onClick={() => setInstantEmployeeForm({ ...instantEmployeeForm, duration_type: 'FULL_DAY' })}
                    >
                      <div className='leave-duration-icon'>
                        <Sun size={18} />
                      </div>
                      <div className='leave-duration-info'>
                        <span className='leave-duration-label'>Full Day</span>
                        <span className='leave-duration-sub'>1 day</span>
                      </div>
                      {instantEmployeeForm.duration_type === 'FULL_DAY' && (
                        <div className='leave-duration-check'>
                          <CheckCircle size={14} />
                        </div>
                      )}
                    </div>
                    <div
                      className={`leave-duration-card ${instantEmployeeForm.duration_type === 'HALF_DAY' ? 'active' : ''}`}
                      onClick={() => setInstantEmployeeForm({ ...instantEmployeeForm, duration_type: 'HALF_DAY', end_date: instantEmployeeForm.start_date })}
                    >
                      <div className='leave-duration-icon half'>
                        <SunDim size={18} />
                      </div>
                      <div className='leave-duration-info'>
                        <span className='leave-duration-label'>Half Day</span>
                        <span className='leave-duration-sub'>0.5 day</span>
                      </div>
                      {instantEmployeeForm.duration_type === 'HALF_DAY' && (
                        <div className='leave-duration-check'>
                          <CheckCircle size={14} />
                        </div>
                      )}
                    </div>
                  </div>
                  {instantEmployeeForm.duration_type === 'HALF_DAY' && (
                    <div className='leave-half-period-picker'>
                      <div
                        className={`leave-half-period-option ${instantEmployeeForm.half_day_period === 'FIRST_HALF' ? 'active' : ''}`}
                        onClick={() => setInstantEmployeeForm({ ...instantEmployeeForm, half_day_period: 'FIRST_HALF' })}
                      >
                        <span className='leave-half-period-dot first' />
                        <span className='leave-half-period-label'>First Half</span>
                      </div>
                      <div
                        className={`leave-half-period-option ${instantEmployeeForm.half_day_period === 'SECOND_HALF' ? 'active' : ''}`}
                        onClick={() => setInstantEmployeeForm({ ...instantEmployeeForm, half_day_period: 'SECOND_HALF' })}
                      >
                        <span className='leave-half-period-dot second' />
                        <span className='leave-half-period-label'>Second Half</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className='grid-2'>
                  <div className='input-group'>
                    <label className='input-label'>{instantEmployeeForm.duration_type === 'HALF_DAY' ? 'Date *' : 'Start Date *'}</label>
                    <div className='date-picker-wrapper'>
                      {dateType === 'AD' ? (
                        <DatePicker
                          selected={instantEmployeeForm.start_date}
                          onChange={(d) => setInstantEmployeeForm({ ...instantEmployeeForm, start_date: d, end_date: instantEmployeeForm.duration_type === 'HALF_DAY' ? d : instantEmployeeForm.end_date })}
                          className='input'
                          placeholderText='Select start date'
                          required
                        />
                      ) : (
                        <NepaliDatePicker
                          selected={instantEmployeeForm.start_date}
                          onChange={(d) => setInstantEmployeeForm({ ...instantEmployeeForm, start_date: d, end_date: instantEmployeeForm.duration_type === 'HALF_DAY' ? d : instantEmployeeForm.end_date })}
                          placeholderText='Select start date'
                          required
                        />
                      )}
                      {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                    </div>
                  </div>
                  {instantEmployeeForm.duration_type !== 'HALF_DAY' && (
                    <div className='input-group'>
                      <label className='input-label'>End Date *</label>
                      <div className='date-picker-wrapper'>
                        {dateType === 'AD' ? (
                          <DatePicker
                            selected={instantEmployeeForm.end_date}
                            onChange={(d) => setInstantEmployeeForm({ ...instantEmployeeForm, end_date: d })}
                            minDate={instantEmployeeForm.start_date}
                            className='input'
                            placeholderText='Select end date'
                            required
                          />
                        ) : (
                          <NepaliDatePicker
                            selected={instantEmployeeForm.end_date}
                            onChange={(d) => setInstantEmployeeForm({ ...instantEmployeeForm, end_date: d })}
                            minDate={instantEmployeeForm.start_date}
                            placeholderText='Select end date'
                            required
                          />
                        )}
                        {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                      </div>
                    </div>
                  )}
                </div>

                <div className='input-group'>
                  <label className='input-label'>Reason *</label>
                  <input
                    className='input'
                    type='text'
                    placeholder='Reason for instant leave...'
                    value={instantEmployeeForm.reason}
                    onChange={(e) => setInstantEmployeeForm({ ...instantEmployeeForm, reason: e.target.value })}
                    required
                    maxLength={1000}
                  />
                </div>

                <div className='leave-form-actions-margin'>
                  <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                    <Zap size={14} /> Grant Instant Leave
                  </button>
                </div>
              </form>
            </div>

            {}
            <div className='card leave-premium-form-panel'>
              <div className='card-header'>
                <div className='card-title'>Grant Bulk Leave to Group</div>
              </div>
              <form onSubmit={handleGrantInstantGroup} className='leave-flex-gap-12'>
                <div className='input-group'>
                  <label className='input-label'>Leave Group *</label>
                  <select
                    className='input'
                    value={instantGroupForm.group_id}
                    onChange={(e) => setInstantGroupForm({ ...instantGroupForm, group_id: e.target.value })}
                    required
                  >
                    <option value=''>Select Leave Group</option>
                    {groups.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.member_count} members)
                      </option>
                    ))}
                  </select>
                </div>

                <div className='input-group'>
                  <label className='input-label'>Leave Type *</label>
                  <select
                    className='input'
                    value={instantGroupForm.leave_type_id}
                    onChange={(e) => setInstantGroupForm({ ...instantGroupForm, leave_type_id: e.target.value })}
                    required
                  >
                    <option value=''>Select Leave Type</option>
                    {leaveTypes.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className='input-group'>
                  <label className='input-label'>Duration</label>
                  <div className='leave-duration-picker'>
                    <div
                      className={`leave-duration-card ${instantGroupForm.duration_type === 'FULL_DAY' ? 'active' : ''}`}
                      onClick={() => setInstantGroupForm({ ...instantGroupForm, duration_type: 'FULL_DAY' })}
                    >
                      <div className='leave-duration-icon'>
                        <Sun size={18} />
                      </div>
                      <div className='leave-duration-info'>
                        <span className='leave-duration-label'>Full Day</span>
                        <span className='leave-duration-sub'>1 day</span>
                      </div>
                      {instantGroupForm.duration_type === 'FULL_DAY' && (
                        <div className='leave-duration-check'>
                          <CheckCircle size={14} />
                        </div>
                      )}
                    </div>
                    <div
                      className={`leave-duration-card ${instantGroupForm.duration_type === 'HALF_DAY' ? 'active' : ''}`}
                      onClick={() => setInstantGroupForm({ ...instantGroupForm, duration_type: 'HALF_DAY', end_date: instantGroupForm.start_date })}
                    >
                      <div className='leave-duration-icon half'>
                        <SunDim size={18} />
                      </div>
                      <div className='leave-duration-info'>
                        <span className='leave-duration-label'>Half Day</span>
                        <span className='leave-duration-sub'>0.5 day</span>
                      </div>
                      {instantGroupForm.duration_type === 'HALF_DAY' && (
                        <div className='leave-duration-check'>
                          <CheckCircle size={14} />
                        </div>
                      )}
                    </div>
                  </div>
                  {instantGroupForm.duration_type === 'HALF_DAY' && (
                    <div className='leave-half-period-picker'>
                      <div
                        className={`leave-half-period-option ${instantGroupForm.half_day_period === 'FIRST_HALF' ? 'active' : ''}`}
                        onClick={() => setInstantGroupForm({ ...instantGroupForm, half_day_period: 'FIRST_HALF' })}
                      >
                        <span className='leave-half-period-dot first' />
                        <span className='leave-half-period-label'>First Half</span>
                      </div>
                      <div
                        className={`leave-half-period-option ${instantGroupForm.half_day_period === 'SECOND_HALF' ? 'active' : ''}`}
                        onClick={() => setInstantGroupForm({ ...instantGroupForm, half_day_period: 'SECOND_HALF' })}
                      >
                        <span className='leave-half-period-dot second' />
                        <span className='leave-half-period-label'>Second Half</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className='grid-2'>
                  <div className='input-group'>
                    <label className='input-label'>{instantGroupForm.duration_type === 'HALF_DAY' ? 'Date *' : 'Start Date *'}</label>
                    <div className='date-picker-wrapper'>
                      {dateType === 'AD' ? (
                        <DatePicker
                          selected={instantGroupForm.start_date}
                          onChange={(d) => setInstantGroupForm({ ...instantGroupForm, start_date: d, end_date: instantGroupForm.duration_type === 'HALF_DAY' ? d : instantGroupForm.end_date })}
                          className='input'
                          placeholderText='Select start date'
                          required
                        />
                      ) : (
                        <NepaliDatePicker
                          selected={instantGroupForm.start_date}
                          onChange={(d) => setInstantGroupForm({ ...instantGroupForm, start_date: d, end_date: instantGroupForm.duration_type === 'HALF_DAY' ? d : instantGroupForm.end_date })}
                          placeholderText='Select start date'
                          required
                        />
                      )}
                      {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                    </div>
                  </div>
                  {instantGroupForm.duration_type !== 'HALF_DAY' && (
                    <div className='input-group'>
                      <label className='input-label'>End Date *</label>
                      <div className='date-picker-wrapper'>
                        {dateType === 'AD' ? (
                          <DatePicker
                            selected={instantGroupForm.end_date}
                            onChange={(d) => setInstantGroupForm({ ...instantGroupForm, end_date: d })}
                            minDate={instantGroupForm.start_date}
                            className='input'
                            placeholderText='Select end date'
                            required
                          />
                        ) : (
                          <NepaliDatePicker
                            selected={instantGroupForm.end_date}
                            onChange={(d) => setInstantGroupForm({ ...instantGroupForm, end_date: d })}
                            minDate={instantGroupForm.start_date}
                            placeholderText='Select end date'
                            required
                          />
                        )}
                        {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                      </div>
                    </div>
                  )}
                </div>

                <div className='input-group'>
                  <label className='input-label'>Reason *</label>
                  <input
                    className='input'
                    type='text'
                    placeholder='Reason for instant group leave...'
                    value={instantGroupForm.reason}
                    onChange={(e) => setInstantGroupForm({ ...instantGroupForm, reason: e.target.value })}
                    required
                    maxLength={1000}
                  />
                </div>

                <div className='leave-form-actions-margin'>
                  <button type='submit' className='btn btn-gold btn-sm' disabled={submitting}>
                    <Users size={14} /> Grant Bulk Leave
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
      <ConfirmationModal
        isOpen={confirmModalConfig.isOpen}
        onClose={closeConfirmation}
        onConfirm={confirmModalConfig.onConfirm}
        title={confirmModalConfig.title}
        message={confirmModalConfig.message}
        confirmText={confirmModalConfig.confirmText}
        cancelText={confirmModalConfig.cancelText}
        type={confirmModalConfig.type}
      />
    </DashboardLayout>
  )
}
