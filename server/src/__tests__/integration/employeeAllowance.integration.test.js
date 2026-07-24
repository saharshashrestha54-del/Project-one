const request = require('supertest');
const express = require('express');
const employeeAllowanceRoutes = require('../../routes/employeeAllowanceRoutes');
const errorHandler = require('../../middleware/errorHandler');

const app = express();
app.use(express.json());
app.use('/api/employees/:employeeId/allowances', employeeAllowanceRoutes);
app.use(errorHandler);

jest.mock('../../lib/prisma', () => ({}));

jest.mock('../../middleware/auth', () => {
  const requireAuth = jest.fn((req, res, next) => {
    req.user = {
      id: 'user-123',
      tenant_id: 'tenant-123',
      role: 'ADMIN'
    };
    next();
  });
  const requireRole = jest.fn((roles) => (req, res, next) => {
    if (roles.includes(req.user.role)) {
      next();
    } else {
      res.status(403).json({ success: false, message: 'Insufficient permissions' });
    }
  });

  global.tempMockRequireAuth = requireAuth;
  global.tempMockRequireRole = requireRole;

  return { requireAuth, requireRole };
});

const mockRequireAuth = global.tempMockRequireAuth;

jest.mock('../../services/impl/employeeAllowance.serviceImpl');
const employeeAllowanceService = require('../../services/impl/employeeAllowance.serviceImpl');

describe('Employee Allowance Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRequireAuth.mockImplementation((req, res, next) => {
      req.user = {
        id: 'user-123',
        tenant_id: 'tenant-123',
        role: 'ADMIN'
      };
      next();
    });
  });

  describe('GET /api/employees/:employeeId/allowances', () => {
    it('should list employee allowances', async () => {
      const mockAllowances = [
        {
          id: 1,
          employee_id: 2,
          allowance_type_id: 3,
          amount: 2500,
          is_active: true,
          allowance_type: { name: 'Food Allowance', is_percentage: false }
        }
      ];

      employeeAllowanceService.list.mockResolvedValue(mockAllowances);

      const response = await request(app)
        .get('/api/employees/2/allowances');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.employee_allowances).toHaveLength(1);
      expect(response.body.data.employee_allowances[0].amount).toBe(2500);
    });
  });

  describe('POST /api/employees/:employeeId/allowances', () => {
    it('should assign allowance to employee', async () => {
      const mockAllowance = {
        id: 1,
        employee_id: 2,
        allowance_type_id: 3,
        amount: 10,
        is_active: true
      };

      employeeAllowanceService.create.mockResolvedValue(mockAllowance);

      const response = await request(app)
        .post('/api/employees/2/allowances')
        .send({
          allowance_type_id: 3,
          amount: 10
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.employee_allowance.amount).toBe(10);
    });

    it('should validate inputs using DTO', async () => {
      const response = await request(app)
        .post('/api/employees/2/allowances')
        .send({
          amount: -5
        });

      expect(response.status).toBe(400);
    });
  });
});
