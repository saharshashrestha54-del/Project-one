const prisma = require('../../lib/prisma');
const systemSettingsModel = require('../../models/systemSettingsModel');
const payrollRunService = require('../../services/impl/payrollRun.serviceImpl');

jest.mock('../../lib/prisma', () => ({
  payroll_runs: {
    findFirst: jest.fn(),
    deleteMany: jest.fn(),
    create: jest.fn()
  },
  employees: {
    findMany: jest.fn()
  },
  attendance: {
    findMany: jest.fn()
  },
  leave_settlements: {
    findMany: jest.fn(),
    updateMany: jest.fn()
  },
  leave_requests: {
    findMany: jest.fn()
  },
  payslips: {
    createMany: jest.fn()
  },
  $transaction: jest.fn()
}));

jest.mock('../../models/systemSettingsModel', () => ({
  getSetting: jest.fn()
}));

jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}));

describe('PayrollRunService - Payroll Generation Calculations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default system settings mock
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_tds_slabs')) return [];
      if (key.includes('_ssf_rates')) return { employee_rate: 0, employer_rate: 0 };
      if (key.includes('_pf_rates')) return { employee_rate: 0, employer_rate: 0 };
      if (key.includes('_cit_rate')) return { rate: 0 };
      if (key.includes('_work_days')) return [0, 1, 2, 3, 4, 5];
      return null;
    });

    // Default prisma mock implementations
    prisma.payroll_runs.findFirst.mockResolvedValue(null);
    prisma.payroll_runs.deleteMany.mockResolvedValue({ count: 0 });
    prisma.attendance.findMany.mockResolvedValue([]);
    prisma.leave_settlements.findMany.mockResolvedValue([]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    
    prisma.$transaction.mockImplementation(async (callback) => {
      return await callback(prisma);
    });
    
    prisma.payroll_runs.create.mockResolvedValue({ id: 100, month: 7, year: 2026 });
    prisma.payslips.createMany.mockResolvedValue({ count: 1 });
  });

  it('should include both recurring and one-time allowances in the creation month', async () => {
    // Setup employees with allowances
    // Employee 1: basic_salary: 50000, 
    // - Recurring allowance: NRs 2000 (created in June)
    // - One-time allowance: NRs 1500 (created mid-July, created_at: 2026-07-15)
    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      deductions: [],
      employee_allowances: [
        {
          id: 10,
          amount: 2000,
          is_recurring: true,
          created_at: new Date('2026-06-10T10:00:00.000Z'),
          allowance_type: { name: 'Food Allowance', is_percentage: false }
        },
        {
          id: 11,
          amount: 1500,
          is_recurring: false,
          created_at: new Date('2026-07-15T10:00:00.000Z'),
          allowance_type: { name: 'Bonus Allowance', is_percentage: false }
        }
      ],
      users: { name: 'Test Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);

    // Generate payroll for July 2026 (month = 7, year = 2026)
    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    // Verify payslips created: allowances should be 2000 (recurring) + 1500 (one-time) = 3500
    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    expect(payslipData[0].allowances).toBe(3500);
    expect(payslipData[0].gross_salary).toBe(53500); // 50000 + 3500
  });

  it('should skip the one-time allowance in subsequent months', async () => {
    // Same employee with recurring and one-time allowances (one-time created in July)
    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      deductions: [],
      employee_allowances: [
        {
          id: 10,
          amount: 2000,
          is_recurring: true,
          created_at: new Date('2026-06-10T10:00:00.000Z'),
          allowance_type: { name: 'Food Allowance', is_percentage: false }
        },
        {
          id: 11,
          amount: 1500,
          is_recurring: false,
          created_at: new Date('2026-07-15T10:00:00.000Z'),
          allowance_type: { name: 'Bonus Allowance', is_percentage: false }
        }
      ],
      users: { name: 'Test Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);

    // Generate payroll for August 2026 (month = 8, year = 2026)
    await payrollRunService.generatePayrollRun(1, 8, 2026, 999);

    // Verify payslips created: allowances should only be 2000 (recurring) because August is after creation month (July)
    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    expect(payslipData[0].allowances).toBe(2000);
    expect(payslipData[0].gross_salary).toBe(52000); // 50000 + 2000
  });

  it('should calculate unpaid leaves basic salary deduction correctly', async () => {
    // Employee basic salary: 62000. Under 31-day month (July), 2 days unpaid leaves should deduct 4000.
    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 62000,
      cit_contribution_amount: 0,
      deductions: [],
      employee_allowances: [],
      users: { name: 'Test Employee' }
    };

    const mockUnpaidLeaves = [
      {
        id: 20,
        employee_id: 1,
        status: 'APPROVED',
        start_date: new Date('2026-07-07T00:00:00.000Z'),
        end_date: new Date('2026-07-08T23:59:59.000Z'),
        duration_type: 'FULL_DAY',
        leave_type: { name: 'Unpaid Leave', is_paid: false }
      }
    ];

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue(mockUnpaidLeaves);
    
    // 27 total workdays - 2 leave days = 25 present days needed to avoid absent deduction
    const mockAttendance = Array(25).fill({ employee_id: 1 });
    prisma.attendance.findMany.mockResolvedValue(mockAttendance);

    // Generate payroll for July 2026 (month = 7, year = 2026) -> 31 days
    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    // Expected basic salary: 62000 - (62000 * 2 / 31) = 62000 - 4000 = 58000
    expect(payslipData[0].basic_salary).toBe(58000);
    expect(payslipData[0].gross_salary).toBe(62000);
    expect(payslipData[0].absent_deduction).toBe(4000);
  });

  it('should treat absent days as unpaid leaves and deduct from basic salary accordingly', async () => {
    // Employee basic salary: 62000. Under 31-day month (July), 2 absent days should deduct 4000.
    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 62000,
      cit_contribution_amount: 0,
      deductions: [],
      employee_allowances: [],
      users: { name: 'Test Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue([]); // 0 approved leaves
    
    // 27 total workdays - 2 absent days = 25 present days
    const mockAttendance = Array(25).fill({ employee_id: 1 });
    prisma.attendance.findMany.mockResolvedValue(mockAttendance);

    // Generate payroll for July 2026 (month = 7, year = 2026) -> 31 days
    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    expect(payslipData[0].basic_salary).toBe(58000);
    expect(payslipData[0].gross_salary).toBe(62000);
    expect(payslipData[0].absent_days).toBe(2);
    expect(payslipData[0].absent_deduction).toBe(4000);
  });

  it('should calculate SSF contribution and exempt 1% SST for SSF-registered employees', async () => {
    // Override settings to have active SSF rates and TDS slabs
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_tds_slabs')) {
        return [
          { min: 0, max: 500000, rate: 1 },
          { min: 500001, max: 700000, rate: 10 }
        ];
      }
      if (key.includes('_ssf_rates')) return { employee_rate: 11, employer_rate: 20 };
      if (key.includes('_cit_rate')) return { rate: 0 };
      if (key.includes('_work_days')) return [0, 1, 2, 3, 4, 5];
      return null;
    });

    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      ssf_number: '1000203040',
      deductions: [],
      employee_allowances: [],
      users: { name: 'Ssf Registered Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    prisma.attendance.findMany.mockResolvedValue([]);

    // Generate monthly payroll run (month = 7, year = 2026)
    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    // SSF = 11% of 60000 (50000 basic + 10000 employer SSF) = 6600
    expect(payslipData[0].ssf_employee).toBe(6600);
    expect(payslipData[0].ssf_employer).toBe(10000);

    // Taxable: 60000 - 6600 = 53400 monthly -> 640800 annual
    // Exempt first slab (0-500000) -> 0 tax
    // Second slab (500001-700000) -> 140800 @ 10% = 14080 annual -> 1173.33 monthly
    expect(payslipData[0].tax_amount).toBe(1173.33);
  });

  it('should not calculate SSF contribution and apply 1% SST for non-SSF-registered employees', async () => {
    // Override settings to have active SSF rates and TDS slabs
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_tds_slabs')) {
        return [
          { min: 0, max: 500000, rate: 1 },
          { min: 500001, max: 700000, rate: 10 }
        ];
      }
      if (key.includes('_ssf_rates')) return { employee_rate: 11, employer_rate: 20 };
      if (key.includes('_cit_rate')) return { rate: 0 };
      if (key.includes('_pf_rates')) return { employee_rate: 0, employer_rate: 0 };
      if (key.includes('_work_days')) return [0, 1, 2, 3, 4, 5];
      return null;
    });

    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      ssf_number: '', // empty -> not registered
      deductions: [],
      employee_allowances: [],
      users: { name: 'Non Ssf Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    prisma.attendance.findMany.mockResolvedValue([]);

    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;

    // No SSF calculation
    expect(payslipData[0].ssf_employee).toBe(0);
    expect(payslipData[0].ssf_employer).toBe(0);

    // Taxable: 50000 monthly -> 600000 annual
    // First slab (0-500000) @ 1% = 5000
    // Second slab (500001-700000) -> 100000 @ 10% = 10000
    // Total annual tax = 15000 -> 1250 monthly
    expect(payslipData[0].tax_amount).toBe(1249.99);
  });

  it('should calculate voluntary PF contribution (10% employee / 10% employer based on basic salary) for voluntary-PF-enrolled employees', async () => {
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_tds_slabs')) {
        return [
          { min: 0, max: 500000, rate: 1 },
          { min: 500001, max: 700000, rate: 10 }
        ];
      }
      if (key.includes('_ssf_rates')) return { employee_rate: 11, employer_rate: 20 };
      if (key.includes('_cit_rate')) return { rate: 0 };
      if (key.includes('_work_days')) return [0, 1, 2, 3, 4, 5];
      return null;
    });

    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      ssf_number: '',
      voluntary_pf: true,
      deductions: [],
      employee_allowances: [],
      users: { name: 'Voluntary PF Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    prisma.attendance.findMany.mockResolvedValue([]);

    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    expect(prisma.payslips.createMany).toHaveBeenCalledTimes(1);
    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;

    // Voluntary PF: 10% of basic salary (50000) = 5000 employee and 5000 employer
    expect(payslipData[0].pf_employee).toBe(5000);
    expect(payslipData[0].pf_employer).toBe(5000);
    expect(payslipData[0].ssf_employee).toBe(0);
    expect(payslipData[0].ssf_employer).toBe(0);
  });

  it('should skip voluntary PF calculations if the tenant scheme setting is SSF Only', async () => {
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_tds_slabs')) return [];
      if (key.includes('_ssf_rates')) return { employee_rate: 11, employer_rate: 20 };
      if (key.includes('_cit_rate')) return { rate: 0 };
      if (key.includes('_payroll_scheme')) return { option: 'SSF' };
      if (key.includes('_work_days')) return [0, 1, 2, 3, 4, 5];
      return null;
    });

    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      ssf_number: '',
      voluntary_pf: true,
      deductions: [],
      employee_allowances: [],
      users: { name: 'Voluntary PF Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    prisma.attendance.findMany.mockResolvedValue([]);

    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    // Expected: 0 PF/SSF calculations
    expect(payslipData[0].ssf_employee).toBe(0);
    expect(payslipData[0].ssf_employer).toBe(0);
  });

  it('should calculate standard PF (10% basic salary) instead of SSF if the tenant scheme setting is PF Only', async () => {
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_tds_slabs')) return [];
      if (key.includes('_ssf_rates')) return { employee_rate: 11, employer_rate: 20 };
      if (key.includes('_cit_rate')) return { rate: 0 };
      if (key.includes('_payroll_scheme')) return { option: 'PF' };
      if (key.includes('_work_days')) return [0, 1, 2, 3, 4, 5];
      return null;
    });

    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      basic_salary: 50000,
      cit_contribution_amount: 0,
      ssf_number: '1000203040',
      voluntary_pf: false,
      deductions: [],
      employee_allowances: [],
      users: { name: 'Ssf Registered Employee' }
    };

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    prisma.attendance.findMany.mockResolvedValue([]);

    await payrollRunService.generatePayrollRun(1, 7, 2026, 999);

    const payslipData = prisma.payslips.createMany.mock.calls[0][0].data;
    // Expected: standard 10% PF = 5000 employee and 5000 employer
    expect(payslipData[0].pf_employee).toBe(5000);
    expect(payslipData[0].pf_employer).toBe(5000);
    expect(payslipData[0].ssf_employee).toBe(0);
    expect(payslipData[0].ssf_employer).toBe(0);
  });
});
