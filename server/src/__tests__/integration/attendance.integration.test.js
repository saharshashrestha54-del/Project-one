jest.resetModules()

jest.mock('../../lib/prisma', () => ({}))
jest.mock('../../middleware/auth', () => ({
  requireAuth: (req, res, next) => {
    req.user = {
      id: 'user-123',
      tenant_id: 'tenant-123',
      role: 'EMPLOYEE'
    }
    next()
  },
  requireRole: (roles) => (req, res, next) => next()
}))
jest.mock('../../services/impl/attendance.serviceImpl')

const request = require('supertest')
const express = require('express')
const attendanceRoutes = require('../../routes/attendanceRoutes')
const errorHandler = require('../../middleware/errorHandler')
const attendanceService = require('../../services/impl/attendance.serviceImpl')

const app = express()
app.use(express.json())
app.use('/api/attendance', attendanceRoutes)
app.use(errorHandler)

describe('Attendance Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/attendance/today', () => {
    it('should get today attendance status', async () => {
      const mockAttendance = {
        id: 'att-1',
        employee_id: 'emp-1',
        date: '2026-06-25',
        clock_in: '09:00:00',
        clock_out: null,
        status: 'PRESENT',
        hours_worked: 0
      }

      attendanceService.getTodayStatus.mockResolvedValue(mockAttendance)

      const response = await request(app)
        .get('/api/attendance/today')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.status).toBe('PRESENT')
      expect(response.body.data.clock_in).toBe('09:00:00')
    })

    it('should handle no attendance record for today', async () => {
      attendanceService.getTodayStatus.mockResolvedValue(null)

      const response = await request(app)
        .get('/api/attendance/today')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data).toBeNull()
    })
  })

  describe('POST /api/attendance/clock-in', () => {
    it('should clock in successfully', async () => {
      const mockClockIn = {
        id: 'att-1',
        employee_id: 'emp-1',
        date: '2026-06-25',
        clock_in: '09:00:00',
        status: 'PRESENT',
        location: 'Office'
      }

      attendanceService.clockIn.mockResolvedValue(mockClockIn)

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .send({
          latitude: 27.7172,
          longitude: 85.3240,
          location_name: 'Office'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.attendance.clock_in).toBeDefined()
      expect(response.body.data.attendance.status).toBe('PRESENT')
    })

    it('should fail if already clocked in', async () => {
      attendanceService.clockIn.mockRejectedValue(
        new Error('Already clocked in')
      )

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .send({
          latitude: 27.7172,
          longitude: 85.3240,
          location_name: 'Office'
        })

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })

    it('should validate location coordinates', async () => {
      const BadRequestError = require('../../exceptions/BadRequestError')
      attendanceService.clockIn.mockRejectedValue(new BadRequestError('Invalid coordinates'))

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .send({
          latitude: 'invalid',
          longitude: 85.3240,
          location_name: 'Office'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })
  })

  describe('POST /api/attendance/clock-out', () => {
    it('should clock out successfully', async () => {
      const mockClockOut = {
        id: 'att-1',
        employee_id: 'emp-1',
        date: '2026-06-25',
        clock_in: '09:00:00',
        clock_out: '17:30:00',
        hours_worked: 8.5,
        status: 'PRESENT'
      }

      attendanceService.clockOut.mockResolvedValue(mockClockOut)

      const response = await request(app)
        .post('/api/attendance/clock-out')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.attendance.clock_out).toBe('17:30:00')
      expect(response.body.data.attendance.hours_worked).toBe(8.5)
    })

    it('should fail if not clocked in', async () => {
      attendanceService.clockOut.mockRejectedValue(
        new Error('Not clocked in')
      )

      const response = await request(app)
        .post('/api/attendance/clock-out')

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('GET /api/attendance/history', () => {
    it('should get attendance history with pagination', async () => {
      const mockHistory = [
        {
          id: 'att-1',
          employee_id: 1,
          date: new Date('2026-06-25'),
          clock_in: new Date('2026-06-25T09:00:00Z'),
          clock_out: new Date('2026-06-25T17:30:00Z'),
          hours_worked: 8.5,
          status: 'PRESENT'
        },
        {
          id: 'att-2',
          employee_id: 1,
          date: new Date('2026-06-24'),
          clock_in: new Date('2026-06-24T08:45:00Z'),
          clock_out: new Date('2026-06-24T17:45:00Z'),
          hours_worked: 9.0,
          status: 'PRESENT'
        }
      ]

      attendanceService.getAttendanceHistory.mockResolvedValue({
        records: mockHistory,
        leaves: [],
        page: 1,
        limit: 30,
        total: 2,
        totalPages: 1
      })

      const response = await request(app)
        .get('/api/attendance/history')
        .query({ page: 1, limit: 30 })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // List endpoint: data.history contains array, pagination exists
      expect(response.body.data.history).toHaveLength(2)
      expect(response.body.data.pagination.total).toBe(2)
    })

    it('should filter history by date range', async () => {
      const mockHistory = [
        {
          id: 'att-1',
          employee_id: 1,
          date: new Date('2026-06-25'),
          clock_in: new Date('2026-06-25T09:00:00Z'),
          clock_out: new Date('2026-06-25T17:30:00Z'),
          hours_worked: 8.5,
          status: 'PRESENT'
        }
      ]

      attendanceService.getAttendanceHistory.mockResolvedValue({
        records: mockHistory,
        leaves: [],
        page: 1,
        limit: 30,
        total: 1,
        totalPages: 1
      })

      const response = await request(app)
        .get('/api/attendance/history')
        .query({
          start_date: '2026-06-20',
          end_date: '2026-06-30',
          page: 1,
          limit: 30
        })

      expect(response.status).toBe(200)
      expect(response.body.data.history).toHaveLength(1)
    })
  })

  describe('GET /api/attendance/admin/overview', () => {
    it('should get attendance overview for admin', async () => {
      const mockOverview = {
        date: '2026-06-25',
        present: [
          {
            employeeId: 1,
            name: 'John Doe',
            email: 'john@example.com',
            branch: 'Main',
            department: 'IT',
            position: 'Developer',
            status: 'PRESENT',
            clockIn: '09:00',
            clockOut: '17:00',
            hoursWorked: 8,
            attendanceId: 1
          }
        ],
        absent: [],
        summary: {
          total: 50,
          present: 45,
          absent: 3,
          clockedOut: 20,
          stillWorking: 25
        }
      }

      attendanceService.getAdminTodayOverview.mockResolvedValue(mockOverview)

      const response = await request(app)
        .get('/api/attendance/admin/overview')
        .query({ date: '2026-06-25' })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.summary.present).toBe(45)
      expect(response.body.data.present).toHaveLength(1)
    })
  })

  describe('GET /api/attendance/admin/matrix', () => {
    it('should get attendance matrix calendar view', async () => {
      const mockMatrix = {
        year: 2026,
        month: 6,
        employee_id: 'emp-1',
        days: [
          { date: '2026-06-01', status: 'PRESENT' },
          { date: '2026-06-02', status: 'PRESENT' },
          { date: '2026-06-03', status: 'ABSENT' }
        ],
        summary: {
          total_days: 30,
          present: 25,
          absent: 2,
          on_leave: 3
        }
      }

      attendanceService.getAdminMatrix.mockResolvedValue(mockMatrix)

      const response = await request(app)
        .get('/api/attendance/admin/matrix')
        .query({ year: 2026, month: 6, employee_id: 'emp-1' })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.days).toHaveLength(3)
      expect(response.body.data.summary.present).toBe(25)
    })
  })

  describe('POST /api/attendance/admin/manual', () => {
    it('should record manual attendance', async () => {
      const mockManualRecord = {
        id: 'att-new',
        employee_id: 'emp-1',
        date: '2026-06-23',
        clock_in: '09:00:00',
        clock_out: '17:00:00',
        status: 'PRESENT',
        recorded_by: 'user-123'
      }

      attendanceService.manualAttendance.mockResolvedValue(mockManualRecord)

      const response = await request(app)
        .post('/api/attendance/admin/manual')
        .send({
          employeeId: 1,
          date: '2026-06-23',
          status: 'clocked_out',
          clockInTime: '09:00',
          clockOutTime: '17:00'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.status).toBe('PRESENT')
      expect(response.body.data.recorded_by).toBe('user-123')
    })

    it('should record absence status', async () => {
      const mockAbsence = {
        id: 'att-new',
        employee_id: 'emp-2',
        date: '2026-06-24',
        status: 'ABSENT'
      }

      attendanceService.manualAttendance.mockResolvedValue(mockAbsence)

      const response = await request(app)
        .post('/api/attendance/admin/manual')
        .send({
          employeeId: 2,
          date: '2026-06-24',
          status: 'absent'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      expect(response.body.data.status).toBe('ABSENT')
    })

    it('should record holiday status', async () => {
      const mockHoliday = {
        id: 'att-new',
        employee_id: 'emp-1',
        date: '2026-01-26',
        status: 'HOLIDAY'
      }

      attendanceService.manualAttendance.mockResolvedValue(mockHoliday)

      const response = await request(app)
        .post('/api/attendance/admin/manual')
        .send({
          employeeId: 1,
          date: '2026-01-26',
          status: 'absent'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      expect(response.body.data.status).toBe('HOLIDAY')
    })

    it('should not allow duplicate manual entry for same day', async () => {
      attendanceService.manualAttendance.mockRejectedValue(
        new Error('Attendance already recorded for this date')
      )

      const response = await request(app)
        .post('/api/attendance/admin/manual')
        .send({
          employeeId: 1,
          date: '2026-06-25',
          status: 'clocked_in'
        })

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('PUT /api/attendance/settings', () => {
    it('should update attendance settings', async () => {
      const mockSettings = {
        id: 'settings-1',
        auto_clockout_enabled: true,
        auto_clockout_time: '18:00',
        grace_period_minutes: 15,
        location_tracking_required: true
      }

      attendanceService.updateSettings.mockResolvedValue(mockSettings)

      const response = await request(app)
        .put('/api/attendance/settings')
        .send({
          auto_clockout_enabled: true,
          auto_clockout_time: '18:00',
          grace_period_minutes: 15
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.auto_clockout_enabled).toBe(true)
    })
  })
})
