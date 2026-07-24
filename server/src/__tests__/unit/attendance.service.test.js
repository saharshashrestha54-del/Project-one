const prisma = require('../../lib/prisma');
const systemSettingsModel = require('../../models/systemSettingsModel');
const attendanceService = require('../../services/impl/attendance.serviceImpl');
const { getUserScope } = require('../../utils/authScope');

jest.mock('../../lib/prisma', () => ({
  employees: {
    findMany: jest.fn()
  },
  attendance: {
    findMany: jest.fn()
  },
  leave_requests: {
    findMany: jest.fn()
  },
  public_holidays: {
    findMany: jest.fn()
  }
}));

jest.mock('../../models/systemSettingsModel', () => ({
  getSetting: jest.fn()
}));

jest.mock('../../utils/authScope', () => ({
  getUserScope: jest.fn()
}));

jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}));

describe('AttendanceService - getAttendanceSummary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default system settings mock
    systemSettingsModel.getSetting.mockImplementation((key) => {
      if (key.includes('_work_days')) return [1, 2, 3, 4, 5]; // Mon-Fri
      return null;
    });

    // Default auth scope mock
    getUserScope.mockResolvedValue({
      scope: 'ORGANIZATION',
      branchId: null,
      departmentId: null
    });

    // Default prisma mock implementations
    prisma.public_holidays.findMany.mockResolvedValue([]);
  });

  it('should calculate present, absent, leave, and unpaid leave days correctly', async () => {
    // 5 calendar days: 2026-07-06 (Mon) to 2026-07-10 (Fri)
    // All 5 days are working days (Mon-Fri)
    
    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      users: { name: 'John Doe', email: 'john@example.com' },
      branch: { name: 'Main Branch' },
      department: { name: 'Engineering' },
      position: 'Developer',
      branch_id: 10,
      department_id: 20
    };

    // Employee was present on 2026-07-06
    const mockAttendance = [
      {
        id: 100,
        employee_id: 1,
        date: new Date('2026-07-06T00:00:00.000Z')
      }
    ];

    // Employee had approved leave from 2026-07-07 to 2026-07-07 (1 day casual paid leave)
    // Employee had approved unpaid leave from 2026-07-08 to 2026-07-08 (1 day unpaid leave)
    const mockLeaves = [
      {
        id: 200,
        employee_id: 1,
        status: 'APPROVED',
        start_date: new Date('2026-07-07T00:00:00.000Z'),
        end_date: new Date('2026-07-07T23:59:59.000Z'),
        duration_type: 'FULL_DAY',
        leave_type: { name: 'Casual Leave', is_paid: true }
      },
      {
        id: 201,
        employee_id: 1,
        status: 'APPROVED',
        start_date: new Date('2026-07-08T00:00:00.000Z'),
        end_date: new Date('2026-07-08T23:59:59.000Z'),
        duration_type: 'FULL_DAY',
        leave_type: { name: 'Unpaid Leave', is_paid: false }
      }
    ];

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.attendance.findMany.mockResolvedValue(mockAttendance);
    prisma.leave_requests.findMany.mockResolvedValue(mockLeaves);

    const result = await attendanceService.getAttendanceSummary(
      1,
      { start_date: '2026-07-06', end_date: '2026-07-10' },
      999,
      'ADMIN'
    );

    expect(result.report).toHaveLength(1);
    expect(result.report[0]).toEqual({
      employeeId: 1,
      name: 'John Doe',
      email: 'john@example.com',
      department: 'Engineering',
      branch: 'Main Branch',
      position: 'Developer',
      presentDays: 1,      // 2026-07-06
      leaveDays: 2,        // 2026-07-07 and 2026-07-08
      unpaidLeaveDays: 1,  // 2026-07-08
      absentDays: 2,       // 2026-07-09 and 2026-07-10
      days: {
        '2026-07-06': 'P',
        '2026-07-07': 'L',
        '2026-07-08': 'L',
        '2026-07-09': 'A',
        '2026-07-10': 'A'
      }
    });
  });

  it('should exclude weekends and holidays from absent calculations', async () => {
    // 4 calendar days: 2026-07-03 (Fri) to 2026-07-06 (Mon)
    // 2026-07-03 (Fri): Workday (Holiday)
    // 2026-07-04 (Sat): Weekend
    // 2026-07-05 (Sun): Weekend
    // 2026-07-06 (Mon): Workday (Absent)
    
    const mockEmployee = {
      id: 1,
      tenant_id: 1,
      users: { name: 'John Doe', email: 'john@example.com' },
      branch: { name: 'Main Branch' },
      department: { name: 'Engineering' },
      position: 'Developer',
      branch_id: 10,
      department_id: 20
    };

    // Public holiday on 2026-07-03 (Fri)
    const mockHolidays = [
      {
        id: 50,
        tenant_id: 1,
        name: 'Constitution Day',
        date: new Date('2026-07-03T00:00:00.000Z')
      }
    ];

    prisma.employees.findMany.mockResolvedValue([mockEmployee]);
    prisma.attendance.findMany.mockResolvedValue([]);
    prisma.leave_requests.findMany.mockResolvedValue([]);
    prisma.public_holidays.findMany.mockResolvedValue(mockHolidays);

    const result = await attendanceService.getAttendanceSummary(
      1,
      { start_date: '2026-07-03', end_date: '2026-07-06' },
      999,
      'ADMIN'
    );

    expect(result.report).toHaveLength(1);
    expect(result.report[0].presentDays).toBe(1); // Saturday 2026-07-04 is counted as present
    expect(result.report[0].leaveDays).toBe(0);
    expect(result.report[0].absentDays).toBe(1); // Only Mon 2026-07-06 is counted as absent (Fri is holiday, Sun is weekend)
  });
});
