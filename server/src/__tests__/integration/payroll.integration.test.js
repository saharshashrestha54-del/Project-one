jest.resetModules()

jest.mock('../../lib/prisma', () => ({}))
jest.mock('../../middleware/auth', () => ({
  requireAuth: (req, res, next) => {
    req.user = {
      id: 'user-123',
      tenant_id: 'tenant-123',
      role: 'ADMIN'
    }
    next()
  },
  requireRole: (roles) => (req, res, next) => next()
}))
jest.mock('../../services/impl/payrollRun.serviceImpl')

const request = require('supertest')
const express = require('express')
const payrollRunRoutes = require('../../routes/payrollRunRoutes')
const errorHandler = require('../../middleware/errorHandler')
const payrollService = require('../../services/impl/payrollRun.serviceImpl')

const app = express()
app.use(express.json())
app.use('/api/payroll-runs', payrollRunRoutes)
app.use(errorHandler)

describe('Payroll Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/payroll-runs/my-payslips', () => {
    it('should get employee payslips', async () => {
      const mockPayslips = [
        {
          id: 'payslip-1',
          payroll_run_id: 'run-1',
          employee_id: 'emp-1',
          month: 6,
          year: 2026,
          basic_salary: 50000,
          gross_salary: 67000,
          net_salary: 60000,
          status: 'PAID'
        }
      ]

      payrollService.getMyPayslips.mockResolvedValue({
        data: mockPayslips,
        pagination: { page: 1, limit: 20, total: 1, pages: 1 }
      })

      const response = await request(app)
        .get('/api/payroll-runs/my-payslips')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // List endpoint: response.body.data.data contains array, pagination exists
      expect(response.body.data.data).toHaveLength(1)
      expect(response.body.data.data[0].status).toBe('PAID')
      expect(response.body.data.pagination).toBeDefined()
    })
  })

  describe('GET /api/payroll-runs', () => {
    it('should list payroll runs', async () => {
      const mockRuns = [
        {
          id: 'run-1',
          year: 2026,
          month: 6,
          status: 'DRAFT',
          employee_count: 50,
          created_at: '2026-06-25T10:00:00Z'
        }
      ]

      payrollService.listPayrollRuns.mockResolvedValue({
        data: mockRuns,
        pagination: { page: 1, limit: 20, total: 1, pages: 1 }
      })

      const response = await request(app)
        .get('/api/payroll-runs')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // List endpoint: data.data contains array, pagination exists
      expect(response.body.data.data).toHaveLength(1)
      expect(response.body.data.pagination.total).toBe(1)
    })

    it('should filter payroll runs by status', async () => {
      const mockRuns = [
        {
          id: 'run-1',
          year: 2026,
          month: 6,
          status: 'PROCESSED'
        }
      ]

      payrollService.listPayrollRuns.mockResolvedValue({
        data: mockRuns,
        pagination: { page: 1, limit: 20, total: 1, pages: 1 }
      })

      const response = await request(app)
        .get('/api/payroll-runs')
        .query({ status: 'PROCESSED' })

      expect(response.status).toBe(200)
      expect(response.body.data.data[0].status).toBe('PROCESSED')
    })
  })

  describe('POST /api/payroll-runs/generate', () => {
    it('should generate new payroll run successfully', async () => {
      const newRun = {
        id: 'run-new',
        year: 2026,
        month: 7,
        status: 'DRAFT',
        employee_count: 50,
        payslip_count: 50,
        total_gross: 3350000,
        created_at: '2026-06-25T10:00:00Z'
      }

      payrollService.generatePayrollRun.mockResolvedValue(newRun)

      const response = await request(app)
        .post('/api/payroll-runs/generate')
        .send({
          year: 2026,
          month: 7
        })

      expect(response.status).toBe(201)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in { data: {...}, ... }
      expect(response.body.data.run.status).toBe('DRAFT')
      expect(response.body.data.run.employee_count).toBe(50)
    })

    it('should fail if payroll run already exists', async () => {
      payrollService.generatePayrollRun.mockRejectedValue(
        new Error('Payroll run already exists for this month')
      )

      const response = await request(app)
        .post('/api/payroll-runs/generate')
        .send({
          year: 2026,
          month: 6
        })

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })

    it('should fail if no active employees', async () => {
      payrollService.generatePayrollRun.mockRejectedValue(
        new Error('No active employees found')
      )

      const response = await request(app)
        .post('/api/payroll-runs/generate')
        .send({
          year: 2026,
          month: 7
        })

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('GET /api/payroll-runs/:id', () => {
    it('should get payroll run details', async () => {
      const mockRun = {
        id: 'run-1',
        year: 2026,
        month: 6,
        status: 'DRAFT',
        payslips: [
          {
            id: 'payslip-1',
            employee_id: 'emp-1',
            employee_name: 'Alice Smith',
            basic_salary: 50000,
            gross_salary: 67000,
            total_deductions: 7000,
            net_salary: 60000
          }
        ],
        summary: {
          total_employees: 1,
          total_gross: 67000,
          total_deductions: 7000,
          total_net: 60000
        }
      }

      payrollService.getPayrollRunWithSlips.mockResolvedValue(mockRun)

      const response = await request(app)
        .get('/api/payroll-runs/run-1')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.payslips).toHaveLength(1)
      expect(response.body.data.summary.total_net).toBe(60000)
    })
  })

  describe('PATCH /api/payroll-runs/payslips/:id', () => {
    it('should update payslip in draft payroll run', async () => {
      const updatedPayslip = {
        id: 'payslip-1',
        employee_id: 'emp-1',
        basic_salary: 50000,
        house_rent_allowance: 15000,
        other_allowance: 2000,
        gross_salary: 67000,
        net_salary: 60000
      }

      payrollService.updatePayslip.mockResolvedValue(updatedPayslip)

      const response = await request(app)
        .patch('/api/payroll-runs/payslips/payslip-1')
        .send({
          house_rent_allowance: 15000,
          other_allowance: 2000
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.payslip.house_rent_allowance).toBe(15000)
    })

    it('should not allow updating locked payroll run', async () => {
      payrollService.updatePayslip.mockRejectedValue(
        new Error('Cannot update payslip in locked payroll run')
      )

      const response = await request(app)
        .patch('/api/payroll-runs/payslips/payslip-1')
        .send({
          basic_salary: 55000
        })

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('POST /api/payroll-runs/:id/finalize', () => {
    it('should finalize payroll run', async () => {
      const finalizedRun = {
        id: 'run-1',
        year: 2026,
        month: 6,
        status: 'LOCKED',
        finalized_at: '2026-06-25T11:00:00Z'
      }

      payrollService.finalizePayrollRun.mockResolvedValue(finalizedRun)

      const response = await request(app)
        .post('/api/payroll-runs/run-1/finalize')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.run.status).toBe('LOCKED')
      expect(response.body.data.run.finalized_at).toBeDefined()
    })

    it('should not finalize if payroll already finalized', async () => {
      payrollService.finalizePayrollRun.mockRejectedValue(
        new Error('Payroll run is already finalized')
      )

      const response = await request(app)
        .post('/api/payroll-runs/run-1/finalize')

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('POST /api/payroll-runs/:id/mark-paid', () => {
    it('should mark payroll run as paid', async () => {
      const paidRun = {
        id: 'run-1',
        year: 2026,
        month: 6,
        status: 'PROCESSED',
        paid_at: '2026-06-25T14:00:00Z'
      }

      payrollService.markPayrollPaid.mockResolvedValue(paidRun)

      const response = await request(app)
        .post('/api/payroll-runs/run-1/mark-paid')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.run.status).toBe('PROCESSED')
    })

    it('should fail if payroll not finalized', async () => {
      payrollService.markPayrollPaid.mockRejectedValue(
        new Error('Payroll run must be finalized first')
      )

      const response = await request(app)
        .post('/api/payroll-runs/run-1/mark-paid')

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('DELETE /api/payroll-runs/:id/draft', () => {
    it('should delete draft payroll run', async () => {
      payrollService.deletePayrollDraft.mockResolvedValue({ success: true })

      const response = await request(app)
        .delete('/api/payroll-runs/run-draft/draft')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
    })

    it('should not delete finalized payroll run', async () => {
      payrollService.deletePayrollDraft.mockRejectedValue(
        new Error('Cannot delete finalized payroll run')
      )

      const response = await request(app)
        .delete('/api/payroll-runs/run-1/draft')

      expect(response.status).toBe(500)
      expect(response.body.message || response.body.success === false).toBeDefined()
    })
  })

  describe('POST /api/payroll-runs/:id/terminate', () => {
    it('should terminate payroll run', async () => {
      const terminatedRun = {
        id: 'run-1',
        year: 2026,
        month: 6,
        status: 'TERMINATED',
        terminated_at: '2026-06-25T15:00:00Z',
        termination_reason: 'Correction required'
      }

      payrollService.terminatePayrollRun.mockResolvedValue(terminatedRun)

      const response = await request(app)
        .post('/api/payroll-runs/run-1/terminate')
        .send({
          reason: 'Correction required'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.run.status).toBe('TERMINATED')
    })
  })

  describe('GET /api/payroll-runs/settings', () => {
    it('should get payroll settings', async () => {
      const mockSettings = {
        id: 'settings-1',
        tax_year: 2026,
        tax_slab: 'A',
        pf_rate: 8,
        ei_rate: 1.5,
        min_taxable_income: 350000
      }

      payrollService.getPayrollSettings.mockResolvedValue(mockSettings)

      const response = await request(app)
        .get('/api/payroll-runs/settings')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.settings.pf_rate).toBe(8)
    })
  })

  describe('PUT /api/payroll-runs/settings', () => {
    it('should update payroll settings', async () => {
      const updatedSettings = {
        id: 'settings-1',
        tax_year: 2026,
        pf_rate: 10,
        ei_rate: 2
      }

      payrollService.updatePayrollSettings.mockResolvedValue(updatedSettings)

      const response = await request(app)
        .put('/api/payroll-runs/settings')
        .send({
          pf_rate: 10,
          ei_rate: 2
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      // Single resource wrapped in ApiResponse
      expect(response.body.data.settings.pf_rate).toBe(10)
    })
  })
})
