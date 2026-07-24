import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import DashboardLayout from '../components/layout/DashboardLayout'
import { useSelector, useDispatch } from 'react-redux'
import { 
  getEmployeeById, 
  editEmployee, 
  terminateEmployee, 
  getTenantStructure, 
  getEmployeeSalaryHistory 
} from '../api/employeeActions'
import { getShifts } from '../api/shiftActions'
import toast from 'react-hot-toast'
import { formatDate } from '../utils/dateHelper'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'
import { 
  Calendar, 
  ArrowLeft, 
  ShieldAlert, 
  Award, 
  TrendingUp, 
  Sparkles, 
  User, 
  FileText, 
  CheckCircle,
  HelpCircle,
  Clock,
  Briefcase
} from 'lucide-react'

function EmployeeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const fileInputRef = useRef(null)

  const { user } = useSelector((state) => state.auth)
  const { selectedEmployee: employee, structure, loading } = useSelector((state) => state.employees)
  const { shifts } = useSelector((state) => state.shifts)

  const dateType = user?.date_format || 'AD'

  const [isEditing, setIsEditing] = useState(false)
  const [activeContractDoc, setActiveContractDoc] = useState(null)
  const [activeTab, setActiveTab] = useState(location.state?.tab || 'personal')
  const [salaryHistory, setSalaryHistory] = useState([])
  const [submitting, setSubmitting] = useState(false)

const [promoForm, setPromoForm] = useState({
    position: '',
    branch_id: '',
    department_id: ''
  })

const [incForm, setIncForm] = useState({
    basic_salary: '',
    salary_increment_reason: '',
    salary_increment_notes: ''
  })

const [termForm, setTermForm] = useState({
    reason: '',
    termination_date: new Date()
  })

const [confirmTermCheck, setConfirmTermCheck] = useState(false)
  const [confirmTermText, setConfirmTermText] = useState('')

