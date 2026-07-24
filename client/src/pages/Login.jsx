import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearError } from '../features/auth/authSlice'
import { loginUser } from '../api/authActions'

function Login() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { loading, error } = useSelector((state) => state.auth)

  useEffect(() => {
    dispatch(clearError())
    return () => {
      dispatch(clearError())
    }
  }, [dispatch])

const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await dispatch(loginUser(formData))
    if (result === true) {
      navigate('/dashboard')
    } else if (result && result.otp_required) {
      navigate(`/verify-otp?email=${encodeURIComponent(result.email)}&mode=activation`)
    }
  }

return (
    <div className='auth-page'>
      <div className='auth-card'>
        <div className='auth-logo'>
          <div className='logo-mark'>M</div>
          <div>
            <div className='logo-text'>Mercury Payroll</div>
            <div className='logo-sub'>Admin Panel</div>
          </div>
        </div>

        <h2 className='mb-6'>Welcome back</h2>
        <p className='mb-24'>Sign in to your Mercury Payroll account</p>

        {error && <div className='alert alert-error mb-16'>{error}</div>}

        <form className='auth-form' onSubmit={handleSubmit}>
          <div className='input-group'>
            <label className='input-label'>Email</label>
            <input className='input' name='email' type='email'
              placeholder='john@company.com' value={formData.email}
              onChange={handleChange} autoComplete='email' required />
          </div>

          <div className='input-group'>
            <label className='input-label'>Password</label>
            <div className='input-icon-wrap'>
              <input
                className='input input-with-icon'
                name='password'
                type={showPassword ? 'text' : 'password'}
                placeholder='••••••••'
                value={formData.password}
                onChange={handleChange}
                autoComplete='current-password'
                required
              />
              <button
                type='button'
                className='input-icon-btn'
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='icon-16'>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className='icon-16'>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button type='submit' className='btn btn-gold btn-lg mt-6'
            disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className='text-center mt-20'>
          Don't have an account?{' '}
          <Link to='/register'>Create one</Link>
        </p>
      </div>
    </div>
  )
}

export default Login