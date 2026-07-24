import { useState, useEffect, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { 
  getAllowanceTypes, 
  createAllowanceType, 
  updateAllowanceType, 
  deleteAllowanceType 
} from '../api/allowanceTypeActions'
import { 
  getAllEmployees 
} from '../api/employeeActions'
import { 
  getEmployeeAllowances, 
  assignAllowanceToEmployee, 
  updateEmployeeAllowance, 
  deleteEmployeeAllowance 
} from '../api/employeeAllowanceActions'
import { 
  DollarSign, 
  Plus, 
  Pencil, 
  Trash2, 
  X, 
  Check, 
  Percent, 
  Users, 
  Search,
  Save,
  CheckSquare
} from 'lucide-react'
import toast from 'react-hot-toast'

function Allowances({ embed = false }) {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { allowanceTypes, loading: typesLoading } = useSelector((state) => state.allowanceTypes)
  const { employees, loading: empLoading } = useSelector((state) => state.employees)
  const { allowances: employeeAllowances, loading: allowancesLoading } = useSelector((state) => state.employeeAllowances)

  const [activeTab, setActiveTab] = useState('categories') 

const [showAddForm, setShowAddForm] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', description: '', is_taxable: true, is_percentage: false })
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [submittingCategory, setSubmittingCategory] = useState(false)

const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [empSearch, setEmpSearch] = useState('')
  const [newAssignmentForm, setNewAssignmentForm] = useState({ allowance_type_id: '', amount: '', is_recurring: true })
  const [submittingAssignment, setSubmittingAssignment] = useState(false)

  const isCompanyAdmin = ['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD'].includes(user?.role)
  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role)

  useEffect(() => {
    if (isCompanyAdmin) {
      dispatch(getAllowanceTypes())
      dispatch(getAllEmployees())
    }
  }, [dispatch, isCompanyAdmin])

  const handleSelectEmployee = useCallback((emp) => {
    setSelectedEmployee(emp)
    dispatch(getEmployeeAllowances(emp.id))
  }, [dispatch])

useEffect(() => {
    if (employees.length > 0 && !selectedEmployee) {
      const activeEmps = employees.filter(emp => emp.is_active !== false)
      if (activeEmps.length > 0) {
        handleSelectEmployee(activeEmps[0])
      }
    }
  }, [employees, selectedEmployee, handleSelectEmployee])

const handleAddCategorySubmit = async (e) => {
    e.preventDefault()
    if (!addForm.name.trim()) return
    setSubmittingCategory(true)
    const ok = await dispatch(createAllowanceType(addForm))
    setSubmittingCategory(false)
    if (ok) {
      setAddForm({ name: '', description: '', is_taxable: true, is_percentage: false })
      setShowAddForm(false)
    }
  }

  const handleEditClick = (type) => {
    setEditingId(type.id)
    setEditForm({ 
      name: type.name, 
      description: type.description || '', 
      is_taxable: type.is_taxable, 
      is_percentage: type.is_percentage, 
      is_active: type.is_active 
    })
  }

  const handleEditSave = async (id) => {
    setSubmittingCategory(true)
    const ok = await dispatch(updateAllowanceType(id, editForm))
    setSubmittingCategory(false)
    if (ok) setEditingId(null)
  }

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this allowance category? It will affect payroll validation.')) return
    dispatch(deleteAllowanceType(id))
  }

const handleAssignSubmit = async (e) => {
    e.preventDefault()
    if (!selectedEmployee) return toast.error('Please select an employee first')
    if (!newAssignmentForm.allowance_type_id || !newAssignmentForm.amount) {
      return toast.error('Please fill all assignment fields')
    }

    setSubmittingAssignment(true)
    const success = await dispatch(assignAllowanceToEmployee(selectedEmployee.id, {
      allowance_type_id: Number(newAssignmentForm.allowance_type_id),
      amount: Number(newAssignmentForm.amount),
      is_recurring: Boolean(newAssignmentForm.is_recurring)
    }))
    setSubmittingAssignment(false)

    if (success) {
      setNewAssignmentForm({ allowance_type_id: '', amount: '', is_recurring: true })
      dispatch(getEmployeeAllowances(selectedEmployee.id)) 
    }
  }

  const handleToggleAssignmentStatus = async (allowance) => {
    await dispatch(updateEmployeeAllowance(selectedEmployee.id, allowance.id, {
      is_active: !allowance.is_active
    }))
    dispatch(getEmployeeAllowances(selectedEmployee.id)) 
  }

  const handleToggleRecurrenceStatus = async (allowance) => {
    await dispatch(updateEmployeeAllowance(selectedEmployee.id, allowance.id, {
      is_recurring: !allowance.is_recurring
    }))
    dispatch(getEmployeeAllowances(selectedEmployee.id)) 
  }

  const handleDeleteAssignment = async (allowanceId) => {
    if (window.confirm('Are you sure you want to remove this allowance assignment?')) {
      await dispatch(deleteEmployeeAllowance(selectedEmployee.id, allowanceId))
      dispatch(getEmployeeAllowances(selectedEmployee.id)) 
    }
  }

