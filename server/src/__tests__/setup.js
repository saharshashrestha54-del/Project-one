/**
 * Jest Setup File
 * Global test configuration and utilities
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/mercury_payroll_test';

// Mock console methods to reduce noise in test output
global.console.debug = jest.fn();
global.console.info = jest.fn();

// Global test timeout
jest.setTimeout(10000);

// Common test utilities
global.testUtils = {
  /**
   * Create mock employee
   */
  createMockEmployee: (overrides = {}) => ({
    id: 1,
    tenant_id: 1,
    branch_id: 1,
    department_id: 1,
    user_id: 1,
    first_name: 'John',
    last_name: 'Doe',
    phone: '9841234567',
    position: 'Developer',
    basic_salary: 50000,
    is_active: true,
    join_date: new Date('2024-01-01'),
    created_at: new Date(),
    ...overrides,
  }),

  /**
   * Create mock leave
   */
  createMockLeave: (overrides = {}) => ({
    id: 1,
    employee_id: 1,
    leave_type_id: 1,
    start_date: '2026-01-15',
    end_date: '2026-01-17',
    days_requested: 3,
    reason: 'Vacation',
    status: 'PENDING',
    dept_head_status: 'PENDING',
    hr_status: 'PENDING',
    is_extra: false,
    applied_at: new Date(),
    ...overrides,
  }),

  /**
   * Create mock leave balance
   */
  createMockLeaveBalance: (overrides = {}) => ({
    id: 1,
    employee_id: 1,
    leave_type_id: 1,
    year: 2026,
    total_allocated: 10,
    used: 2,
    carried_forward: 0,
    created_at: new Date(),
    ...overrides,
  }),

  /**
   * Create mock leave type
   */
  createMockLeaveType: (overrides = {}) => ({
    id: 1,
    tenant_id: 1,
    name: 'Casual Leave',
    description: 'Casual leave for personal reasons',
    is_paid: true,
    year_end_policy: 'LAPSE',
    max_carry_forward: 5,
    max_encash_days: 3,
    encash_min_balance: 2,
    is_deleted: false,
    created_at: new Date(),
    ...overrides,
  }),

  /**
   * Create mock settlement
   */
  createMockSettlement: (overrides = {}) => ({
    id: 1,
    employee_id: 1,
    leave_type_id: 1,
    fiscal_year: '2082/83',
    total_allocated: 10,
    total_used: 2,
    remaining_balance: 8,
    action: 'CARRY_FORWARD',
    carry_forward_days: 5,
    encash_days: 0,
    lapsed_days: 3,
    encash_amount: 0,
    status: 'DRAFT',
    created_at: new Date(),
    ...overrides,
  }),

  /**
   * Wait for async operations
   */
  delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
};
