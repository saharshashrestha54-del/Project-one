-- Add performance indexes for frequently queried fields
-- These improve query performance for filtering and sorting operations

-- Employees table indexes
-- Used for filtering employees by tenant and branch
CREATE INDEX idx_employees_tenant_id ON employees(tenant_id);
CREATE INDEX idx_employees_branch_id ON employees(branch_id);
CREATE INDEX idx_employees_department_id ON employees(department_id);
CREATE INDEX idx_employees_tenant_branch ON employees(tenant_id, branch_id);
CREATE INDEX idx_employees_is_active ON employees(is_active);

-- Attendance table indexes
-- Used for filtering attendance records by employee and date ranges
CREATE INDEX idx_attendance_employee_id ON attendance(employee_id);
CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_attendance_employee_date ON attendance(employee_id, date);

-- Leave requests table indexes
-- Used for filtering leave requests by employee, status, and dates
CREATE INDEX idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX idx_leave_requests_status ON leave_requests(status);
CREATE INDEX idx_leave_requests_employee_status ON leave_requests(employee_id, status);
CREATE INDEX idx_leave_requests_start_date ON leave_requests(start_date);
CREATE INDEX idx_leave_requests_end_date ON leave_requests(end_date);

-- Payslips table indexes
-- Used for filtering payslips by payroll run and employee
CREATE INDEX idx_payslips_payroll_run_id ON payslips(payroll_run_id);
CREATE INDEX idx_payslips_employee_id ON payslips(employee_id);
CREATE INDEX idx_payslips_payroll_employee ON payslips(payroll_run_id, employee_id);

-- Payroll runs table indexes
-- Used for filtering payroll runs by tenant, status, and period
CREATE INDEX idx_payroll_runs_tenant_id ON payroll_runs(tenant_id);
CREATE INDEX idx_payroll_runs_status ON payroll_runs(status);
CREATE INDEX idx_payroll_runs_period ON payroll_runs(period);
CREATE INDEX idx_payroll_runs_tenant_status ON payroll_runs(tenant_id, status);

-- Audit logs table indexes
-- Used for filtering audit logs by user and date
CREATE INDEX idx_audit_logs_performed_by ON audit_logs(performed_by);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity);
CREATE INDEX idx_audit_logs_performed_created ON audit_logs(performed_by, created_at);

-- Leave settlements table indexes
-- Used for filtering leave settlements by employee and status
CREATE INDEX idx_leave_settlements_employee_id ON leave_settlements(employee_id);
CREATE INDEX idx_leave_settlements_status ON leave_settlements(status);
CREATE INDEX idx_leave_settlements_payroll_run_id ON leave_settlements(payroll_run_id);

-- User branch roles table indexes
-- Used for permission lookups by user and role
CREATE INDEX idx_user_branch_roles_user_id ON user_branch_roles(user_id);
CREATE INDEX idx_user_branch_roles_branch_id ON user_branch_roles(branch_id);
CREATE INDEX idx_user_branch_roles_role ON user_branch_roles(role);

-- Users table indexes
-- Used for lookups by email and tenant
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_is_active ON users(is_active);

-- Branches table indexes
CREATE INDEX idx_branches_tenant_id ON branches(tenant_id);

-- Departments table indexes
CREATE INDEX idx_departments_branch_id ON departments(branch_id);

-- Leave types indexes
CREATE INDEX idx_leave_types_tenant_id ON leave_types(tenant_id);

-- Leave balances indexes
CREATE INDEX idx_leave_balances_employee_id ON leave_balances(employee_id);
CREATE INDEX idx_leave_balances_employee_year ON leave_balances(employee_id, year);
