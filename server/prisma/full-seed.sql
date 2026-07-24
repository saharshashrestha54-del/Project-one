-- Complete Seed Script for Mercury Payroll System
-- Passwords: All users have password 'Saharsha1@' with hash: $2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC

BEGIN;

-- 1. Create Tenant
INSERT INTO tenants (name, address, location, pan_number) 
VALUES ('Test Organization', 'Kathmandu, Nepal', 'Kathmandu', 'PAN001');

-- Get the tenant_id (assuming it's 1 from auto-increment)
-- We'll use 1 in the statements below

-- 2. Create Users (All with password hash for: Saharsha1@)
INSERT INTO users (tenant_id, name, email, phone, password, role, is_verified, is_active) 
VALUES 
  (1, 'Rohit Admin', 'rohit@gmail.com', '9801234567', '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC', 'ADMIN', true, true),
  (1, 'John Doe', 'john@test.com', '9802234567', '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC', 'EMPLOYEE', true, true),
  (1, 'Jane Smith', 'jane@test.com', '9803234567', '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC', 'EMPLOYEE', true, true),
  (1, 'Aarav Sharma', 'aarav@test.com', '9804234567', '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC', 'EMPLOYEE', true, true);

-- 3. Create Department
INSERT INTO departments (tenant_id, name, description) 
VALUES (1, 'Engineering', 'Engineering Department');

-- 4. Create Branch
INSERT INTO branches (tenant_id, name) 
VALUES (1, 'Head Office');

-- 5. Create Employees (IDs: 2, 3 for John and Jane; user_id: 2, 3)
INSERT INTO employees (tenant_id, user_id, department_id, branch_id, basic_salary, ssf_number, cit_contribution_amount, voluntary_pf, contract_type, is_active) 
VALUES 
  (1, 2, 1, 1, 100000, 'SSF001', 5000, false, 'PERMANENT', true),
  (1, 3, 1, 1, 90000, 'SSF002', 5000, true, 'PERMANENT', true),
  (1, 4, 1, 1, 80000, NULL, 3000, false, 'PERMANENT', true);

-- 6. Create Leave Type
INSERT INTO leave_types (tenant_id, name, total_days, is_paid, allow_encashment, paid_type, is_active) 
VALUES (1, 'Annual Leave', 15, true, true, 'FULL', true);

-- 7. Create Leave Settlements with Encashment
INSERT INTO leave_settlements (tenant_id, employee_id, leave_type_id, fiscal_year, total_allocated, total_used, remaining_balance, action, encash_days, carry_forward_days, lapsed_days, encash_amount, encash_rate_per_day, status, month) 
VALUES 
  (1, 1, 1, '2081', 15, 10, 5, 'ENCASH', 5, 0, 0, 5000, 1000, 'APPROVED', 'June'),
  (1, 2, 1, '2081', 15, 8, 7, 'ENCASH', 3, 4, 0, 3000, 1000, 'APPROVED', 'June');

-- 8. Create Attendance Records for June 2026 (20 days for each employee)
-- Employee 1 (John Doe)
INSERT INTO attendance (employee_id, date, status, check_in_time, check_out_time) VALUES
  (1, '2026-06-01'::date, 'PRESENT', '2026-06-01 09:00:00', '2026-06-01 17:00:00'),
  (1, '2026-06-02'::date, 'PRESENT', '2026-06-02 09:00:00', '2026-06-02 17:00:00'),
  (1, '2026-06-03'::date, 'PRESENT', '2026-06-03 09:00:00', '2026-06-03 17:00:00'),
  (1, '2026-06-04'::date, 'PRESENT', '2026-06-04 09:00:00', '2026-06-04 17:00:00'),
  (1, '2026-06-05'::date, 'PRESENT', '2026-06-05 09:00:00', '2026-06-05 17:00:00'),
  (1, '2026-06-08'::date, 'PRESENT', '2026-06-08 09:00:00', '2026-06-08 17:00:00'),
  (1, '2026-06-09'::date, 'PRESENT', '2026-06-09 09:00:00', '2026-06-09 17:00:00'),
  (1, '2026-06-10'::date, 'PRESENT', '2026-06-10 09:00:00', '2026-06-10 17:00:00'),
  (1, '2026-06-11'::date, 'PRESENT', '2026-06-11 09:00:00', '2026-06-11 17:00:00'),
  (1, '2026-06-12'::date, 'PRESENT', '2026-06-12 09:00:00', '2026-06-12 17:00:00'),
  (1, '2026-06-15'::date, 'PRESENT', '2026-06-15 09:00:00', '2026-06-15 17:00:00'),
  (1, '2026-06-16'::date, 'PRESENT', '2026-06-16 09:00:00', '2026-06-16 17:00:00'),
  (1, '2026-06-17'::date, 'PRESENT', '2026-06-17 09:00:00', '2026-06-17 17:00:00'),
  (1, '2026-06-18'::date, 'PRESENT', '2026-06-18 09:00:00', '2026-06-18 17:00:00'),
  (1, '2026-06-19'::date, 'PRESENT', '2026-06-19 09:00:00', '2026-06-19 17:00:00'),
  (1, '2026-06-22'::date, 'PRESENT', '2026-06-22 09:00:00', '2026-06-22 17:00:00'),
  (1, '2026-06-23'::date, 'PRESENT', '2026-06-23 09:00:00', '2026-06-23 17:00:00'),
  (1, '2026-06-24'::date, 'PRESENT', '2026-06-24 09:00:00', '2026-06-24 17:00:00'),
  (1, '2026-06-25'::date, 'PRESENT', '2026-06-25 09:00:00', '2026-06-25 17:00:00'),
  (1, '2026-06-26'::date, 'PRESENT', '2026-06-26 09:00:00', '2026-06-26 17:00:00');

-- Employee 2 (Jane Smith)
INSERT INTO attendance (employee_id, date, status, check_in_time, check_out_time) VALUES
  (2, '2026-06-01'::date, 'PRESENT', '2026-06-01 09:00:00', '2026-06-01 17:00:00'),
  (2, '2026-06-02'::date, 'PRESENT', '2026-06-02 09:00:00', '2026-06-02 17:00:00'),
  (2, '2026-06-03'::date, 'PRESENT', '2026-06-03 09:00:00', '2026-06-03 17:00:00'),
  (2, '2026-06-04'::date, 'PRESENT', '2026-06-04 09:00:00', '2026-06-04 17:00:00'),
  (2, '2026-06-05'::date, 'PRESENT', '2026-06-05 09:00:00', '2026-06-05 17:00:00'),
  (2, '2026-06-08'::date, 'PRESENT', '2026-06-08 09:00:00', '2026-06-08 17:00:00'),
  (2, '2026-06-09'::date, 'PRESENT', '2026-06-09 09:00:00', '2026-06-09 17:00:00'),
  (2, '2026-06-10'::date, 'PRESENT', '2026-06-10 09:00:00', '2026-06-10 17:00:00'),
  (2, '2026-06-11'::date, 'PRESENT', '2026-06-11 09:00:00', '2026-06-11 17:00:00'),
  (2, '2026-06-12'::date, 'PRESENT', '2026-06-12 09:00:00', '2026-06-12 17:00:00'),
  (2, '2026-06-15'::date, 'PRESENT', '2026-06-15 09:00:00', '2026-06-15 17:00:00'),
  (2, '2026-06-16'::date, 'PRESENT', '2026-06-16 09:00:00', '2026-06-16 17:00:00'),
  (2, '2026-06-17'::date, 'PRESENT', '2026-06-17 09:00:00', '2026-06-17 17:00:00'),
  (2, '2026-06-18'::date, 'PRESENT', '2026-06-18 09:00:00', '2026-06-18 17:00:00'),
  (2, '2026-06-19'::date, 'PRESENT', '2026-06-19 09:00:00', '2026-06-19 17:00:00'),
  (2, '2026-06-22'::date, 'PRESENT', '2026-06-22 09:00:00', '2026-06-22 17:00:00'),
  (2, '2026-06-23'::date, 'PRESENT', '2026-06-23 09:00:00', '2026-06-23 17:00:00'),
  (2, '2026-06-24'::date, 'PRESENT', '2026-06-24 09:00:00', '2026-06-24 17:00:00'),
  (2, '2026-06-25'::date, 'PRESENT', '2026-06-25 09:00:00', '2026-06-25 17:00:00'),
  (2, '2026-06-26'::date, 'PRESENT', '2026-06-26 09:00:00', '2026-06-26 17:00:00'),
  (3, '2026-06-01'::date, 'PRESENT', '2026-06-01 09:00:00', '2026-06-01 17:00:00'),
  (3, '2026-06-02'::date, 'PRESENT', '2026-06-02 09:00:00', '2026-06-02 17:00:00'),
  (3, '2026-06-03'::date, 'PRESENT', '2026-06-03 09:00:00', '2026-06-03 17:00:00'),
  (3, '2026-06-04'::date, 'PRESENT', '2026-06-04 09:00:00', '2026-06-04 17:00:00'),
  (3, '2026-06-05'::date, 'PRESENT', '2026-06-05 09:00:00', '2026-06-05 17:00:00'),
  (3, '2026-06-08'::date, 'PRESENT', '2026-06-08 09:00:00', '2026-06-08 17:00:00'),
  (3, '2026-06-09'::date, 'PRESENT', '2026-06-09 09:00:00', '2026-06-09 17:00:00'),
  (3, '2026-06-10'::date, 'PRESENT', '2026-06-10 09:00:00', '2026-06-10 17:00:00'),
  (3, '2026-06-11'::date, 'PRESENT', '2026-06-11 09:00:00', '2026-06-11 17:00:00'),
  (3, '2026-06-12'::date, 'PRESENT', '2026-06-12 09:00:00', '2026-06-12 17:00:00'),
  (3, '2026-06-15'::date, 'PRESENT', '2026-06-15 09:00:00', '2026-06-15 17:00:00'),
  (3, '2026-06-16'::date, 'PRESENT', '2026-06-16 09:00:00', '2026-06-16 17:00:00'),
  (3, '2026-06-17'::date, 'PRESENT', '2026-06-17 09:00:00', '2026-06-17 17:00:00'),
  (3, '2026-06-18'::date, 'PRESENT', '2026-06-18 09:00:00', '2026-06-18 17:00:00'),
  (3, '2026-06-19'::date, 'PRESENT', '2026-06-19 09:00:00', '2026-06-19 17:00:00'),
  (3, '2026-06-22'::date, 'PRESENT', '2026-06-22 09:00:00', '2026-06-22 17:00:00'),
  (3, '2026-06-23'::date, 'PRESENT', '2026-06-23 09:00:00', '2026-06-23 17:00:00'),
  (3, '2026-06-24'::date, 'PRESENT', '2026-06-24 09:00:00', '2026-06-24 17:00:00'),
  (3, '2026-06-25'::date, 'PRESENT', '2026-06-25 09:00:00', '2026-06-25 17:00:00'),
  (3, '2026-06-26'::date, 'PRESENT', '2026-06-26 09:00:00', '2026-06-26 17:00:00');

COMMIT;

-- Verify data was inserted
SELECT 'Tenants' as "Table", COUNT(*) as count FROM tenants
UNION ALL
SELECT 'Users', COUNT(*) FROM users
UNION ALL
SELECT 'Departments', COUNT(*) FROM departments
UNION ALL
SELECT 'Branches', COUNT(*) FROM branches
UNION ALL
SELECT 'Employees', COUNT(*) FROM employees
UNION ALL
SELECT 'Leave Types', COUNT(*) FROM leave_types
UNION ALL
SELECT 'Leave Settlements', COUNT(*) FROM leave_settlements
UNION ALL
SELECT 'Attendance Records', COUNT(*) FROM attendance;
