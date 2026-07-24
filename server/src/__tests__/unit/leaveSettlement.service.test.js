/**
 * Leave Settlement Service Unit Tests
 * Tests for leave settlement business logic (year-end processing)
 */

const LeaveSettlementService = require('../../services/impl/leaveSettlement.serviceImpl');
const leaveSettlementModel = require('../../models/leaveSettlementModel');
const employeeModel = require('../../models/employeeModel');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');

jest.mock('../../models/leaveSettlementModel');
jest.mock('../../models/employeeModel');
jest.mock('../../lib/prisma', () => ({
  leave_types: { findMany: jest.fn(), findUnique: jest.fn() },
  leave_balances: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), create: jest.fn() },
  employees: { findMany: jest.fn(), findFirst: jest.fn() },
  leave_settlements: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
  user_branch_roles: { findFirst: jest.fn() },
  payroll_runs: { findUnique: jest.fn() },
  audit_logs: { create: jest.fn() },
  $transaction: jest.fn(),
}));
jest.mock('../../utils/authScope', () => ({
  getUserScope: jest.fn(),
}));
jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
}));

describe('LeaveSettlementService', () => {
  let service;
  const mockAuthScope = require('../../utils/authScope');

  beforeEach(() => {
    service = LeaveSettlementService;
    jest.clearAllMocks();
  });

  describe('getEligibleEmployees', () => {
    const fiscalYear = '2082/83';
    const tenantId = 1;
    const userId = 5;
    const role = 'HR';

    it('should return eligible employees with remaining leave balance', async () => {
      const mockEmployees = [
        {
          id: 1,
          users: { name: 'John Doe' },
          department: { name: 'Engineering' },
          branch: { name: 'Main Branch' },
          basic_salary: 50000,
          leave_balances: [
            {
              leave_type_id: 1,
              total_allocated: 10,
              used: 2,
              leave_type: { name: 'Casual Leave' },
            },
          ],
        },
      ];

      const prisma = require('../../lib/prisma');
      prisma.employees.findMany.mockResolvedValue(mockEmployees);
      prisma.leave_settlements.findMany.mockResolvedValue([]);
      mockAuthScope.getUserScope.mockResolvedValue({
        scope: 'ORGANIZATION',
        branchId: null,
        departmentId: null,
      });

      const result = await service.getEligibleEmployees(tenantId, fiscalYear, userId, role);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result[0].employee_name).toBe('John Doe');
      expect(result[0].remaining_balance).toBe(8);
    });

    it('should filter by branch for branch-scoped users', async () => {
      const prisma = require('../../lib/prisma');
      mockAuthScope.getUserScope.mockResolvedValue({
        scope: 'BRANCH',
        branchId: 1,
        departmentId: null,
      });
      prisma.employees.findMany.mockResolvedValue([]);
      prisma.leave_settlements.findMany.mockResolvedValue([]);

      await service.getEligibleEmployees(tenantId, fiscalYear, userId, role);

      expect(mockAuthScope.getUserScope).toHaveBeenCalledWith(userId, role);
    });

    it('should filter by department for department-scoped users', async () => {
      const prisma = require('../../lib/prisma');
      mockAuthScope.getUserScope.mockResolvedValue({
        scope: 'DEPARTMENT',
        branchId: 1,
        departmentId: 2,
      });
      prisma.employees.findMany.mockResolvedValue([]);
      prisma.leave_settlements.findMany.mockResolvedValue([]);

      await service.getEligibleEmployees(tenantId, fiscalYear, userId, role);

      expect(mockAuthScope.getUserScope).toHaveBeenCalledWith(userId, role);
    });

    it('should throw error for invalid fiscal year format', async () => {
      mockAuthScope.getUserScope.mockResolvedValue({
        scope: 'ORGANIZATION',
      });

      await expect(
        service.getEligibleEmployees(tenantId, 'invalid', userId, role)
      ).rejects.toThrow(BadRequestError);
    });

    it('should exclude employees with zero remaining balance', async () => {
      const mockEmployees = [
        {
          id: 1,
          users: { name: 'Employee 1' },
          department: { name: 'Dept' },
          branch: { name: 'Branch' },
          basic_salary: 50000,
          leave_balances: [
            {
              leave_type_id: 1,
              total_allocated: 5,
              used: 5,
              leave_type: { name: 'Casual' },
            },
          ],
        },
      ];

      const prisma = require('../../lib/prisma');
      prisma.employees.findMany.mockResolvedValue(mockEmployees);
      prisma.leave_settlements.findMany.mockResolvedValue([]);
      mockAuthScope.getUserScope.mockResolvedValue({
        scope: 'ORGANIZATION',
      });

      const result = await service.getEligibleEmployees(tenantId, fiscalYear, userId, role);

      expect(result).toEqual([]);
    });
  });

  describe('listSettlements', () => {
    it('should return all settlements for fiscal year', async () => {
      const mockSettlements = [
        {
          id: 1,
          employee_name: 'John Doe',
          action: 'CARRY_FORWARD',
          status: 'DRAFT',
        },
      ];

      leaveSettlementModel.findByTenant.mockResolvedValue(mockSettlements);
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      const result = await service.listSettlements(1, { fiscal_year: '2082/83' }, 5, 'ADMIN');

      expect(result).toEqual(mockSettlements);
      expect(leaveSettlementModel.findByTenant).toHaveBeenCalledWith(1, { fiscal_year: ['2082/83', '2025', '2025/26'] });
    });
  });

  describe('createOrUpdateSettlement', () => {
    const settlementInput = {
      employee_id: 1,
      leave_type_id: 1,
      fiscal_year: '2082/83',
      action: 'CARRY_FORWARD',
      carry_forward_days: 5,
      encash_days: 0,
    };

    it('should create settlement record', async () => {
      const mockEmployee = { id: 1, tenant_id: 1, branch_id: 1, basic_salary: 30000 };
      const mockBalance = { id: 1, total_allocated: 10, used: 2 };
      const mockLeaveType = { id: 1, max_carry_forward: 5 };
      const mockSettlement = { id: 1, ...settlementInput, status: 'HR_SUBMITTED' };

      const prisma = require('../../lib/prisma');
      prisma.employees.findFirst.mockResolvedValue(mockEmployee);
      prisma.leave_balances.findFirst.mockResolvedValue(mockBalance);
      prisma.leave_types.findUnique.mockResolvedValue(mockLeaveType);
      prisma.leave_settlements.findFirst.mockResolvedValue(null);
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      leaveSettlementModel.upsert.mockResolvedValue(mockSettlement);

      const result = await service.createOrUpdateSettlement(1, settlementInput, 5, 'ADMIN');

      expect(result).toEqual(mockSettlement);
      expect(leaveSettlementModel.upsert).toHaveBeenCalled();
    });

    it('should auto-approve settlement if created by admin for lapse or encashment', async () => {
      const adminLapseInput = {
        employee_id: 1,
        leave_type_id: 1,
        fiscal_year: '2082/83',
        action: 'LAPSE',
        carry_forward_days: 0,
        encash_days: 0,
      };
      const mockEmployee = { id: 1, tenant_id: 1, branch_id: 1, basic_salary: 30000 };
      const mockBalance = { id: 1, total_allocated: 10, used: 2 };
      const mockLeaveType = { id: 1, max_carry_forward: 5 };
      const mockSettlement = { id: 1, ...adminLapseInput, status: 'APPROVED', approved_by: 5 };

      const prisma = require('../../lib/prisma');
      prisma.employees.findFirst.mockResolvedValue(mockEmployee);
      prisma.leave_balances.findFirst.mockResolvedValue(mockBalance);
      prisma.leave_types.findUnique.mockResolvedValue(mockLeaveType);
      prisma.leave_settlements.findFirst.mockResolvedValue(null);
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      leaveSettlementModel.upsert.mockResolvedValue(mockSettlement);

      const result = await service.createOrUpdateSettlement(1, adminLapseInput, 5, 'ADMIN');

      expect(result.status).toBe('APPROVED');
      expect(result.approved_by).toBe(5);
      expect(leaveSettlementModel.upsert).toHaveBeenCalledWith(
        1, 1, '2082/83', 'YEARLY',
        expect.objectContaining({
          status: 'APPROVED',
          approved_by: 5
        })
      );
    });

    it('should validate fiscal year format', async () => {
      const invalidInput = { ...settlementInput, fiscal_year: 'invalid' };

      await expect(
        service.createOrUpdateSettlement(1, invalidInput, 5, 'ADMIN')
      ).rejects.toThrow(BadRequestError);
    });

    it('should validate action type', async () => {
      const mockEmployee = { id: 1, tenant_id: 1, branch_id: 1, basic_salary: 30000 };
      const mockBalance = { id: 1, total_allocated: 10, used: 2 };
      const mockLeaveType = { id: 1, max_carry_forward: 5 };
      const invalidInput = { ...settlementInput, action: 'INVALID_ACTION' };

      const prisma = require('../../lib/prisma');
      prisma.employees.findFirst.mockResolvedValue(mockEmployee);
      prisma.leave_balances.findFirst.mockResolvedValue(mockBalance);
      prisma.leave_types.findUnique.mockResolvedValue(mockLeaveType);
      prisma.leave_settlements.findFirst.mockResolvedValue(null);
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      await expect(
        service.createOrUpdateSettlement(1, invalidInput, 5, 'ADMIN')
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('approveSettlement', () => {
    it('should approve HR-submitted settlement', async () => {
      const settlementId = 1;
      const mockSettlement = { id: settlementId, tenant_id: 1, status: 'HR_SUBMITTED' };
      const approvedSettlement = { id: settlementId, status: 'APPROVED' };

      leaveSettlementModel.findById.mockResolvedValue(mockSettlement);
      leaveSettlementModel.update.mockResolvedValue(approvedSettlement);

      const result = await service.approveSettlement(settlementId, 5, 'ADMIN', 1);

      expect(result.status).toBe('APPROVED');
      expect(leaveSettlementModel.update).toHaveBeenCalledWith(settlementId, {
        status: 'APPROVED',
        approved_by: 5,
      });
    });

    it('should throw error if not admin', async () => {
      await expect(
        service.approveSettlement(1, 5, 'EMPLOYEE', 1)
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('rejectSettlement', () => {
    it('should reject settlement with reason', async () => {
      const settlementId = 1;
      const mockSettlement = { id: settlementId, tenant_id: 1, status: 'HR_SUBMITTED' };
      const rejectedSettlement = { id: settlementId, status: 'REJECTED' };

      leaveSettlementModel.findById.mockResolvedValue(mockSettlement);
      leaveSettlementModel.update.mockResolvedValue(rejectedSettlement);

      const result = await service.rejectSettlement(settlementId, 5, 'ADMIN', 'Invalid action', 1);

      expect(result.status).toBe('REJECTED');
    });
  });

  describe('processSettlements', () => {
    it('should process all approved settlements for fiscal year', async () => {
      const prisma = require('../../lib/prisma');
      prisma.$transaction.mockImplementation((callback) => callback(prisma));

      const mockSettlements = [
        { id: 1, employee_id: 1, leave_type_id: 1, carry_forward_days: 3, status: 'APPROVED', fiscal_year: '2082/83' },
      ];

      leaveSettlementModel.findByTenant.mockResolvedValue(mockSettlements);
      prisma.leave_balances.findFirst.mockResolvedValue(null);
      prisma.leave_balances.create.mockResolvedValue({});
      prisma.leave_settlements.update.mockResolvedValue({});

      const result = await service.processSettlements(1, '2082/83', 5, 'ADMIN');

      expect(result).toEqual({ processed: 1 });
      expect(leaveSettlementModel.findByTenant).toHaveBeenCalledWith(1, {
        fiscal_year: ['2082/83', '2025', '2025/26'],
        month: 'YEARLY',
        status: 'APPROVED',
      });
    });
  });

  describe('resetSettlement', () => {
    it('should delete draft settlement and restore UI state', async () => {
      const mockSettlement = { id: 1, tenant_id: 1, status: 'HR_SUBMITTED', employee: { branch_id: 1 } };
      leaveSettlementModel.findById.mockResolvedValue(mockSettlement);
      leaveSettlementModel.softDelete.mockResolvedValue({ deleted: true });
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      const result = await service.resetSettlement(1, 5, 'HR', 1);

      expect(result).toEqual({ deleted: true, id: 1 });
      expect(leaveSettlementModel.softDelete).toHaveBeenCalledWith(1, 5);
    });

    it('should throw error if settlement is already approved', async () => {
      const mockSettlement = { id: 1, tenant_id: 1, status: 'APPROVED', employee: { branch_id: 1 } };
      leaveSettlementModel.findById.mockResolvedValue(mockSettlement);
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      await expect(
        service.resetSettlement(1, 5, 'HR', 1)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('getSettlementSummary', () => {
    it('should return summary statistics', async () => {
      const mockSettlements = [
        { status: 'DRAFT', encash_days: 0, carry_forward_days: 5, lapsed_days: 2, encash_amount: 0 },
        { status: 'HR_SUBMITTED', encash_days: 2, carry_forward_days: 3, lapsed_days: 0, encash_amount: 2000 },
        { status: 'APPROVED', encash_days: 0, carry_forward_days: 0, lapsed_days: 4, encash_amount: 0 },
      ];

      leaveSettlementModel.findByTenant.mockResolvedValue(mockSettlements);
      mockAuthScope.getUserScope.mockResolvedValue({ scope: 'ORGANIZATION' });

      const result = await service.getSettlementSummary(1, '2082/83', 5, 'ADMIN');

      expect(result.total).toBe(3);
      expect(result.draft).toBe(1);
      expect(result.hr_submitted).toBe(1);
      expect(result.totalCarryDays).toBe(8);
      expect(result.totalEncashAmount).toBe(2000);
    });
  });

  describe('authorization checks', () => {
    it('should enforce tenant isolation', async () => {
      const mockSettlement = { id: 1, tenant_id: 2, status: 'HR_SUBMITTED' }; // Different tenant
      leaveSettlementModel.findById.mockResolvedValue(mockSettlement);

      await expect(
        service.approveSettlement(1, 5, 'ADMIN', 1)
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
