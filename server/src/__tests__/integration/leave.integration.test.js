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
jest.mock('../../services/impl/leave.serviceImpl')

const request = require('supertest')
const express = require('express')
const leaveRoutes = require('../../routes/leaveRoutes')
const errorHandler = require('../../middleware/errorHandler')
const leaveService = require('../../services/impl/leave.serviceImpl')

const app = express()
app.use(express.json())
app.use('/api/leaves', leaveRoutes)
app.use(errorHandler)

describe('Leave Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Leave Application - /api/leaves/apply', () => {
    it('should apply for leave successfully', async () => {
      const newLeave = {
        id: 'leave-1',
        employee_id: 'emp-1',
        leave_type: 'CASUAL',
        start_date: '2026-07-01',
        end_date: '2026-07-05',
        days: 5,
        reason: 'Personal work',
        status: 'PENDING',
        created_at: '2026-06-25T10:00:00Z'
      }

      leaveService.applyLeave.mockResolvedValue(newLeave)

      const response = await request(app)
        .post('/api/leaves/apply')
        .send({
          leave_type: 'CASUAL',
          start_date: '2026-07-01',
          end_date: '2026-07-05',
          days: 5,
          reason: 'Personal work'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      expect(response.body.data.status).toBe('PENDING')
      expect(leaveService.applyLeave).toHaveBeenCalled()
    })

    it('should fail with overlapping leave dates', async () => {
      leaveService.applyLeave.mockRejectedValue(
        new Error('Overlapping leave period')
      )

      const response = await request(app)
        .post('/api/leaves/apply')
        .send({
          leave_type: 'CASUAL',
          start_date: '2026-07-01',
          end_date: '2026-07-05',
          days: 5,
          reason: 'Personal work'
        })

      expect(response.status).toBe(500)
    })

    it('should fail with insufficient leave balance', async () => {
      leaveService.applyLeave.mockRejectedValue(
        new Error('Insufficient leave balance')
      )

      const response = await request(app)
        .post('/api/leaves/apply')
        .send({
          leave_type: 'CASUAL',
          start_date: '2026-07-01',
          end_date: '2026-07-20',
          days: 20,
          reason: 'Vacation'
        })

      expect(response.status).toBe(500)
    })
  })

  describe('Leave View - /api/leaves/me', () => {
    it('should get my leave applications', async () => {
      const mockLeaves = [
        {
          id: 'leave-1',
          leave_type: 'CASUAL',
          start_date: '2026-07-01',
          end_date: '2026-07-05',
          status: 'APPROVED_BY_HR',
          days: 5
        },
        {
          id: 'leave-2',
          leave_type: 'SICK',
          start_date: '2026-08-10',
          end_date: '2026-08-11',
          status: 'PENDING',
          days: 2
        }
      ]

      leaveService.listMyLeaves.mockResolvedValue({
        data: mockLeaves,
        pagination: { page: 1, limit: 20, total: 2, pages: 1 }
      })

      const response = await request(app)
        .get('/api/leaves/me')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.data).toHaveLength(2)
    })
  })

  describe('Leave Cancel - /api/leaves/{id}/cancel', () => {
    it('should cancel own leave application', async () => {
      const cancelledLeave = {
        id: 'leave-1',
        status: 'CANCELLED',
        cancelled_at: '2026-06-25T10:00:00Z'
      }

      leaveService.cancelLeave.mockResolvedValue(cancelledLeave)

      const response = await request(app)
        .patch('/api/leaves/leave-1/cancel')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.status).toBe('CANCELLED')
    })

    it('should not allow cancelling approved leave', async () => {
      leaveService.cancelLeave.mockRejectedValue(
        new Error('Cannot cancel approved leave')
      )

      const response = await request(app)
        .patch('/api/leaves/leave-1/cancel')

      expect(response.status).toBe(500)
    })
  })

  describe('Leave Balance - /api/leaves/my-balance', () => {
    it('should get current leave balance', async () => {
      const mockBalance = {
        employee_id: 'emp-1',
        balances: [
          { leave_type_id: 1, total_allocated: 15, used: 5 },
          { leave_type_id: 2, total_allocated: 10, used: 2 },
          { leave_type_id: 3, total_allocated: 20, used: 0 }
        ]
      }

      leaveService.getMyBalance.mockResolvedValue(mockBalance.balances)

      const response = await request(app)
        .get('/api/leaves/my-balance')

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(3)
      expect(response.body.data[0].remaining).toBe(10)
    })
  })

  describe('Leave Types - /api/leaves/types', () => {
    it('should list all leave types', async () => {
      const mockTypes = [
        { id: 'type-1', name: 'CASUAL', max_days: 15, is_paid: true },
        { id: 'type-2', name: 'SICK', max_days: 10, is_paid: true },
        { id: 'type-3', name: 'EARNED', max_days: 20, is_paid: true }
      ]

      leaveService.listTypes.mockResolvedValue(mockTypes)

      const response = await request(app)
        .get('/api/leaves/types')

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(3)
    })
  })

  describe('Leave Review - Pending Leaves', () => {
    it('should get pending leaves for department head review', async () => {
      const mockPendingLeaves = [
        {
          id: 'leave-1',
          employee_id: 'emp-1',
          employee_name: 'Alice Smith',
          leave_type: 'CASUAL',
          start_date: '2026-07-01',
          end_date: '2026-07-05',
          days: 5,
          status: 'PENDING',
          dept_head_status: 'PENDING'
        }
      ]

      leaveService.listPendingForReviewer.mockResolvedValue(mockPendingLeaves)

      const response = await request(app)
        .get('/api/leaves/pending')

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(1)
      expect(response.body.data[0].dept_head_status).toBe('PENDING')
    })
  })

  describe('Leave Review - Department Head Approval', () => {
    it('should approve leave as department head', async () => {
      const approvedLeave = {
        id: 'leave-1',
        status: 'APPROVED_BY_DEPT_HEAD',
        dept_head_status: 'APPROVED'
      }

      leaveService.deptHeadReview.mockResolvedValue(approvedLeave)

      const response = await request(app)
        .patch('/api/leaves/leave-1/dept-review')
        .send({
          action: 'approve',
          note: 'Approved'
        })

      expect(response.status).toBe(200)
      expect(response.body.data.dept_head_status).toBe('APPROVED')
    })

    it('should reject leave as department head', async () => {
      const rejectedLeave = {
        id: 'leave-1',
        status: 'REJECTED',
        dept_head_status: 'REJECTED'
      }

      leaveService.deptHeadReview.mockResolvedValue(rejectedLeave)

      const response = await request(app)
        .patch('/api/leaves/leave-1/dept-review')
        .send({
          action: 'reject',
          note: 'Unable to approve at this time'
        })

      expect(response.status).toBe(200)
      expect(response.body.data.dept_head_status).toBe('REJECTED')
    })
  })

  describe('Leave Review - HR Approval', () => {
    it('should approve leave as HR', async () => {
      const approvedLeave = {
        id: 'leave-1',
        status: 'APPROVED_BY_HR',
        hr_status: 'APPROVED'
      }

      leaveService.hrReview.mockResolvedValue(approvedLeave)

      const response = await request(app)
        .patch('/api/leaves/leave-1/hr-review')
        .send({
          action: 'approve'
        })

      expect(response.status).toBe(200)
      expect(response.body.data.hr_status).toBe('APPROVED')
    })
  })

  describe('Leave Groups', () => {
    it('should create a leave group', async () => {
      const newGroup = {
        id: 'group-1',
        name: 'Engineering Team',
        description: 'All engineers',
        member_count: 0
      }

      leaveService.createGroup.mockResolvedValue(newGroup)

      const response = await request(app)
        .post('/api/leaves/groups')
        .send({
          name: 'Engineering Team',
          description: 'All engineers'
        })

      expect(response.status).toBe(201)
      expect(response.body.data.name).toBe('Engineering Team')
    })

    it('should add members to leave group', async () => {
      const updatedGroup = {
        id: 'group-1',
        name: 'Engineering Team',
        members: ['emp-1', 'emp-2', 'emp-3'],
        member_count: 3
      }

      leaveService.addGroupMembers.mockResolvedValue(updatedGroup)

      const response = await request(app)
        .post('/api/leaves/groups/group-1/members')
        .send({
          employee_ids: [1, 2, 3]
        })

      expect(response.status).toBe(200)
      expect(response.body.data.member_count).toBe(3)
    })
  })

  describe('Public Holidays', () => {
    it('should list public holidays', async () => {
      const mockHolidays = [
        {
          id: 'holiday-1',
          date: '2026-01-26',
          name: 'Republic Day',
          description: 'National holiday'
        }
      ]

      leaveService.listHolidays.mockResolvedValue(mockHolidays)

      const response = await request(app)
        .get('/api/leaves/public-holidays')

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(1)
    })
  })
})