const filteredEmployees = employees
    .filter(emp => emp.is_active !== false)
    .filter(emp => {
      const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase()
      const search = empSearch.toLowerCase()
      return fullName.includes(search) || (emp.email && emp.email.toLowerCase().includes(search))
    })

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

  const renderContent = () => (
    <div className='page-content page-content-viewport-locked' style={embed ? { padding: 0 } : undefined}>
      <style>{`
        .allowances-categories-scroll {
          height: calc(100vh - 200px);
          overflow-y: auto;
        }
        .allowances-assignments-grid {
          display: grid;
          grid-template-columns: 300px 1fr;
          gap: 20px;
          height: calc(100vh - 200px);
          min-height: 0;
        }
        .allowances-employee-list-panel {
          padding: 12px;
          display: flex;
          flex-direction: column;
          min-height: 0;
          height: 100%;
        }
        .allowances-details-panel {
          display: flex;
          flex-direction: column;
          gap: 20px;
          min-height: 0;
          height: 100%;
        }
        .allowances-details-columns {
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 20px;
          flex: 1;
          min-height: 0;
        }
        .allowances-assigned-pane {
          padding: 16px;
          display: flex;
          flex-direction: column;
          min-height: 0;
          height: 100%;
        }
        .allowances-new-pane {
          padding: 16px;
          height: 100%;
          overflow-y: auto;
        }
        
        @media (max-width: 1024px) {
          .allowances-assignments-grid {
            grid-template-columns: 1fr;
            height: auto;
            min-height: auto;
          }
          .allowances-employee-list-panel {
            height: 250px;
          }
          .allowances-details-panel {
            height: auto;
            min-height: auto;
          }
          .allowances-details-columns {
            grid-template-columns: 1fr;
            height: auto;
            min-height: auto;
          }
          .allowances-assigned-pane {
            height: 350px;
          }
          .allowances-new-pane {
            height: auto;
          }
          .employee-workspace-scroll {
            height: auto !important;
          }
          .allowances-categories-scroll {
            height: auto !important;
          }
        }
      `}</style>
      
      {}
      <div className="super-tabs mb-20">
        <button
          onClick={() => setActiveTab('categories')}
          className={`btn ${activeTab === 'categories' ? 'btn-gold' : 'btn-outline'}`}
        >
          <DollarSign size={14} /> Allowance Categories
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`btn ${activeTab === 'assignments' ? 'btn-gold' : 'btn-outline'}`}
        >
          <Users size={14} /> Employee Assignments
        </button>
      </div>

        {}
        {activeTab === 'categories' && (
          <div className="allowances-categories-scroll">
            <div className='card glass-panel'>
              <div className='card-header settings-card-header'>
                <div style={{ flex: 1 }}>
                  <div className='card-title'>Allowance Types & Rules</div>
                  <p className="settings-header-description">
                    Define and update global allowance categories, taxability status, and calculation metrics.
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    className='btn btn-gold btn-sm settings-btn-content'
                    onClick={() => { setShowAddForm(v => !v); setEditingId(null) }}
                  >
                    <Plus size={14} />
                    {showAddForm ? 'Cancel' : 'Add Category'}
                  </button>
                )}
              </div>

              {}
              {showAddForm && (
                <form onSubmit={handleAddCategorySubmit} className="settings-form-container" style={{ borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
                  <div className='settings-grid-layout'>
                    <div className='input-group'>
                      <label className='input-label'>Name <span className='text-red'>*</span></label>
                      <input
                        className='input'
                        placeholder='e.g. Food Allowance'
                        value={addForm.name}
                        onChange={e => setAddForm({ ...addForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className='input-group'>
                      <label className='input-label'>Description</label>
                      <input
                        className='input'
                        placeholder='Optional description'
                        value={addForm.description}
                        onChange={e => setAddForm({ ...addForm, description: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="input-group mt-12 mb-16" style={{ gridColumn: 'span 2' }}>
                    <label className="input-label" style={{ marginBottom: '6px' }}>Calculation Metric (Amount Type)</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setAddForm({ ...addForm, is_percentage: false, is_taxable: true })}
                        className={`btn ${!addForm.is_percentage ? 'btn-gold' : 'btn-outline'}`}
                        style={{ flex: 1, padding: '8px 12px', height: '36px', fontSize: '12px', justifyContent: 'center', borderRadius: '6px' }}
                      >
                        Fixed Amount
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddForm({ ...addForm, is_percentage: true, is_taxable: false })}
                        className={`btn ${addForm.is_percentage ? 'btn-gold' : 'btn-outline'}`}
                        style={{ flex: 1, padding: '8px 12px', height: '36px', fontSize: '12px', justifyContent: 'center', borderRadius: '6px' }}
                      >
                        % of Basic Salary
                      </button>
                    </div>
                  </div>
                  <div className='settings-submit-btn-wrap'>
                    <button type='submit' className='btn btn-gold btn-sm settings-btn-content' disabled={submittingCategory}>
                      <Save size={14} />
                      {submittingCategory ? 'Saving...' : 'Save Allowance Category'}
                    </button>
                  </div>
                </form>
              )}

              {}
              <div className="settings-form-container" style={{ paddingTop: showAddForm ? '16px' : undefined }}>
                {typesLoading ? (
                  <p className='text-xs text-muted'>Loading allowance categories...</p>
                ) : allowanceTypes.length === 0 ? (
                  <p className='text-xs text-muted'>No allowance types defined yet. Add one above.</p>
                ) : (
                  <div className='table-wrap'>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Description</th>
                          <th>Calculation Type</th>
                          <th>Amount Type</th>
                          <th>Active Status</th>
                          {isAdmin && <th>Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {allowanceTypes.map(type => (
                          <tr key={type.id}>
                            {editingId === type.id ? (
                              <>
                                <td>
                                  <input
                                    className='input'
                                    value={editForm.name}
                                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                    style={{ minWidth: '120px' }}
                                  />
                                </td>
                                <td>
                                  <input
                                    className='input'
                                    value={editForm.description || ''}
                                    onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                                    style={{ minWidth: '140px' }}
                                  />
                                </td>
                                <td>
                                  <div 
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', padding: '6px', borderRadius: '4px', background: editForm.is_percentage ? 'rgba(212, 175, 55, 0.1)' : 'transparent', border: editForm.is_percentage ? '1px solid var(--gold)' : '1px solid transparent' }} 
                                    onClick={() => setEditForm({ ...editForm, is_percentage: true, is_taxable: false })}
                                  >
                                    <input
                                      type='checkbox'
                                      checked={editForm.is_percentage}
                                      onChange={() => {}}
                                      style={{ cursor: 'pointer', pointerEvents: 'none' }}
                                    />
                                    <span className='text-xxs' style={{ userSelect: 'none', fontWeight: editForm.is_percentage ? '600' : 'normal' }}>% of Basic</span>
                                  </div>
                                </td>
                                <td>
                                  <div 
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', padding: '6px', borderRadius: '4px', background: editForm.is_taxable ? 'rgba(212, 175, 55, 0.1)' : 'transparent', border: editForm.is_taxable ? '1px solid var(--gold)' : '1px solid transparent' }} 
                                    onClick={() => setEditForm({ ...editForm, is_taxable: true, is_percentage: false })}
                                  >
                                    <input
                                      type='checkbox'
                                      checked={editForm.is_taxable}
                                      onChange={() => {}}
                                      style={{ cursor: 'pointer', pointerEvents: 'none' }}
                                    />
                                    <span className='text-xxs' style={{ userSelect: 'none', fontWeight: editForm.is_taxable ? '600' : 'normal' }}>Fixed Amount</span>
                                  </div>
                                </td>
                                <td>
                                  <label className='settings-day-checkbox-label' style={{ gap: '4px', justifyContent: 'center' }}>
                                    <input
                                      type='checkbox'
                                      checked={editForm.is_active}
                                      onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })}
                                    />
                                    <span className='text-xxs'>Active</span>
                                  </label>
                                </td>
                                <td className='salaries-table-actions-cell'>
                                  <button className='btn btn-gold btn-xs icon-btn' onClick={() => handleEditSave(type.id)} disabled={submittingCategory} title='Save'>
                                    <Check size={13} />
                                  </button>
                                  <button className='btn btn-outline btn-xs icon-btn' onClick={() => setEditingId(null)} title='Cancel'>
                                    <X size={13} />
                                  </button>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className='font-semibold text-xs'>{type.name}</td>
                                <td className='text-muted text-xs'>{type.description || <span className='text-muted'>—</span>}</td>
                                <td>
                                  {type.is_percentage
                                    ? <span className='badge badge-amber' style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><Percent size={10} /> % of Basic</span>
                                    : <span className='badge badge-blue' style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><DollarSign size={10} /> Fixed Amount</span>}
                                </td>
                                <td>
                                  {type.is_taxable
                                    ? <span className='badge badge-red text-xs'>Fixed Amount</span>
                                    : <span className='badge badge-green text-xs'>Fixed Amount</span>}
                                </td>
                                <td>
                                  <span className={`badge ${type.is_active ? 'badge-green' : 'badge-amber'}`}>
                                    {type.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                                {isAdmin && (
                                  <td className='salaries-table-actions-cell'>
                                    <button className='btn btn-outline btn-xs icon-btn' onClick={() => handleEditClick(type)} title='Edit'>
                                      <Pencil size={13} />
                                    </button>
                                    <button className='btn btn-danger btn-xs icon-btn' onClick={() => handleDeleteCategory(type.id)} title='Delete'>
                                      <Trash2 size={13} />
                                    </button>
                                  </td>
                                )}
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {}
        {activeTab === 'assignments' && (
          <div className="allowances-assignments-grid">
            {}
            <div className='card glass-panel allowances-employee-list-panel'>
              <div style={{ position: 'relative', marginBottom: '12px' }}>
                <input
                  type="text"
                  placeholder="Search employees..."
                  className="table-search-input w-full"
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  style={{ paddingLeft: '28px' }}
                />
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '9px', color: 'var(--text3)' }} />
              </div>

              <div className="flex-1-scroll" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {empLoading ? (
                  <p className="text-muted text-xs p-12">Loading roster...</p>
                ) : filteredEmployees.length === 0 ? (
                  <p className="text-muted text-xs p-12">No active employees found</p>
                ) : (
                  filteredEmployees.map(emp => (
                    <div
                      key={emp.id}
                      onClick={() => handleSelectEmployee(emp)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        background: selectedEmployee?.id === emp.id ? 'rgba(124, 58, 237, 0.12)' : 'transparent',
                        border: selectedEmployee?.id === emp.id ? '1px solid rgba(124, 58, 237, 0.3)' : '1px solid transparent',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                      }}
                    >
                      <div className="attn-avatar bg-avatar-gray" style={{ width: '28px', height: '28px', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'var(--surface2)', color: 'var(--text2)', fontWeight: 'bold' }}>
                        {emp.profile_picture ? (
                          <img src={emp.profile_picture} alt="Avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          `${emp.first_name?.[0] || emp.name?.[0] || '?'}`.toUpperCase()
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="text-xs font-semibold text-main text-ellipsis" style={{ whiteSpace: 'nowrap', overflow: 'hidden' }}>
                          {emp.first_name} {emp.last_name}
                        </div>
                        <div className="text-xxs text-muted text-ellipsis" style={{ whiteSpace: 'nowrap', overflow: 'hidden' }}>
                          {emp.position} • {emp.department}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {}
            <div className="allowances-details-panel">
              {selectedEmployee ? (
                <>
                  {}
                  <div className="card glass-panel" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div className="attn-avatar" style={{ width: '48px', height: '48px', fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'linear-gradient(135deg, var(--violet), var(--violet2))', color: '#fff', fontWeight: 'bold' }}>
                      {selectedEmployee.profile_picture ? (
                        <img src={selectedEmployee.profile_picture} alt="Avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      ) : (
                        `${selectedEmployee.first_name?.[0] || selectedEmployee.name?.[0] || '?'}`.toUpperCase()
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 className="text-base font-bold text-main">{selectedEmployee.first_name} {selectedEmployee.last_name}</h3>
                      <p className="text-xs text-muted">{selectedEmployee.email} • {selectedEmployee.position} ({selectedEmployee.department})</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="text-xxs text-muted">BASIC SALARY</div>
                      <div className="text-sm font-bold text-gold">NRs {Number(selectedEmployee.basic_salary).toLocaleString()}</div>
                    </div>
                  </div>

                  <div className="allowances-details-columns">
                    {}
                    <div className="card glass-panel allowances-assigned-pane">
                      <div className="card-header" style={{ marginBottom: '12px' }}>
                        <div className="card-title">Assigned Allowances</div>
                      </div>

                      <div className="flex-1-scroll">
                        {allowancesLoading ? (
                          <p className="text-muted text-xs">Loading allowances...</p>
                        ) : employeeAllowances.length === 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', opacity: 0.7 }}>
                            <CheckSquare size={32} style={{ color: 'var(--text3)', marginBottom: '8px' }} />
                            <p className="text-muted text-xs text-center">No allowances currently assigned to this employee.</p>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {employeeAllowances.map((ea) => (
                              <div
                                key={ea.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '12px 14px',
                                  background: 'rgba(255, 255, 255, 0.02)',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--radius)'
                                }}
                              >
                                <div>
                                  <div className="text-xs font-semibold text-main flex-align-center gap-8">
                                    <span>{ea.allowance_type?.name}</span>
                                    {getRecurrenceBadge(ea)}
                                  </div>
                                  <div className="text-xxs text-muted mt-2">
                                    {ea.allowance_type?.is_percentage ? 'Percentage of Basic' : 'Fixed amount'} • {ea.allowance_type?.is_taxable ? 'Flat Amount' : 'Fixed Amount'}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                  <span className="text-xs font-bold text-main">
                                    {ea.allowance_type?.is_percentage ? `${ea.amount}%` : `NRs ${Number(ea.amount).toLocaleString()}`}
                                  </span>

                                  {}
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
                                    onClick={() => handleDeleteAssignment(ea.id)}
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
                    </div>

                    {}
                    <div className="card glass-panel allowances-new-pane">
                      <div className="card-header" style={{ marginBottom: '16px' }}>
                        <div className="card-title">Assign New Allowance</div>
                      </div>

                      <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div className="input-group">
                          <label className="input-label">Select Allowance Type</label>
                          <select
                            value={newAssignmentForm.allowance_type_id}
                            onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, allowance_type_id: e.target.value })}
                            className="input w-full"
                            required
                          >
                            <option value="">-- Choose Category --</option>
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
                            {newAssignmentForm.allowance_type_id && allowanceTypes.find(t => t.id === Number(newAssignmentForm.allowance_type_id))?.is_percentage
                              ? 'Percentage Value (%)'
                              : 'Amount (NRs)'}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            placeholder={
                              newAssignmentForm.allowance_type_id && allowanceTypes.find(t => t.id === Number(newAssignmentForm.allowance_type_id))?.is_percentage
                                ? 'e.g. 10 for 10% of basic'
                                : 'e.g. 3000'
                            }
                            value={newAssignmentForm.amount}
                            onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, amount: e.target.value })}
                            className="input w-full"
                            required
                          />
                        </div>

                        <div className="input-group">
                          <label className="input-label">Allowance Frequency</label>
                          <select
                            value={newAssignmentForm.is_recurring === false ? "false" : "true"}
                            onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, is_recurring: e.target.value === "true" })}
                            className="input w-full"
                          >
                            <option value="true">Recurring (every month)</option>
                            <option value="false">One-time (only for current month)</option>
                          </select>
                        </div>

                        <button 
                          type="submit" 
                          className="btn btn-gold w-full" 
                          style={{ marginTop: '8px', justifyContent: 'center' }} 
                          disabled={submittingAssignment}
                        >
                          <Plus size={14} />
                          Assign Allowance
                        </button>
                      </form>
                    </div>
                  </div>
                </>
              ) : (
                <div className="card glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.7 }}>
                  <Users size={48} style={{ color: 'var(--text3)', marginBottom: '12px' }} />
                  <p className="text-muted text-xs">Please select an employee from the roster on the left.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )

  if (embed) {
    return renderContent()
  }

  return (
    <DashboardLayout isNonScrollable={true}>
      <div className='topbar'>
        <div className='topbar-title'>Allowances Management</div>
        <div className='flex-align-center gap-8'>
          <span className='logo-sub'>Payroll Allowances</span>
        </div>
      </div>
      {renderContent()}
    </DashboardLayout>
  )
}

export default Allowances
