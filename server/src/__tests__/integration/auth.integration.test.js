const request = require('supertest')
const express = require('express')
const authRoutes = require('../../routes/authRoutes')
const prisma = require('../../lib/prisma')
const { requireAuth } = require('../../middleware/auth')

const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use(require('../../middleware/errorHandler'))

jest.mock('../../lib/prisma', () => ({}))
jest.mock('../../services/impl/auth.serviceImpl')
jest.mock('../../middleware/auth', () => ({
  requireAuth: jest.fn((req, res, next) => {
    if (!req.headers.authorization) {
      return res.status(401).json({ success: false, message: 'Unauthorized: No token provided' })
    }
    req.user = { id: 'user-123', email: 'john@company.com', role: 'ADMIN', tenant_id: 1 }
    next()
  }),
  requireRole: jest.fn(() => (req, res, next) => next()),
  requireBranchRole: jest.fn(() => (req, res, next) => next())
}))

const authService = require('../../services/impl/auth.serviceImpl')

describe('Authentication Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST /api/auth/register', () => {
    it('should initiate register and send OTP successfully', async () => {
      authService.initiateRegistration.mockResolvedValue({
        success: true,
        message: 'Verification OTP sent to your email.'
      })

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@company.com',
          password: 'SecurePassword123',
          company_name: 'ABC Corp',
          pan_number: '123456789',
          address: '123 Main St',
          location: 'Kathmandu',
          ward_registration_number: 'WRN123'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.message).toContain('Verification OTP')
    })

  })

  describe('POST /api/auth/register/verify', () => {
    it('should complete registration with correct OTP', async () => {
      const mockUser = {
        id: 'user-123',
        name: 'John Doe',
        email: 'john@company.com',
        role: 'ADMIN'
      }

      authService.verifyRegistration.mockResolvedValue({
        user: mockUser,
        token: 'jwt-token-123',
        refreshToken: 'rt-token-123'
      })

      const response = await request(app)
        .post('/api/auth/register/verify')
        .send({
          email: 'john@company.com',
          otp: '123456'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      expect(response.body.data.user.email).toBe('john@company.com')
      expect(response.body.data.token).toBe('jwt-token-123')
    })

    it('should fail with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'invalid-email',
          password: 'SecurePassword123',
          company_name: 'ABC Corp',
          pan_number: '123456789',
          address: '123 Main St',
          location: 'Kathmandu',
          ward_registration_number: 'WRN123'
        })

      expect(response.status).toBe(400)
      // Validation errors return message or errors field (not ApiResponse)
      expect(response.body.message || response.body.errors).toBeDefined()
    })

    it('should fail with short password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@company.com',
          password: 'short',
          company_name: 'ABC Corp',
          pan_number: '123456789',
          address: '123 Main St',
          location: 'Kathmandu',
          ward_registration_number: 'WRN123'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })

    it('should fail with invalid PAN number', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@company.com',
          password: 'SecurePassword123',
          company_name: 'ABC Corp',
          pan_number: '12345',
          address: '123 Main St',
          location: 'Kathmandu',
          ward_registration_number: 'WRN123'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })
  })

  describe('POST /api/auth/login', () => {
    it('should login successfully with correct credentials', async () => {
      const mockUser = {
        id: 'user-123',
        name: 'John Doe',
        email: 'john@company.com',
        role: 'ADMIN'
      }

      authService.login.mockResolvedValue({
        user: mockUser,
        token: 'jwt-token-123',
        expired: false
      })

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@company.com',
          password: 'SecurePassword123'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.user.email).toBe('john@company.com')
      expect(response.body.data.token).toBeDefined()
    })

    it('should fail with invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'invalid-email',
          password: 'SecurePassword123'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })

    it('should handle account expiration', async () => {
      const ForbiddenError = require('../../exceptions/ForbiddenError')
      authService.login.mockRejectedValue(new ForbiddenError('Password expired. Please reset your password.'))

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@company.com',
          password: 'SecurePassword123'
        })

      expect(response.status).toBe(403)
      expect(response.body.message).toContain('Password expired')
    })

    it('should require password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@company.com'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })
    it('should return otp_required when user is unverified', async () => {
      authService.login.mockResolvedValue({
        otp_required: true,
        email: 'employee@company.com',
        expired: false
      })

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'employee@company.com',
          password: 'SecurePassword123'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.otp_required).toBe(true)
      expect(response.body.data.email).toBe('employee@company.com')
    })
  })

  describe('POST /api/auth/login/verify', () => {
    it('should verify employee first-login OTP successfully', async () => {
      const mockUser = {
        id: 'employee-123',
        name: 'Employee User',
        email: 'employee@company.com',
        role: 'EMPLOYEE'
      }

      authService.verifyEmployeeOtp.mockResolvedValue({
        user: mockUser,
        token: 'active-jwt-token',
        refreshToken: 'active-rt-token'
      })

      const response = await request(app)
        .post('/api/auth/login/verify')
        .send({
          email: 'employee@company.com',
          otp: '654321'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.user.email).toBe('employee@company.com')
      expect(response.body.data.token).toBe('active-jwt-token')
    })
  })

  describe('POST /api/auth/logout', () => {
    it('should logout successfully', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer test-token')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.message).toContain('successfully')
    })
  })

  describe('PUT /api/auth/preferences', () => {
    it('should update user preferences with valid token', async () => {
      const mockUser = {
        id: 'user-123',
        name: 'John Doe',
        email: 'john@company.com',
        date_format: 'BS'
      }

      authService.updatePreferences.mockResolvedValue(mockUser)

      const response = await request(app)
        .put('/api/auth/preferences')
        .set('Authorization', 'Bearer test-token')
        .send({
          date_format: 'BS'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.date_format).toBe('BS')
    })

    it('should fail without authentication token', async () => {
      const response = await request(app)
        .put('/api/auth/preferences')
        .send({
          date_format: 'BS'
        })

      expect(response.status).toBe(401)
      // Auth errors have success: false
      expect(response.body.success === false || response.body.message).toBeDefined()
    })

    it('should reject invalid date format', async () => {
      const response = await request(app)
        .put('/api/auth/preferences')
        .set('Authorization', 'Bearer test-token')
        .send({
          date_format: 'INVALID'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })
  })
})
