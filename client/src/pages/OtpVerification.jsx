import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { verifyOtpUser, verifyEmployeeOtpUser } from '../api/authActions'
import { clearError } from '../features/auth/authSlice'
import toast from 'react-hot-toast'

function OtpVerification() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email') || ''
  const mode = searchParams.get('mode') || ''
  
  const { loading, error } = useSelector((state) => state.auth)
  const [otp, setOtp] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  useEffect(() => {
    dispatch(clearError())
    if (!email) {
      toast.error('Missing email parameter')
      navigate(mode === 'activation' ? '/login' : '/register')
    }
  }, [dispatch, email, navigate, mode])

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCooldown])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (otp.length !== 6) {
      toast.error('Please enter a 6-digit code')
      return
    }

    let success
    if (mode === 'activation') {
      success = await dispatch(verifyEmployeeOtpUser(email, otp))
    } else {
      success = await dispatch(verifyOtpUser(email, otp))
    }

    if (success) {
      toast.success('Account activated! Redirecting to dashboard...')
      navigate('/dashboard')
    }
  }

  const handleResend = () => {
    if (mode === 'activation') {
      toast.error('Verification code expired or missing? Please log in again to request a new code.')
      navigate('/login')
    } else {
      toast.error('Verification code expired or missing? Please re-submit the registration form.')
      navigate('/register')
    }
  }

  return (
    <div className="register-split-container">
      {}
      <div className="register-brand-panel">
        <div className="register-brand-glow"></div>
        <div className="register-brand-content">
          <div className="register-brand-logo-wrap">
            <div className="logo-mark">M</div>
            <span className="register-brand-logo-text">Mercury Payroll</span>
          </div>
          <div className="register-brand-hero">
            <h1 className="hero-title">Verify Your Workspace</h1>
            <p className="hero-sub">
              To keep employee databases isolated and securely authorized, we send a one-time activation password to verify organizational administrator credentials.
            </p>
          </div>
          <div className="register-brand-footer">
            <span>© 2026 Mercury Payroll. Standard compliance active.</span>
          </div>
        </div>
      </div>

      {}
      <div className="register-form-panel">
        <div className="auth-card" style={{ maxWidth: '400px', width: '100%', padding: '40px' }}>
          <div className="auth-logo mb-24" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="logo-mark">M</div>
            <div>
              <div className="logo-text">Mercury Payroll</div>
              <div className="logo-sub">Email Verification</div>
            </div>
          </div>

          <h2 className="mb-12 font-bold text-main" style={{ fontSize: '24px' }}>Verify your email</h2>
          <p className="mb-24 text-sm text-muted">
            We sent a 6-digit verification code to <strong className="text-main">{email}</strong>. Please enter it below.
          </p>

          {error && <div className="alert alert-error mb-16">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <label className="input-label">6-Digit Verification Code</label>
              <input
                className="input text-center font-bold tracking-widest text-lg"
                type="text"
                maxLength={6}
                placeholder="e.g. 123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                required
                style={{ fontSize: '24px', letterSpacing: '6px' }}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="btn btn-gold btn-lg mt-16 w-full"
              disabled={loading || otp.length !== 6}
            >
              {loading ? 'Verifying...' : 'Verify & Setup Dashboard'}
            </button>
          </form>

          <div className="text-center mt-24 text-sm text-muted">
            Didn't receive the email?{' '}
            <button
              onClick={handleResend}
              className="text-gold font-semibold hover:underline"
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            >
              Start Over / Resend
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OtpVerification
