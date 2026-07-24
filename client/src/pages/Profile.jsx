import { useState, useEffect, useRef } from 'react'
import DashboardLayout from '../components/layout/DashboardLayout'
import { useSelector, useDispatch } from 'react-redux'
import { getMyProfile, updateMyProfile } from '../api/employeeActions'
import toast from 'react-hot-toast'
import { formatDate } from '../utils/dateHelper'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'
import { Calendar } from 'lucide-react'

function Profile() {
  const dispatch = useDispatch()
  const fileInputRef = useRef(null)
  const { user } = useSelector((state) => state.auth)
  const { myProfile: profile, loading } = useSelector((state) => state.employees)
  
  const dateType = user?.date_format || 'AD'

  const [isEditing, setIsEditing] = useState(false)
  const [activeContractDoc, setActiveContractDoc] = useState(null)
  const [activeTab, setActiveTab] = useState('personal')
  
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    bank_name: '',
    bank_account: '',
    personal_email: '',
    personal_phone: '',
    date_of_birth: null,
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
    pf_number: '',
    voluntary_pf: false,
    cit_number: '',
    cit_contribution_amount: ''
  })

  useEffect(() => {
    dispatch(getMyProfile())
  }, [dispatch])

  useEffect(() => {
    if (profile) {
      setForm({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        phone: profile.phone || '',
        bank_name: profile.bank_name || '',
        bank_account: profile.bank_account || '',
        personal_email: profile.personal_email || '',
        personal_phone: profile.personal_phone || '',
        date_of_birth: profile.date_of_birth ? new Date(profile.date_of_birth) : null,
        nid_image: profile.nid_image || '',
        nagrikta_image: profile.nagrikta_image || '',
        pan_image: profile.pan_image || '',
        driver_license_image: profile.driver_license_image || '',
        passport_image: profile.passport_image || '',
        profile_picture: profile.profile_picture || '',
        emergency_contact_name: profile.emergency_contact_name || '',
        emergency_contact_phone: profile.emergency_contact_phone || '',
        emergency_contact_relation: profile.emergency_contact_relation || '',
        qualification_certificate: profile.qualification_certificate || '',
        qualification_document: profile.qualification_document || '',
        ssf_number: profile.ssf_number || '',
        pf_number: profile.pf_number || '',
        voluntary_pf: profile.voluntary_pf ?? false,
        cit_number: profile.cit_number || '',
        cit_contribution_amount: profile.cit_contribution_amount || ''
      })
    }
  }, [profile])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleImageUpload = (e, name) => {
    const file = e.target.files[0]
    if (!file) return
    
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB')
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
      date_of_birth: form.date_of_birth ? formatDateObj(form.date_of_birth) : null
    }
    const success = await dispatch(updateMyProfile(payload))
    if (success) {
      setIsEditing(false)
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
          accept="image/*" 
          onChange={(e) => handleImageUpload(e, fieldName)} 
          className='display-none'
        />
        {value ? (
          <div className="document-upload-card">
            <img src={value} alt={`${label} Preview`} />
            <div className="document-upload-card-content">
              <span className="document-upload-card-title">Document Attached</span>
              <span className="document-upload-card-sub">Image uploaded successfully</span>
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
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            <span className="document-dropzone-title">Click to upload document</span>
            <span className="document-dropzone-sub">Max file size 2MB</span>
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className='topbar'>
          <div className='topbar-title'>My Profile</div>
        </div>
        <div className='page-content'>
          <p className='text-muted'>Loading profile...</p>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>My Profile</div>
      </div>

      <div className='page-content page-content-profile'>
        <div className='profile-layout'>
          
          {}
          <div className='profile-sidebar'>
            <div className='profile-sidebar-avatar-wrap'>
              <div className='profile-sidebar-avatar'>
                {profile?.profile_picture ? (
                  <img src={profile.profile_picture} alt="Profile" />
                ) : (
                  <span>{profile?.first_name?.[0]}{profile?.last_name?.[0]}</span>
                )}
              </div>
            </div>
            
            <div className='profile-sidebar-name'>{profile?.first_name} {profile?.last_name}</div>
            <div className='profile-sidebar-role'>{profile?.position || 'Employee'}</div>
            
            <div className='profile-nav-menu'>
              <button 
                type="button" 
                className={`profile-nav-btn ${activeTab === 'personal' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('personal');
                  setIsEditing(false);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                Personal Details
              </button>
              
              <button 
                type="button" 
                className={`profile-nav-btn ${activeTab === 'documents' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('documents');
                  setIsEditing(false);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                Identification Docs
              </button>

              <button 
                type="button" 
                className={`profile-nav-btn ${activeTab === 'qualifications' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('qualifications');
                  setIsEditing(false);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                  <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
                </svg>
                Qualifications
              </button>
              
              <button 
                type="button" 
                className={`profile-nav-btn ${activeTab === 'employment' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('employment');
                  setIsEditing(false);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                Employment Details
              </button>
            </div>
          </div>
          
          {}
          <div className='profile-content-card'>
            
            {}
            <div className='profile-content-header'>
              <h3 className='text-capitalize'>
                {activeTab === 'personal' && 'Personal & Emergency Details'}
                {activeTab === 'documents' && 'Identification & Documents'}
                {activeTab === 'qualifications' && 'Qualifications & Certificates'}
                {activeTab === 'employment' && 'Employment Information'}
              </h3>
              
              {activeTab !== 'employment' && (
                <div>
                  {!isEditing ? (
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
                        dispatch(getMyProfile()); 
                      }}>
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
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
                              showMonthYearPicker={false}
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
                        <span className='input-hint text-muted'>Your date of birth</span>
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

                      <div className='card-header salaries-grid-full-width mt-10'>
                        <div className='card-title'>CIT & SSF Details</div>
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>SSF Number</label>
                        <input className='input input-disabled' name='ssf_number' value={form.ssf_number} disabled />
                        <span className='input-hint text-muted'>Managed by HR/Admin</span>
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>PF Number</label>
                        <input className='input input-disabled' name='pf_number' value={form.pf_number} disabled />
                        <span className='input-hint text-muted'>Managed by HR/Admin</span>
                      </div>
                      <div className='input-group'>
                        <label className='input-label'>CIT Number</label>
                        <input className='input input-disabled' name='cit_number' value={form.cit_number} disabled />
                        <span className='input-hint text-muted'>Managed by HR/Admin</span>
                      </div>
                      <div className='input-group salaries-grid-full-width'>
                        <label className='input-label'>CIT Monthly Contribution (NRs)</label>
                        <input className='input input-disabled' name='cit_contribution_amount' value={form.cit_contribution_amount} disabled />
                        <span className='input-hint text-muted'>Managed by HR/Admin</span>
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
                </form>
              ) : (
                
                <div className='grid-2 gap-20'>
                  
                  {activeTab === 'personal' && (
                    <>
                      <div>
                        <p className='text-muted mb-4 text-xs'>First Name</p>
                        <p className='font-medium'>{profile?.first_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Last Name</p>
                        <p className='font-medium'>{profile?.last_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Work Phone</p>
                        <p className='font-medium'>{profile?.phone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Personal Email</p>
                        <p className='font-medium'>{profile?.personal_email || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Personal Phone</p>
                        <p className='font-medium'>{profile?.personal_phone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Date of Birth</p>
                        <p className='font-medium'>{profile?.date_of_birth ? formatDate(profile.date_of_birth, user?.date_format) : 'Not provided'}</p>
                      </div>
                      
                      <div className='salaries-grid-full-width border-top-1 pt-16 mt-10'>
                        <h4 className='mb-12'>Emergency Contact Details</h4>
                        <div className='grid-2 gap-16'>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Contact Name</p>
                            <p className='font-medium'>{profile?.emergency_contact_name || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Contact Phone</p>
                            <p className='font-medium'>{profile?.emergency_contact_phone || 'Not provided'}</p>
                          </div>
                          <div className='salaries-grid-full-width'>
                            <p className='text-muted mb-4 text-xs'>Relation</p>
                            <p className='font-medium'>{profile?.emergency_contact_relation || 'Not provided'}</p>
                          </div>
                        </div>
                      </div>

                      <div className='salaries-grid-full-width border-top-1 pt-16 mt-10'>
                        <h4 className='mb-12'>Bank Information</h4>
                        <div className='grid-2 gap-16'>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Bank Name</p>
                            <p className='font-medium'>{profile?.bank_name || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Bank Account Number</p>
                            <p className='font-medium'>{profile?.bank_account || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>Basic Salary</p>
                            <p className='font-medium text-green'>Rs. {parseFloat(profile?.basic_salary || 0).toLocaleString()}</p>
                          </div>
                        </div>
                      </div>

                      <div className='salaries-grid-full-width border-top-1 pt-16 mt-10'>
                        <h4 className='mb-12'>CIT & SSF Details</h4>
                        <div className='grid-3 gap-16'>
                          <div>
                            <p className='text-muted mb-4 text-xs'>SSF Number</p>
                            <p className='font-medium'>{profile?.ssf_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>PF Number</p>
                            <p className='font-medium'>{profile?.pf_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>CIT Number</p>
                            <p className='font-medium'>{profile?.cit_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className='text-muted mb-4 text-xs'>CIT Monthly Contribution</p>
                            <p className='font-medium text-gold'>Rs. {parseFloat(profile?.cit_contribution_amount || 0).toLocaleString()}</p>
                          </div>
                          <div className='salaries-grid-full-width mt-10'>
                            <p className='text-muted mb-4 text-xs'>Voluntary PF Enrollment</p>
                            <span className={`badge ${profile?.voluntary_pf ? 'badge-green' : 'badge-red'}`}>
                              {profile?.voluntary_pf ? 'Enrolled (Voluntary 10% PF)' : 'Not Enrolled'}
                            </span>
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
                          {profile?.nid_image ? (
                            <img src={profile.nid_image} alt="NID Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Nagrikta (Citizenship)</p>
                          {profile?.nagrikta_image ? (
                            <img src={profile.nagrikta_image} alt="Nagrikta Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>PAN Card</p>
                          {profile?.pan_image ? (
                            <img src={profile.pan_image} alt="PAN Document" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Driver's License</p>
                          {profile?.driver_license_image ? (
                            <img src={profile.driver_license_image} alt="Driver's License" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                      </div>
                      <div className='mt-20'>
                        <p className='text-muted mb-4 text-xs'>Passport</p>
                        {profile?.passport_image ? (
                          <img src={profile.passport_image} alt="Passport Document" className='profile-doc-preview mt-4' />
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
                          {profile?.qualification_certificate ? (
                            <img src={profile.qualification_certificate} alt="Qualification Certificate" className='profile-doc-preview mt-4' />
                          ) : (
                            <p className='profile-doc-empty-text'>No document uploaded</p>
                          )}
                        </div>
                        <div>
                          <p className='text-muted mb-4 text-xs'>Qualification Document</p>
                          {profile?.qualification_document ? (
                            <img src={profile.qualification_document} alt="Qualification Document" className='profile-doc-preview mt-4' />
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
                        <p className='font-medium'>{profile?.branch || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Department</p>
                        <p className='font-medium'>{profile?.department || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Position</p>
                        <p className='font-medium'>{profile?.position || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Join Date</p>
                        <p className='font-medium'>{formatDate(profile?.join_date, user?.date_format)}</p>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Employment Status</p>
                        <span className={`badge ${profile?.is_active ? 'badge-green' : 'badge-red'}`}>
                          {profile?.is_active ? 'Active' : 'Terminated'}
                        </span>
                      </div>
                      <div>
                        <p className='text-muted mb-4 text-xs'>Contract Type</p>
                        <p className='font-medium'>{profile?.contract_type || 'Not specified'}</p>
                      </div>
                      {profile?.contract_document && (
                        <div className='salaries-grid-full-width mt-10'>
                          <p className='text-muted mb-4 text-xs'>Contract Document</p>
                          <button
                            type="button"
                            className="contract-badge"
                            onClick={() => setActiveContractDoc(profile.contract_document)}
                          >
                            📄 View Contract Document
                          </button>
                        </div>
                      )}
                    </>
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
              <h3>Your Contract Document</h3>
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

export default Profile
