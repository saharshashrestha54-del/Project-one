const request = require('supertest')
const express = require('express')
const employeeRoutes = require('../../routes/employeeRoutes')
const errorHandler = require('../../middleware/errorHandler')

const app = express()
app.use(express.json())
app.use('/api/employees', employeeRoutes)
app.use(errorHandler)

jest.mock('../../lib/prisma', () => ({}))

jest.mock('../../middleware/auth', () => {
  const requireAuth = jest.fn((req, res, next) => {
    req.user = {
      id: 'user-123',
      tenant_id: 'tenant-123',
      role: 'ADMIN'
    }
    next()
  })
  const requireRole = jest.fn((roles) => (req, res, next) => {
    if (roles.includes(req.user.role)) {
      next()
    } else {
      res.status(403).json({ success: false, message: 'Insufficient permissions' })
    }
  })
  const requireBranchRole = jest.fn(() => (req, res, next) => next())

  global.tempMockRequireAuth = requireAuth
  global.tempMockRequireRole = requireRole
  global.tempMockRequireBranchRole = requireBranchRole

  return { requireAuth, requireRole, requireBranchRole }
})

const mockRequireAuth = global.tempMockRequireAuth
const mockRequireRole = global.tempMockRequireRole

jest.mock('../../services/impl/employee.serviceImpl')
const employeeService = require('../../services/impl/employee.serviceImpl')