const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    branch_id: '',
    department_id: '',
    position: '',
    basic_salary: '',
    bank_name: '',
    bank_account: '',
    personal_email: '',
    personal_phone: '',
    date_of_birth: null,
    join_date: null,
    contract_type: '',
    contract_document: '',
    shift_id: '',
    custom_clock_in: '',
    custom_clock_out: '',
    role: 'EMPLOYEE',
    nid_image: '',
    nagrikta_image: '',
    pan_image: '',
    driver_license_image: '',
    passport_image: '',
    profile_picture: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: '',
    qualification_certificate: '',
    qualification_document: '',
    ssf_number: '',
    voluntary_pf: false,
    cit_number: '',
    cit_contribution_amount: '',
    salary_increment_reason: '',
    salary_increment_notes: ''
  })

  const fetchSalaryHistory = async () => {
    const history = await dispatch(getEmployeeSalaryHistory(id))
    setSalaryHistory(history || [])
  }

  useEffect(() => {
    dispatch(getEmployeeById(id))
    dispatch(getTenantStructure())
    dispatch(getShifts())
    fetchSalaryHistory()
  }, [dispatch, id])

  useEffect(() => {
    if (employee) {
      setForm({
        first_name: employee.first_name || '',
        last_name: employee.last_name || '',
        phone: employee.phone || '',
        branch_id: employee.branch_id || '',
        department_id: employee.department_id || '',
        position: employee.position || '',
        basic_salary: employee.basic_salary || '',
        bank_name: employee.bank_name || '',
        bank_account: employee.bank_account || '',
        personal_email: employee.personal_email || '',
        personal_phone: employee.personal_phone || '',
        date_of_birth: employee.date_of_birth ? new Date(employee.date_of_birth) : null,
        join_date: employee.join_date ? new Date(employee.join_date) : null,
        contract_type: employee.contract_type || '',
        contract_document: employee.contract_document || '',
        shift_id: employee.shift_id || '',
        custom_clock_in: employee.custom_clock_in || '',
        custom_clock_out: employee.custom_clock_out || '',
        role: employee.role || 'EMPLOYEE',
        nid_image: employee.nid_image || '',
        nagrikta_image: employee.nagrikta_image || '',
        pan_image: employee.pan_image || '',
        driver_license_image: employee.driver_license_image || '',
        passport_image: employee.passport_image || '',
        profile_picture: employee.profile_picture || '',
        emergency_contact_name: employee.emergency_contact_name || '',
        emergency_contact_phone: employee.emergency_contact_phone || '',
        emergency_contact_relation: employee.emergency_contact_relation || '',
        qualification_certificate: employee.qualification_certificate || '',
        qualification_document: employee.qualification_document || '',
        ssf_number: employee.ssf_number || '',
        voluntary_pf: employee.voluntary_pf ?? false,
        cit_number: employee.cit_number || '',
        cit_contribution_amount: employee.cit_contribution_amount || '',
        salary_increment_reason: '',
        salary_increment_notes: ''
      })

      setPromoForm({
        position: employee.position || '',
        branch_id: employee.branch_id || '',
        department_id: employee.department_id || ''
      })

      setIncForm({
        basic_salary: employee.basic_salary || '',
        salary_increment_reason: '',
        salary_increment_notes: ''
      })
    }
  }, [employee])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleImageUpload = (e, name) => {
    const file = e.target.files[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be less than 2MB')
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, [name]: reader.result }))
    }
    reader.readAsDataURL(file)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    const formatDateObj = (date) => {
      if (!date) return null
      const d = new Date(date)
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
      return d.toISOString().split('T')[0]
    }
    const payload = {
      ...form,
      date_of_birth: form.date_of_birth ? formatDateObj(form.date_of_birth) : null,
      join_date: form.join_date ? formatDateObj(form.join_date) : null,
      branch_id: form.branch_id ? Number(form.branch_id) : null,
      department_id: form.department_id ? Number(form.department_id) : null,
      shift_id: form.shift_id ? Number(form.shift_id) : null
    }
    const success = await dispatch(editEmployee(id, payload))
    if (success) {
      setIsEditing(false)
      dispatch(getEmployeeById(id))
      fetchSalaryHistory()
    }
  }

  const handlePromotionSubmit = async (e) => {
    e.preventDefault()
    if (!promoForm.position.trim()) {
      return toast.error('Position title is required')
    }
    setSubmitting(true)
    const payload = {
      position: promoForm.position,
      branch_id: promoForm.branch_id ? Number(promoForm.branch_id) : null,
      department_id: promoForm.department_id ? Number(promoForm.department_id) : null
    }
    const success = await dispatch(editEmployee(id, payload))
    setSubmitting(false)
    if (success) {
      toast.success('Promotion processed successfully')
      dispatch(getEmployeeById(id))
    }
  }

  const handleIncrementSubmit = async (e) => {
    e.preventDefault()
    if (!incForm.basic_salary || Number(incForm.basic_salary) <= 0) {
      return toast.error('Please enter a valid basic salary')
    }
    setSubmitting(true)
    const payload = {
      basic_salary: Number(incForm.basic_salary),
      salary_increment_reason: incForm.salary_increment_reason || 'Salary Revision',
      salary_increment_notes: incForm.salary_increment_notes
    }
    const success = await dispatch(editEmployee(id, payload))
    setSubmitting(false)
    if (success) {
      toast.success('Salary increment saved')
      setIncForm(prev => ({ ...prev, salary_increment_reason: '', salary_increment_notes: '' }))
      dispatch(getEmployeeById(id))
      fetchSalaryHistory()
    }
  }

  const handleTerminateSubmit = async (e) => {
    e.preventDefault()
    if (confirmTermText.toLowerCase() !== employee.first_name.toLowerCase()) {
      return toast.error(`Please type "${employee.first_name}" to confirm deactivation`)
    }
    setSubmitting(true)
    const formatDateObj = (date) => {
      if (!date) return ''
      const d = new Date(date)
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
      return d.toISOString().split('T')[0]
    }
    const formattedDate = formatDateObj(termForm.termination_date)
    const success = await dispatch(terminateEmployee(id, termForm.reason, formattedDate))
    setSubmitting(false)
    if (success) {
      toast.success('Employee terminated successfully')
      navigate('/employees')
    }
  }

  const renderDocumentUpload = (label, fieldName, fullWidth = false) => {
    const value = form[fieldName]
    const inputId = `file-input-${fieldName}`
    return (
      <div className={`input-group mb-16 ${fullWidth ? 'salaries-grid-full-width' : ''}`}>
        <label className='input-label'>{label}</label>
        <input
          id={inputId}
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => handleImageUpload(e, fieldName)}
          className='display-none'
        />
        {value ? (
          <div className="document-upload-card">
            {value.startsWith('data:application/pdf') ? (
              <div className="pdf-doc-placeholder">PDF</div>
            ) : (
              <img src={value} alt={`${label} Preview`} />
            )}
            <div className="document-upload-card-content">
              <span className="document-upload-card-title">Document Attached</span>
              <span className="document-upload-card-sub">Uploaded successfully</span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-xs document-upload-card-remove"
              onClick={() => setForm(prev => ({ ...prev, [fieldName]: '' }))}
            >
              Remove
            </button>
          </div>
        ) : (
          <div
            onClick={() => document.getElementById(inputId)?.click()}
            className="document-dropzone"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span className="document-dropzone-title">Click to upload document</span>
            <span className="document-dropzone-sub">Max file size 2MB</span>
          </div>
        )}
      </div>
    )
  }

  if (loading || !employee) {
    return (
      <DashboardLayout>
        <div className='topbar'>
          <div className='flex-align-center gap-8'>
            <button className='btn btn-outline btn-sm icon-btn-only' onClick={() => navigate('/employees')}>
              <ArrowLeft size={16} />
            </button>
            <div className='topbar-title'>Employee Details</div>
          </div>
        </div>
        <div className='page-content'>
          <p className='text-muted'>Loading employee details...</p>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <style>{`
        /* Pulsing Glow Animation */
        @keyframes avatar-pulse-green {
          0% {
            box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6), 0 0 0 2px rgba(16, 185, 129, 0.4);
          }
          70% {
            box-shadow: 0 0 0 8px rgba(16, 185, 129, 0), 0 0 0 15px rgba(16, 185, 129, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(16, 185, 129, 0), 0 0 0 0 rgba(16, 185, 129, 0);
          }
        }
        
        .avatar-glow-active {
          animation: avatar-pulse-green 2s infinite;
          border: 3px solid #10B981 !important;
          transition: all 0.3s ease;
        }

        .avatar-glow-terminated {
          border: 3px solid #EF4444 !important;
          filter: grayscale(0.5);
          opacity: 0.85;
          box-shadow: 0 0 12px rgba(239, 68, 68, 0.2);
          transition: all 0.3s ease;
        }

        /* Glassmorphism sidebar effects */
        .glass-sidebar-wrap {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: var(--radius-md);
          padding: 24px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        /* Custom premium tabs */
        .premium-nav-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          width: 100%;
          background: transparent;
          border: none;
          border-left: 3px solid transparent;
          color: var(--text-muted);
          font-weight: 500;
          text-align: left;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
          cursor: pointer;
        }
        .premium-nav-btn:hover {
          background: rgba(212, 175, 55, 0.04);
          color: var(--text);
          padding-left: 20px;
        }
        .premium-nav-btn.active {
          background: rgba(212, 175, 55, 0.08);
          border-left-color: var(--gold);
          color: var(--gold);
          font-weight: 600;
          box-shadow: inset 4px 0 12px -4px rgba(212, 175, 55, 0.2);
        }

        /* Timeline improvements */
        .premium-timeline-item {
          position: relative;
          padding-left: 28px;
          margin-bottom: 24px;
          border-left: 2px solid rgba(212, 175, 55, 0.15);
        }
        .premium-timeline-node {
          position: absolute;
          left: -7px;
          top: 4px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--gold);
          box-shadow: 0 0 10px rgba(212, 175, 55, 0.6);
          transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .premium-timeline-item:hover .premium-timeline-node {
          transform: scale(1.35);
        }

        /* Danger zone dynamic card styling */
        .danger-zone-card {
          background: linear-gradient(135deg, var(--bg2), rgba(239, 68, 68, 0.02)) !important;
          border: 1px dashed rgba(239, 68, 68, 0.25) !important;
          box-shadow: 0 4px 30px rgba(239, 68, 68, 0.04);
          transition: all 0.5s ease;
        }

        .danger-zone-glow-text {
          text-shadow: 0 0 8px rgba(239, 68, 68, 0.15);
        }

        /* Growth Sparkline Badge */
        .growth-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: rgba(16, 185, 129, 0.1);
          color: #10B981;
          border: 1px solid rgba(16, 185, 129, 0.2);
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.02em;
        }
      `}</style>

      <div className='topbar'>
        <div className='flex-align-center gap-12'>
          <button className='btn btn-outline btn-sm icon-btn-only' onClick={() => navigate('/employees')}>
            <ArrowLeft size={16} />
          </button>
          <div className='topbar-title'>Employee Profile: {employee.first_name} {employee.last_name}</div>
        </div>
      </div>

      <div className='page-content page-content-profile'>
        <div className='profile-layout'>

          {}
          <div className='profile-sidebar glass-sidebar-wrap'>
            <div className='profile-sidebar-avatar-wrap'>
              <div className={`profile-sidebar-avatar ${employee.is_active ? 'avatar-glow-active' : 'avatar-glow-terminated'}`}>
                {form.profile_picture ? (
                  <img src={form.profile_picture} alt="Profile" />
                ) : (
                  <span>{form.first_name?.[0]}{form.last_name?.[0]}</span>
                )}
              </div>
            </div>

            <div className='profile-sidebar-name'>{form.first_name} {form.last_name}</div>
            <div className='profile-sidebar-role'>{form.position || 'Employee'}</div>
            
            <div style={{ textAlign: 'center', marginTop: '6px', marginBottom: '16px' }}>
              <span className={`badge ${employee.is_active ? 'badge-green' : 'badge-red'}`} style={{ fontSize: '10px', padding: '3px 10px' }}>
                {employee.is_active ? '● Active' : '● Terminated'}
              </span>
            </div>

            <div className='profile-nav-menu' style={{ width: '100%' }}>
              <button
                type="button"
                className={`premium-nav-btn ${activeTab === 'personal' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('personal');
                  setIsEditing(false);
                }}
              >
                <User size={16} />
                Personal Details
              </button>

              <button
                type="button"
                className={`premium-nav-btn ${activeTab === 'documents' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('documents');
                  setIsEditing(false);
                }}
              >
                <FileText size={16} />
                Identification Docs
              </button>

              <button
                type="button"
                className={`premium-nav-btn ${activeTab === 'qualifications' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('qualifications');
                  setIsEditing(false);
                }}
              >
                <Award size={16} />
                Qualifications
              </button>

              <button
                type="button"
                className={`premium-nav-btn ${activeTab === 'employment' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('employment');
                  setIsEditing(false);
                }}
              >
                <Briefcase size={16} />
                Employment Details
              </button>

              <button
                type="button"
                className={`premium-nav-btn ${activeTab === 'promotion' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('promotion');
                  setIsEditing(false);
                }}
              >
                <TrendingUp size={16} />
                Promotion & Revision
              </button>

              <button
                type="button"
                className={`premium-nav-btn ${activeTab === 'terminate' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('terminate');
                  setIsEditing(false);
                }}
                disabled={!employee.is_active}
                style={!employee.is_active ? { opacity: 0.5, cursor: 'not-allowed' } : { color: 'var(--red)' }}
              >
                <ShieldAlert size={16} />
                Terminate Account
              </button>
            </div>
          </div>

          {}
          <div className={`profile-content-card ${activeTab === 'terminate' ? 'danger-zone-card' : ''}`}>

            {}
            <div className='profile-content-header'>
              <h3 className='text-capitalize'>
                {activeTab === 'personal' && 'Personal & Emergency Details'}
                {activeTab === 'documents' && 'Identification & Documents'}
                {activeTab === 'qualifications' && 'Qualifications & Certificates'}
                {activeTab === 'employment' && 'Employment Information'}
                {activeTab === 'promotion' && 'Promotions & Salary Revision'}
                {activeTab === 'terminate' && 'Termination of Service'}
              </h3>

              <div>
                {activeTab !== 'promotion' && activeTab !== 'terminate' && activeTab !== 'salaryHistory' && (
                  !isEditing ? (
                    <button className='btn btn-outline btn-sm' onClick={() => setIsEditing(true)}>
                      Edit Details
                    </button>
                  ) : (
                    <div className='flex-align-center gap-10'>
                      <button className='btn btn-gold btn-sm' onClick={handleUpdate}>
                        Save
                      </button>
                      <button className='btn btn-outline btn-sm' onClick={() => {
                        setIsEditing(false);
                        dispatch(getEmployeeById(id)); 
                      }}>
                        Cancel
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>

            {}
            <div className='profile-content-body'>
              {isEditing ? (
                
                <form onSubmit={handleUpdate} className='grid-2'>

                  {activeTab === 'personal' && (
                    <>
                      {}
                      <div className='input-group salaries-grid-full-width flex-align-center gap-20 mb-20'>
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="avatar-upload-container"
                        >
                          {form.profile_picture ? (
                            <img src={form.profile_picture} alt="Profile" className='user-avatar-img' />
                          ) : (
                            <span className='avatar-text-span'>
                              {form.first_name?.[0]}{form.last_name?.[0]}
                            </span>
                          )}
                          <div className="avatar-edit-overlay">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='profile-edit-avatar-icon'>
                              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                              <circle cx="12" cy="13" r="4"/>
                            </svg>
                            EDIT
                          </div>
                        </div>

                        <div>
                          <label className='input-label mb-6'>Profile Picture</label>
                          <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            onChange={(e) => handleImageUpload(e, 'profile_picture')}
                            className='display-none'
                          />
                          <div className='salaries-actions-row'>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              Upload Photo
                            </button>
                            {form.profile_picture && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm btn-remove-red"
                                onClick={() => setForm(prev => ({ ...prev, profile_picture: '' }))}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <p className='text-muted mt-6 text-xs'>JPG, PNG or GIF. Max size 2MB.</p>
                        </div>
                      </div>

                      <div className='input-group'>
                        <label className='input-label'>First Name</label>
                        <input className='input' name='first_name' value={form.first_name} onChange={handleChange} required />
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Last Name</label>
                        <input className='input' name='last_name' value={form.last_name} onChange={handleChange} required />
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Phone Number</label>
                        <input className='input' name='phone' value={form.phone} onChange={handleChange} />
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Personal Email</label>
                        <input className='input' type="email" name='personal_email' value={form.personal_email} onChange={handleChange} />
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Personal Phone</label>
                        <input className='input' name='personal_phone' value={form.personal_phone} onChange={handleChange} />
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
                              minDate={new Date(1950, 0, 1)}
                              showYearDropdown
                              showMonthDropdown
                              dropdownMode="select"
                              peekNextMonth
                            />
                          ) : (
                            <NepaliDatePicker
                              selected={form.date_of_birth}
                              onChange={(date) => setForm({ ...form, date_of_birth: date })}
                              placeholderText='Select date of birth'
                              minDate={new Date(1950, 0, 1)}
                              maxDate={new Date()}
                            />
                          )}
                          {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                        </div>
                      </div>

                      <div className='card-header salaries-grid-full-width mt-10'>
                        <div className='card-title'>Emergency Contact Info</div>
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Contact Name</label>
                        <input className='input' name='emergency_contact_name' value={form.emergency_contact_name} onChange={handleChange} />
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Contact Phone</label>
                        <input className='input' name='emergency_contact_phone' value={form.emergency_contact_phone} onChange={handleChange} />
                      </div>
                      <div className='input-group salaries-grid-full-width'>
                        <label className='input-label'>Relation</label>
                        <input className='input' name='emergency_contact_relation' value={form.emergency_contact_relation} onChange={handleChange} placeholder="e.g. Spouse, Father, Friend" />
                      </div>

                      <div className='card-header salaries-grid-full-width mt-10'>
                        <div className='card-title'>Bank Information</div>
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Bank Name</label>
                        <input className='input' name='bank_name' value={form.bank_name} onChange={handleChange} />
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Bank Account Number</label>
                        <input className='input' name='bank_account' value={form.bank_account} onChange={handleChange} />
                      </div>
                    </>
                  )}

                  {activeTab === 'documents' && (
                    <div className='salaries-grid-full-width'>
                      <div className='profile-doc-grid'>
                        {renderDocumentUpload('National ID (NID) Image', 'nid_image')}
                        {renderDocumentUpload('Nagrikta (Citizenship) Image', 'nagrikta_image')}
                        {renderDocumentUpload('PAN Card Image', 'pan_image')}
                        {renderDocumentUpload("Driver's License Image", 'driver_license_image')}
                      </div>
                      {renderDocumentUpload('Passport Image', 'passport_image', true)}
                    </div>
                  )}

                  {activeTab === 'qualifications' && (
                    <div className='salaries-grid-full-width'>
                      <div className='profile-doc-grid'>
                        {renderDocumentUpload('Qualification Certificate', 'qualification_certificate')}
                        {renderDocumentUpload('Qualification Document', 'qualification_document')}
                      </div>
                    </div>
                  )}

                  {activeTab === 'employment' && (
                    <>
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
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Basic Salary (NRs)</label>
                        <input className='input' name='basic_salary' type='number' value={form.basic_salary} onChange={handleChange} required />
                      </div>
                      {Number(form.basic_salary) !== Number(employee.basic_salary) && (
                        <>
                          <div className='input-group'>
                            <label className='input-label'>Increment/Revision Reason *</label>
                            <input
                              className='input'
                              name='salary_increment_reason'
                              value={form.salary_increment_reason}
                              onChange={handleChange}
                              placeholder="e.g. Promotion, Market Adjustment"
                              required
                            />
                          </div>
                          <div className='input-group salaries-grid-full-width'>
                            <label className='input-label'>Increment/Revision Notes</label>
                            <textarea
                              className='input'
                              name='salary_increment_notes'
                              value={form.salary_increment_notes}
                              onChange={handleChange}
                              placeholder="Add any context or comments regarding this revision..."
                              rows={2}
                            />
                          </div>
                        </>
                      )}
                      <div className='input-group'>
                        <label className='input-label'>Join Date</label>
                        <div className='date-picker-wrapper'>
                          {dateType === 'AD' ? (
                            <DatePicker
                              selected={form.join_date}
                              onChange={(date) => setForm({ ...form, join_date: date })}
                              className='input'
                              placeholderText='Select join date'
                              dateFormat='yyyy-MM-dd'
                            />
                          ) : (
                            <NepaliDatePicker
                              selected={form.join_date}
                              onChange={(date) => setForm({ ...form, join_date: date })}
                              placeholderText='Select join date'
                            />
                          )}
                          {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                        </div>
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
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>Assign Shift</label>
                        <select className='input' name='shift_id' value={form.shift_id} onChange={handleChange}>
                          <option value=''>Global / Default Settings</option>
                          {shifts.map(shift => (
                            <option key={shift.id} value={shift.id}>{shift.name} ({shift.start_time} - {shift.end_time})</option>
                          ))}
                        </select>
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>System Role</label>
                        <select className='input' name='role' value={form.role} onChange={handleChange}>
                          <option value='EMPLOYEE'>Employee</option>
                          <option value='HR'>HR (Branch Admin)</option>
                          <option value='DEPARTMENT_HEAD'>Department Head</option>
                        </select>
                      </div>

                      <div className='card-header salaries-grid-full-width mt-10'>
                        <div className='card-title'>Custom Shift Overrides</div>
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
                      </div>

                      <div className='card-header salaries-grid-full-width mt-10'>
                        <div className='card-title'>SSF & CIT Parameters</div>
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
                      <div className='input-group salaries-grid-full-width'>
                        <label className='input-label'>CIT Monthly Contribution (NRs)</label>
                        <input className='input' name='cit_contribution_amount' type='number' value={form.cit_contribution_amount} onChange={handleChange} placeholder='e.g. 5000' />
                      </div>
                      <div className='input-group salaries-grid-full-width flex-align-center gap-10 mt-10' style={{ display: 'flex', alignItems: 'center' }}>
                        <input 
                          type="checkbox" 
                          id="voluntary_pf" 
                          name="voluntary_pf" 
                          checked={form.voluntary_pf} 
                          onChange={(e) => setForm(prev => ({ ...prev, voluntary_pf: e.target.checked }))} 
                          style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                        />
                        <label htmlFor="voluntary_pf" style={{ fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: '#fff' }}>
                          Voluntarily Enroll in Provident Fund (PF) (Deducts 10% from basic salary)
                        </label>
                      </div>

                      {renderDocumentUpload('Contract Document', 'contract_document', true)}
                    </>
                  )}
                </form>
              ) : (
                
                <div className='grid-2 gap-20'>

                  {activeTab === 'personal' && (
                    <>
                      <div>
                        <p className='text-muted mb-4 text-xs'>First Name</p>
                        <p className='font-medium'>{employee.first_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Last Name</p>
                        <p className='font-medium'>{employee.last_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Phone</p>
                        <p className='font-medium'>{employee.phone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Personal Email</p>
                        <p className='font-medium'>{employee.personal_email || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Personal Phone</p>
                        <p className='font-medium'>{employee.personal_phone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Date of Birth</p>
                        <p className='font-medium'>{employee.date_of_birth ? formatDate(employee.date_of_birth, user?.date_format) : 'Not provided'}</p>
                      </div>

                      <div className='salaries-grid-full-width border-top-1 pt-16 mt-10'>
                        <h4 className='mb-12'>Emergency Contact Details</h4>
                        <div className='grid-2 gap-16'>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Contact Name</p>
                            <p className='font-medium'>{employee.emergency_contact_name || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Contact Phone</p>
                            <p className='font-medium'>{employee.emergency_contact_phone || 'Not provided'}</p>
                          </div>
                          <div className='salaries-grid-full-width'>
                            <p className='text-muted mb-4 text-xs'>Relation</p>
                            <p className='font-medium'>{employee.emergency_contact_relation || 'Not provided'}</p>
                          </div>
                        </div>
                      </div>

                      <div className='salaries-grid-full-width border-top-1 pt-16 mt-10'>
                        <h4 className='mb-12'>Bank Information</h4>
                        <div className='grid-2 gap-16'>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Bank Name</p>
                            <p className='font-medium'>{employee.bank_name || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Bank Account Number</p>
                            <p className='font-medium'>{employee.bank_account || 'Not provided'}</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'documents' && (
                    <div className='salaries-grid-full-width'>
                      <div className='profile-doc-grid'>
                        <div>
                          <p className='text-muted mb-4 text-xs'>National ID (NID)</p>
                          {employee.nid_image ? (
                            <img src={employee.nid_image} alt="NID Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Nagrikta (Citizenship)</p>
                          {employee.nagrikta_image ? (
                            <img src={employee.nagrikta_image} alt="Nagrikta Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>PAN Card</p>
                          {employee.pan_image ? (
                            <img src={employee.pan_image} alt="PAN Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Driver's License</p>
                          {employee.driver_license_image ? (
                            <img src={employee.driver_license_image} alt="Driver's License" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                      </div>
                      <div className='mt-20'>
                        <p className='text-muted mb-4 text-xs'>Passport</p>
                        {employee.passport_image ? (
                          <img src={employee.passport_image} alt="Passport Document" className='profile-doc-preview mt-4' />
                        ) : (
                          <p className='profile-doc-empty-text'>No document uploaded</p>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'qualifications' && (
                    <div className='salaries-grid-full-width'>
                      <div className='profile-doc-grid'>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Qualification Certificate</p>
                          {employee.qualification_certificate ? (
                            <img src={employee.qualification_certificate} alt="Qualification Certificate" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Qualification Document</p>
                          {employee.qualification_document ? (
                            <img src={employee.qualification_document} alt="Qualification Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'employment' && (
                    <>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Branch</p>
                        <p className='font-medium'>{employee.branch || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Department</p>
                        <p className='font-medium'>{employee.department || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Position</p>
                        <p className='font-medium'>{employee.position || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Join Date</p>
                        <p className='font-medium'>{formatDate(employee.join_date, user?.date_format)}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Basic Salary</p>
                        <p className='font-medium text-green'>Rs. {parseFloat(employee.basic_salary || 0).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Employment Status</p>
                        <span className={`badge ${employee.is_active ? 'badge-green' : 'badge-red'}`}>
                          {employee.is_active ? 'Active' : 'Terminated'}
                        </span>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Contract Type</p>
                        <p className='font-medium'>{employee.contract_type || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Shift</p>
                        <p className='font-medium'>{employee.shift?.name || 'Default'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>System Role</p>
                        <p className='font-medium'>{employee.role || 'EMPLOYEE'}</p>
                      </div>

                      <div className='salaries-grid-full-width border-top-1 pt-16 mt-10'>
                        <h4 className='mb-12'>SSF & CIT Parameters</h4>
                        <div className='grid-3 gap-16'>
                          <div>
                            <p className='text-muted mb-4 text-xs'>SSF Number</p>
                            <p className='font-medium'>{employee.ssf_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>CIT Number</p>
                            <p className='font-medium'>{employee.cit_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>CIT Monthly Contribution</p>
                            <p className='font-medium text-gold'>Rs. {parseFloat(employee.cit_contribution_amount || 0).toLocaleString()}</p>
                          </div>
                          <div className='salaries-grid-full-width mt-10'>
                            <p className='text-muted mb-4 text-xs'>Voluntary PF Enrollment</p>
                            <span className={`badge ${employee.voluntary_pf ? 'badge-green' : 'badge-red'}`}>
                              {employee.voluntary_pf ? 'Enrolled (Voluntary 10% PF)' : 'Not Enrolled'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {employee.contract_document && (
                        <div className='salaries-grid-full-width mt-10'>
                          <p className='text-muted mb-4 text-xs'>Contract Document</p>
                          <button
                            type="button"
                            className="contract-badge"
                            onClick={() => setActiveContractDoc(employee.contract_document)}
                          >
                            📄 View Contract Document
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  {activeTab === 'promotion' && (
                    <div className="salaries-grid-full-width" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        {/* Designation Promotion Card */}
                        <div className='card p-20' style={{ background: 'rgba(255, 255, 255, 0.01)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <h4 className='text-md font-semibold text-main mb-16 flex-align-center gap-8'>
                            <Award size={18} className='text-gold' /> Job Title & Department Promotion
                          </h4>
                          <form onSubmit={handlePromotionSubmit} className='grid-2 gap-12'>
                            <div className='input-group salaries-grid-full-width'>
                              <label className='input-label'>New Job Position / Title</label>
                              <input
                                className='input'
                                value={promoForm.position}
                                onChange={(e) => setPromoForm({ ...promoForm, position: e.target.value })}
                                placeholder='e.g. Senior Software Engineer'
                                required
                              />
                            </div>
                            <div className='input-group'>
                              <label className='input-label'>Branch Assignment</label>
                              <select
                                className='input'
                                value={promoForm.branch_id}
                                onChange={(e) => setPromoForm({ ...promoForm, branch_id: e.target.value, department_id: '' })}
                                required
                              >
                                <option value=''>Select Branch</option>
                                {structure.map(b => (
                                  <option key={b.id} value={b.id}>{b.name}</option>
                                ))}
                              </select>
                            </div>
                            <div className='input-group'>
                              <label className='input-label'>Department Assignment</label>
                              <select
                                className='input'
                                value={promoForm.department_id}
                                onChange={(e) => setPromoForm({ ...promoForm, department_id: e.target.value })}
                                required
                                disabled={!promoForm.branch_id}
                              >
                                <option value=''>Select Department</option>
                                {structure.find(b => b.id === Number(promoForm.branch_id))?.departments.map(d => (
                                  <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                              </select>
                            </div>

                            <div className='salaries-grid-full-width flex-align-end mt-12' style={{ justifyContent: 'flex-end' }}>
                              <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>
                                Update Designation
                              </button>
                            </div>
                          </form>
                        </div>

                        {/* Salary Increment Card */}
                        <div className='card p-20' style={{ background: 'rgba(255, 255, 255, 0.01)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <h4 className='text-md font-semibold text-main mb-16 flex-align-center gap-8'>
                            <TrendingUp size={18} className='text-green' /> Salary Increment & Adjustment
                          </h4>
                          <form onSubmit={handleIncrementSubmit} className='grid-2 gap-12'>
                            <div className='input-group salaries-grid-full-width'>
                              <label className='input-label'>New Monthly Basic Salary (NRs)</label>
                              <input
                                type='number'
                                className='input'
                                value={incForm.basic_salary}
                                onChange={(e) => setIncForm({ ...incForm, basic_salary: e.target.value })}
                                placeholder='e.g. 75000'
                                required
                              />
                            </div>
                            <div className='input-group salaries-grid-full-width'>
                              <label className='input-label'>Revision Reason / Description *</label>
                              <input
                                className='input'
                                value={incForm.salary_increment_reason}
                                onChange={(e) => setIncForm({ ...incForm, salary_increment_reason: e.target.value })}
                                placeholder='e.g. Performance Bonus, Annual Appraisal'
                                required
                              />
                            </div>
                            <div className='input-group salaries-grid-full-width'>
                              <label className='input-label'>Increment Notes & Context</label>
                              <textarea
                                className='input'
                                value={incForm.salary_increment_notes}
                                onChange={(e) => setIncForm({ ...incForm, salary_increment_notes: e.target.value })}
                                placeholder='Provide extra notes regarding this increment...'
                                rows={2}
                              />
                            </div>

                            <div className='salaries-grid-full-width flex-align-end mt-12' style={{ justifyContent: 'flex-end' }}>
                              <button type="submit" className="btn btn-gold btn-sm" disabled={submitting}>
                                Adjust Salary
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>

                      {/* Redesigned Premium timeline */}
                      <div className='card p-24' style={{ border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <div className='flex-space-between mb-16' style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h4 className='text-sm font-semibold text-main' style={{ margin: 0 }}>Salary Revision Log Timeline</h4>
                          {(() => {
                            if (!salaryHistory || salaryHistory.length <= 1) return null;
                            const initial = parseFloat(salaryHistory[salaryHistory.length - 1].basic_salary || 0);
                            const current = parseFloat(employee.basic_salary || 0);
                            if (initial === 0 || initial === current) return null;
                            const pct = (((current - initial) / initial) * 100).toFixed(1);
                            return (
                              <span className='growth-badge'>
                                <Sparkles size={12} /> +{pct}% Growth since onboarding
                              </span>
                            );
                          })()}
                        </div>
                        <div className='salary-history-timeline'>
                          {salaryHistory.length === 0 ? (
                            <p className='text-muted text-xs'>No salary revisions have been logged yet.</p>
                          ) : (
                            <div className='timeline-container' style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {salaryHistory.map((item) => (
                                <div key={item.id} className='premium-timeline-item'>
                                  <div className='premium-timeline-node' />
                                  <div className='timeline-content card p-16' style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255, 255, 255, 0.04)' }}>
                                    <div className='flex-space-between mb-4' style={{ display: 'flex', justifyContent: 'space-between' }}>
                                      <span className='font-bold text-md text-green' style={{ color: '#10B981', fontSize: '14px' }}>
                                        Rs. {parseFloat(item.basic_salary).toLocaleString()}
                                      </span>
                                      <span className='text-xxs text-muted' style={{ fontSize: '11px' }}>
                                        {formatDate(item.increment_date, user?.date_format)}
                                      </span>
                                    </div>
                                    <div className='text-xs font-semibold text-muted mb-4'>
                                      Reason: <span className='text-main' style={{ color: 'var(--text)' }}>{item.reason || 'Salary Revision'}</span>
                                    </div>
                                    {item.notes && (
                                      <p className='text-xxs text-muted border-top-1 pt-8 mt-8 italic' style={{ fontSize: '11px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                        "{item.notes}"
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'terminate' && (
                    <div className="salaries-grid-full-width">
                      <div className='card p-24 border-red-dim bg-red-dim-bg' style={{ background: 'rgba(239, 68, 68, 0.02)', border: '1px dashed rgba(239, 68, 68, 0.3)', borderRadius: 'var(--radius-md)' }}>
                        <div className='flex-align-center gap-12 mb-16 text-red' style={{ color: '#EF4444', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <ShieldAlert size={28} className="danger-zone-glow-text" />
                          <h4 className='text-lg font-bold danger-zone-glow-text' style={{ margin: 0 }}>DANGER ZONE: Terminate Employee Account</h4>
                        </div>
                        <p className='text-xs text-muted mb-20' style={{ lineHeight: '1.6', fontSize: '12px' }}>
                          Terminating an employee will instantly block system access for this employee account, revoke active login tokens, deactivate payroll generation drafts, and mark their status as deactivated. This operation is non-reversible.
                        </p>

                        <form onSubmit={handleTerminateSubmit} className='grid-2 gap-16'>
                          <div className='input-group'>
                            <label className='input-label'>Termination Effective Date</label>
                            <div className='date-picker-wrapper'>
                              {dateType === 'AD' ? (
                                <DatePicker
                                  selected={termForm.termination_date}
                                  onChange={(date) => setTermForm({ ...termForm, termination_date: date })}
                                  className='input'
                                  dateFormat='yyyy-MM-dd'
                                  required
                                />
                              ) : (
                                <NepaliDatePicker
                                  selected={termForm.termination_date}
                                  onChange={(date) => setTermForm({ ...termForm, termination_date: date })}
                                  required
                                />
                              )}
                              {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
                            </div>
                          </div>
                          
                          <div className='input-group'>
                            <label className='input-label'>Termination Reason / Remarks</label>
                            <input
                              className='input'
                              value={termForm.reason}
                              onChange={(e) => setTermForm({ ...termForm, reason: e.target.value })}
                              placeholder='e.g. Voluntary resignation, contract completion'
                              required
                            />
                          </div>

                          {/* Security Confirmation Step */}
                          <div className='salaries-grid-full-width mt-12 p-16' style={{ background: 'rgba(0, 0, 0, 0.2)', border: '1px solid rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }}>
                            <h5 className='text-xs font-semibold mb-8' style={{ color: 'var(--text)' }}>Deactivation Authorization Lock</h5>
                            <label className="checkbox-wrap mb-12" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
                              <input
                                type="checkbox"
                                checked={confirmTermCheck}
                                onChange={(e) => setConfirmTermCheck(e.target.checked)}
                              />
                              <span className="text-xs text-muted">I acknowledge that this action will lock the user account of {employee.first_name} {employee.last_name} permanently.</span>
                            </label>
                            
                            <div className="input-group mb-0" style={{ maxWidth: '400px' }}>
                              <label className="input-label" style={{ fontSize: '11px' }}>Type "<span className="font-bold text-main">{employee.first_name}</span>" to confirm:</label>
                              <input
                                className="input"
                                style={{ background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                                value={confirmTermText}
                                onChange={(e) => setConfirmTermText(e.target.value)}
                                placeholder={`Verify by typing: ${employee.first_name}`}
                                disabled={!confirmTermCheck}
                              />
                            </div>
                          </div>

                          <div className='salaries-grid-full-width mt-12 flex-align-end' style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="submit"
                              className="btn btn-danger btn-sm"
                              disabled={submitting || !confirmTermCheck || confirmTermText.toLowerCase() !== employee.first_name.toLowerCase()}
                              style={!(confirmTermCheck && confirmTermText.toLowerCase() === employee.first_name.toLowerCase()) ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
                            >
                              Confirm Deactivation & Terminate
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

          </div>

        </div>
      </div>

      {activeContractDoc && (
        <div className="contract-modal-overlay" onClick={() => setActiveContractDoc(null)}>
          <div className="contract-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contract-modal-header">
              <h3>Contract Document</h3>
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
    </DashboardLayout>
  )
}

export default EmployeeDetail
