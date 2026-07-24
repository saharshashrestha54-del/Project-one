import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { registerUser } from '../api/authActions'
import { clearError } from '../features/auth/authSlice'

function Register() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { loading, error } = useSelector((state) => state.auth)

  const [step, setStep] = useState(1)
  const [setupBranch, setSetupBranch] = useState(false)

const [adminData, setAdminData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

const [companyName, setCompanyName] = useState('')
  const [panNumber, setPanNumber] = useState('')
  const [address, setAddress] = useState('')
  const [location, setLocation] = useState('')
  const [wardRegistrationNumber, setWardRegistrationNumber] = useState('')

const [branches, setBranches] = useState([
    { name: 'Headquarters', ward_registration_number: '', departments: ['Engineering', 'HR', 'Finance', 'Operations'] }
  ])
  const [newDeptText, setNewDeptText] = useState({}) 

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [passwordError, setPasswordError] = useState(null)

  useEffect(() => {
    dispatch(clearError())
    return () => {
      dispatch(clearError())
    }
  }, [dispatch])

  const handleAdminChange = (e) => {
    setAdminData({ ...adminData, [e.target.name]: e.target.value })
    if (e.target.name === 'confirmPassword' || e.target.name === 'password') {
      setPasswordError(null)
    }
  }

const addBranch = () => {
    setBranches([...branches, { name: '', ward_registration_number: '', departments: ['Engineering', 'Operations'] }])
  }

  const removeBranch = (index) => {
    setBranches(branches.filter((_, i) => i !== index))
  }

  const handleBranchNameChange = (index, value) => {
    const updated = [...branches]
    updated[index].name = value
    setBranches(updated)
  }

  const handleBranchWardChange = (index, value) => {
    const updated = [...branches]
    updated[index].ward_registration_number = value
    setBranches(updated)
  }

const addDepartment = (branchIndex) => {
    const text = (newDeptText[branchIndex] || '').trim()
    if (!text) return
    const updated = [...branches]
    if (!updated[branchIndex].departments.includes(text)) {
      updated[branchIndex].departments.push(text)
    }
    setBranches(updated)
    setNewDeptText({ ...newDeptText, [branchIndex]: '' })
  }

  const removeDepartment = (branchIndex, deptIndex) => {
    const updated = [...branches]
    updated[branchIndex].departments = updated[branchIndex].departments.filter((_, i) => i !== deptIndex)
    setBranches(updated)
  }

  const handleNextStep = () => {
    if (step === 1) {
      if (adminData.password !== adminData.confirmPassword) {
        setPasswordError('Passwords do not match')
        return
      }
      if (adminData.password.length < 8) {
        setPasswordError('Password must be at least 8 characters')
        return
      }
      setStep(2)
    } else if (step === 2) {
      if (!companyName.trim() || !panNumber.trim() || !address.trim() || !location.trim() || !wardRegistrationNumber.trim()) return
      if (panNumber.trim().length !== 9) {
        setPasswordError('PAN Number must be exactly 9 digits')
        return
      }
      if (setupBranch) {
        setStep(3)
      }
    }
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()

if (panNumber.trim().length !== 9) {
      setPasswordError('PAN Number must be exactly 9 digits')
      return
    }

if (setupBranch) {
      const invalidBranch = branches.some(b => !b.name.trim() || !b.ward_registration_number.trim() || b.departments.length === 0)
      if (invalidBranch) {
        setPasswordError('Please ensure all branches have a name, a ward registration number, and at least one department.')
        return
      }
    }

    const payload = {
      name: adminData.name,
      email: adminData.email,
      password: adminData.password,
      company_name: companyName.trim(),
      pan_number: panNumber.trim(),
      address: address.trim(),
      location: location.trim(),
      ward_registration_number: wardRegistrationNumber.trim(),
      branches: setupBranch ? branches.map(b => ({
        name: b.name.trim(),
        ward_registration_number: b.ward_registration_number.trim(),
        departments: b.departments
      })) : []
    }

    const success = await dispatch(registerUser(payload))
    if (success) {
      navigate(`/verify-otp?email=${encodeURIComponent(adminData.email)}`)
    }
  }

  const passwordsMatch = adminData.confirmPassword.length > 0 && adminData.password === adminData.confirmPassword
  const passwordsMismatch = adminData.confirmPassword.length > 0 && adminData.password !== adminData.confirmPassword

  return (
    <div className='register-split-container'>
      {}
      <div className='register-brand-panel'>
        <div className='register-brand-glow'></div>
        <div className='register-brand-content'>
          <div className='register-brand-logo-wrap'>
            <div className='logo-mark'>M</div>
            <span className='register-brand-logo-text'>Mercury Payroll</span>
          </div>
          
          <div className='register-brand-hero'>
            <h1 className='hero-title'>Enterprise-Grade Payroll & Compliance</h1>
            <p className='hero-sub'>Set up your company workspace in minutes. Streamline department structures, manage local compliance codes, and automate payroll processing with a secure, centralized tenant dashboard.</p>
          </div>

          <div className='register-features-list'>
            <div className='register-feature-item'>
              <div className='feature-check-icon'>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <h4 className='feature-item-title'>Multi-Tenant Workspace</h4>
                <p className='feature-item-desc'>Isolated data environment with granular role authorizations.</p>
              </div>
            </div>

            <div className='register-feature-item'>
              <div className='feature-check-icon'>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <h4 className='feature-item-title'>Local Regulation Compliant</h4>
                <p className='feature-item-desc'>Track organization PAN, ward credentials, and tax reports.</p>
              </div>
            </div>

            <div className='register-feature-item'>
              <div className='feature-check-icon'>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <h4 className='feature-item-title'>Flexible Workspace Builder</h4>
                <p className='feature-item-desc'>Configure complex branch locations and department units instantly.</p>
              </div>
            </div>
          </div>

          <div className='register-brand-footer'>
            <span>© 2026 Mercury Payroll. Standard compliance active.</span>
          </div>
        </div>
      </div>

      {}
      <div className='register-form-panel'>
        <div className={`register-card-wrapper register-card-step-${step}`}>
          <div className='auth-logo register-mobile-logo'>
            <div className='logo-mark'>M</div>
            <div>
              <div className='logo-text'>Mercury Payroll</div>
              <div className='logo-sub'>Tenant Onboarding</div>
            </div>
          </div>

          {}
          <div className='register-progress-bar-container'>
            <div className={`register-progress-step ${step >= 1 ? 'active' : ''}`}></div>
            <div className={`register-progress-step ${step >= 2 ? 'active' : ''}`}></div>
            {setupBranch && <div className={`register-progress-step ${step >= 3 ? 'active' : ''}`}></div>}
          </div>

          <h2 className='mb-6 register-wizard-heading'>
            {step === 1 && 'Create Admin Account'}
            {step === 2 && 'Register Company'}
            {step === 3 && 'Configure Branches & Departments'}
          </h2>
          <p className='mb-24 text-muted register-wizard-desc'>
            {step === 1 && 'Set up your master administrator login credentials'}
            {step === 2 && 'Provide basic information about your organization'}
            {step === 3 && 'Define physical branches and departments for role assignments'}
          </p>

          {error && <div className='alert alert-error mb-16'>{error}</div>}
          {passwordError && <div className='alert alert-error mb-16'>{passwordError}</div>}

          {step === 1 && (
            <div className='auth-form'>
              <div className='grid-2'>
                <div className='input-group'>
                  <label className='input-label'>Master Admin Name</label>
                  <input className='input' name='name' type='text'
                    placeholder='John Doe' value={adminData.name}
                    onChange={handleAdminChange} required />
                </div>

                <div className='input-group'>
                  <label className='input-label'>Work Email</label>
                  <input className='input' name='email' type='email'
                    placeholder='john@company.com' value={adminData.email}
                    onChange={handleAdminChange} autoComplete='email' required />
                </div>
              </div>

              <div className='grid-2'>
                <div className='input-group'>
                  <label className='input-label'>Password</label>
                  <div className='input-icon-wrap'>
                    <input
                      className='input input-with-icon'
                      name='password'
                      type={showPassword ? 'text' : 'password'}
                      placeholder='••••••••'
                      value={adminData.password}
                      onChange={handleAdminChange}
                      autoComplete='new-password'
                      required
                    />
                    <button
                      type='button'
                      className='input-icon-btn'
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='register-btn-icon'>
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                          <line x1="1" y1="1" x2="23" y2="23"/>
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='register-btn-icon'>
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                          <circle cx="12" cy="12" r="3"/>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className='input-group'>
                  <label className='input-label'>
                    Confirm Password
                    {passwordsMatch && <span className='input-match'> ✓</span>}
                    {passwordsMismatch && <span className='input-mismatch'> ✗</span>}
                  </label>
                  <div className='input-icon-wrap'>
                    <input
                      className={`input input-with-icon ${passwordsMatch ? 'input-success' : ''} ${passwordsMismatch ? 'input-error' : ''}`}
                      name='confirmPassword'
                      type={showConfirm ? 'text' : 'password'}
                      placeholder='••••••••'
                      value={adminData.confirmPassword}
                      onChange={handleAdminChange}
                      autoComplete='new-password'
                      required
                    />
                    <button
                      type='button'
                      className='input-icon-btn'
                      onClick={() => setShowConfirm(!showConfirm)}
                    >
                      {showConfirm ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='register-btn-icon'>
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                          <line x1="1" y1="1" x2="23" y2="23"/>
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='register-btn-icon'>
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                          <circle cx="12" cy="12" r="3"/>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button type='button' className='btn btn-gold btn-lg mt-12'
                disabled={!adminData.name || !adminData.email || !adminData.password}
                onClick={handleNextStep}>
                Next: Company Details
              </button>
            </div>
          )}

          {step === 2 && (
            <div className='auth-form'>
              <div className='input-group'>
                <label className='input-label'>Company Name</label>
                <input className='input' type='text'
                  placeholder='e.g., Acme Corporation' value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)} required />
              </div>

              <div className='grid-2'>
                <div className='input-group'>
                  <label className='input-label'>PAN Number</label>
                  <input className='input' type='text'
                    placeholder='e.g., 123456789' value={panNumber}
                    onChange={(e) => { setPanNumber(e.target.value.replace(/\D/g, '')); setPasswordError(null); }}
                    maxLength={9} required />
                </div>

                <div className='input-group'>
                  <label className='input-label'>Ward Registration Number</label>
                  <input className='input' type='text'
                    placeholder='e.g., WARD-01' value={wardRegistrationNumber}
                    onChange={(e) => setWardRegistrationNumber(e.target.value)} required />
                </div>
              </div>

              <div className='grid-2'>
                <div className='input-group'>
                  <label className='input-label'>Address</label>
                  <input className='input' type='text'
                    placeholder='e.g., Kamaladi, Kathmandu' value={address}
                    onChange={(e) => setAddress(e.target.value)} required />
                </div>

                <div className='input-group'>
                  <label className='input-label'>Location</label>
                  <input className='input' type='text'
                    placeholder='e.g., Kathmandu' value={location}
                    onChange={(e) => setLocation(e.target.value)} required />
                </div>
              </div>

              {}
              <div className='register-toggle-group card mb-12'>
                <div className='register-toggle-info'>
                  <span className='register-toggle-title'>Configure branch details now?</span>
                  <span className='register-toggle-desc'>Set up departments and physical branch locations.</span>
                </div>
                <label className='register-switch'>
                  <input type='checkbox' checked={setupBranch} onChange={(e) => setSetupBranch(e.target.checked)} />
                  <span className='register-switch-slider'></span>
                </label>
              </div>

              <div className='register-action-buttons'>
                <button type='button' className='btn btn-outline btn-lg' onClick={() => setStep(1)}>
                  Back
                </button>
                {setupBranch ? (
                  <button type='button' className='btn btn-gold btn-lg' 
                    disabled={!companyName.trim() || !panNumber.trim() || !address.trim() || !location.trim() || !wardRegistrationNumber.trim()} 
                    onClick={handleNextStep}>
                    Next: Configure Branches
                  </button>
                ) : (
                  <button type='button' className='btn btn-gold btn-lg' 
                    disabled={!companyName.trim() || !panNumber.trim() || !address.trim() || !location.trim() || !wardRegistrationNumber.trim() || loading} 
                    onClick={() => handleSubmit()}>
                    {loading ? 'Registering...' : 'Complete Onboarding'}
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 3 && setupBranch && (
            <form className='auth-form' onSubmit={handleSubmit}>
              <div className='register-branches-container'>
                {branches.map((branch, bIndex) => (
                  <div key={bIndex} className='card p-16 mb-16 register-branch-card'>
                    <div className='register-branch-header'>
                      <h4 className='register-branch-title'>Branch #{bIndex + 1}</h4>
                      {branches.length > 1 && (
                        <button type='button' className='btn btn-outline btn-xs register-btn-remove' onClick={() => removeBranch(bIndex)}>
                          Remove Branch
                        </button>
                      )}
                    </div>

                    <div className='input-group mb-12'>
                      <label className='input-label'>Branch Name</label>
                      <input className='input' type='text' placeholder='e.g., Headquarters' value={branch.name} onChange={(e) => handleBranchNameChange(bIndex, e.target.value)} required />
                    </div>

                    <div className='input-group mb-12'>
                      <label className='input-label'>Ward Registration Number</label>
                      <input className='input' type='text' placeholder='e.g., WARD-01' value={branch.ward_registration_number || ''} onChange={(e) => handleBranchWardChange(bIndex, e.target.value)} required />
                    </div>

                    <div className='input-group'>
                      <label className='input-label'>Departments</label>
                      <div className='register-dept-input-row'>
                        <input className='input' type='text' placeholder='Add department name...' value={newDeptText[bIndex] || ''} onChange={(e) => setNewDeptText({ ...newDeptText, [bIndex]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDepartment(bIndex))} />
                        <button type='button' className='btn btn-gold btn-sm' onClick={() => addDepartment(bIndex)}>Add</button>
                      </div>
                      
                      <div className='register-dept-list'>
                        {branch.departments.map((dept, dIndex) => (
                          <span key={dIndex} className='badge badge-amber register-dept-badge'>
                            {dept}
                            <span className='register-badge-close' onClick={() => removeDepartment(bIndex, dIndex)}>×</span>
                          </span>
                        ))}
                        {branch.departments.length === 0 && (
                          <span className='register-empty-text'>No departments added yet.</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button type='button' className='btn btn-outline btn-sm mb-16 w-full' onClick={addBranch}>
                + Add Another Branch
              </button>

              <div className='register-final-buttons'>
                <button type='button' className='btn btn-outline btn-lg' onClick={() => setStep(2)}>
                  Back
                </button>
                <button type='submit' className='btn btn-gold btn-lg' disabled={loading}>
                  {loading ? 'Registering...' : 'Complete Onboarding'}
                </button>
              </div>
            </form>
          )}

          <p className='text-center mt-20 register-signin-link-text'>
            Already have an account?{' '}
            <Link to='/login'>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