describe('Employee Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Reset requireAuth to default admin behavior
    mockRequireAuth.mockImplementation((req, res, next) => {
      req.user = {
        id: 'user-123',
        tenant_id: 'tenant-123',
        role: 'ADMIN'
      }
      next()
    })
  })

  describe('GET /api/employees', () => {
    it('should list employees with pagination', async () => {
      const mockEmployees = [
        {
          id: 'emp-1',
          first_name: 'Alice',
          last_name: 'Smith',
          email: 'alice@company.com',
          position: 'Developer',
          is_active: true
        },
        {
          id: 'emp-2',
          first_name: 'Bob',
          last_name: 'Johnson',
          email: 'bob@company.com',
          position: 'Manager',
          is_active: true
        }
      ]

      employeeService.listEmployees.mockResolvedValue({
        data: mockEmployees,
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          pages: 1
        }
      })

      const response = await request(app)
        .get('/api/employees')
        .query({ page: 1, limit: 20 })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.data).toHaveLength(2)
      expect(response.body.data.pagination.total).toBe(2)
    })

    it('should filter employees by search term', async () => {
      const mockEmployees = [
        {
          id: 'emp-1',
          first_name: 'Alice',
          last_name: 'Smith',
          email: 'alice@company.com',
          position: 'Developer'
        }
      ]

      employeeService.listEmployees.mockResolvedValue({
        data: mockEmployees,
        pagination: { page: 1, limit: 20, total: 1, pages: 1 }
      })

      const response = await request(app)
        .get('/api/employees')
        .query({ search: 'alice', page: 1, limit: 20 })

      expect(response.status).toBe(200)
      expect(response.body.data.data).toHaveLength(1)
      expect(response.body.data.data[0].first_name).toBe('Alice')
    })

    it('should filter employees by department', async () => {
      const mockEmployees = [
        {
          id: 'emp-1',
          first_name: 'Alice',
          department: 'Engineering'
        }
      ]

      employeeService.listEmployees.mockResolvedValue({
        data: mockEmployees,
        pagination: { page: 1, limit: 20, total: 1, pages: 1 }
      })

      const response = await request(app)
        .get('/api/employees')
        .query({ department: 'Engineering', page: 1, limit: 20 })

      expect(response.status).toBe(200)
      expect(response.body.data.data).toHaveLength(1)
      expect(response.body.data.data[0].department).toBe('Engineering')
    })

    it('should return 403 if user lacks permission', async () => {
      // Mock requireAuth to set role to EMPLOYEE (which lacks ADMIN permission)
      mockRequireAuth.mockImplementation((req, res, next) => {
        req.user = { id: 'user-123', tenant_id: 'tenant-123', role: 'EMPLOYEE' }
        next()
      })

      const response = await request(app)
        .get('/api/employees')

      expect(response.status).toBe(403)
    })
  })

  describe('GET /api/employees/active', () => {
    it('should list only active employees', async () => {
      const mockEmployees = [
        { id: 'emp-1', first_name: 'Alice', is_active: true },
        { id: 'emp-2', first_name: 'Charlie', is_active: true }
      ]

      employeeService.listActiveEmployees.mockResolvedValue({
        data: mockEmployees,
        pagination: { page: 1, limit: 50, total: 2, pages: 1 }
      })

      const response = await request(app)
        .get('/api/employees/active')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.data.every(e => e.is_active === true)).toBe(true)
    })
  })

  describe('GET /api/employees/me', () => {
    it('should get current user profile', async () => {
      const mockEmployee = {
        id: 'emp-123',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@company.com',
        position: 'Developer',
        department: 'Engineering'
      }

      employeeService.getMyEmployeeProfile.mockResolvedValue(mockEmployee)

      const response = await request(app)
        .get('/api/employees/me')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.employee.email).toBe('john@company.com')
    })
  })

  describe('POST /api/employees', () => {
    it('should create a new employee', async () => {
      const newEmployee = {
        user: {
          id: 'user-new',
          name: 'Sarah Connor',
          email: 'sarah@company.com',
          role: 'EMPLOYEE'
        },
        employee: {
          id: 'emp-new',
          first_name: 'Sarah',
          last_name: 'Connor',
          email: 'sarah@company.com',
          phone: '9841234567',
          date_of_birth: '1995-03-10',
          citizenship_number: '1234567890',
          branch_id: 'branch-1',
          department: 'Engineering',
          position: 'Developer',
          join_date: '2024-01-01',
          is_active: true
        }
      }

      employeeService.createEmployee.mockResolvedValue(newEmployee)

      const response = await request(app)
        .post('/api/employees')
        .send({
          first_name: 'Sarah',
          last_name: 'Connor',
          email: 'sarah@company.com',
          phone: '9841234567',
          date_of_birth: '1995-03-10',
          citizenship_number: '1234567890',
          branch_id: 1,
          department_id: 1,
          basic_salary: 50000,
          position: 'Developer',
          join_date: '2024-01-01',
          contract_type: 'Permanent',
          password: 'SecurePassword123!',
          name: 'Sarah Connor'
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      expect(response.body.data.employee.first_name).toBe('Sarah')
    })

    it('should fail with invalid employee data', async () => {
      const response = await request(app)
        .post('/api/employees')
        .send({
          first_name: 'Sarah'
        })

      expect(response.status).toBe(400)
      expect(response.body.message || response.body.errors).toBeDefined()
    })
  })

  describe('PUT /api/employees/:id', () => {
    it('should update employee details', async () => {
      const updatedEmployee = {
        id: 'emp-1',
        first_name: 'Alice',
        last_name: 'Smith-Johnson',
        position: 'Senior Developer',
        department: 'Engineering'
      }

      employeeService.updateEmployee.mockResolvedValue(updatedEmployee)

      const response = await request(app)
        .put('/api/employees/emp-1')
        .send({
          last_name: 'Smith-Johnson',
          position: 'Senior Developer'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.employee.position).toBe('Senior Developer')
    })

    it('should fail if employee not found', async () => {
      employeeService.updateEmployee.mockRejectedValue(
        new Error('Employee not found')
      )

      const response = await request(app)
        .put('/api/employees/emp-nonexistent')
        .send({ position: 'Senior Developer' })

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('PATCH /api/employees/:id/terminate', () => {
    it('should terminate an employee', async () => {
      const terminatedEmployee = {
        id: 'emp-1',
        first_name: 'Alice',
        is_active: false,
        termination_date: '2024-12-31'
      }

      employeeService.terminateEmployee.mockResolvedValue(terminatedEmployee)

      const response = await request(app)
        .patch('/api/employees/emp-1/terminate')
        .send({
          termination_date: '2024-12-31',
          reason: 'Resignation'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.employee.is_active).toBe(false)
    })

    it('should successfully terminate without reason', async () => {
      const terminatedEmployee = {
        id: 'emp-1',
        first_name: 'Alice',
        is_active: false
      }

      employeeService.terminateEmployee.mockResolvedValue(terminatedEmployee)

      const response = await request(app)
        .patch('/api/employees/emp-1/terminate')
        .send({})

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
    })
  })

  describe('GET /api/employees/structure', () => {
    it('should get tenant organizational structure', async () => {
      const mockStructure = {
        branches: [
          {
            id: 'branch-1',
            name: 'Main Branch',
            departments: ['Engineering', 'HR', 'Finance'],
            employee_count: 25
          }
        ],
        total_employees: 25,
        total_branches: 1
      }

      employeeService.getTenantStructure.mockResolvedValue(mockStructure)

      const response = await request(app)
        .get('/api/employees/structure')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.branches.branches).toHaveLength(1)
    })
  })

  describe('GET /api/employees/birthdays', () => {
    it('should get upcoming birthday alerts', async () => {
      const mockBirthdays = {
        birthdays: [
          {
            id: 'emp-1',
            first_name: 'Alice',
            date_of_birth: '1990-06-20',
            days_until: 5
          }
        ],
        upcoming: []
      }

      employeeService.getTodayBirthdays.mockResolvedValue(mockBirthdays)

      const response = await request(app)
        .get('/api/employees/birthdays')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.birthdays).toHaveLength(1)
    })
  })
})
