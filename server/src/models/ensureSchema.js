const pool = require('../lib/db')

const ensureSchema = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'EMPLOYEE',
      password_history TEXT[] DEFAULT ARRAY[]::text[],
      password_expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '90 days',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `)

  await pool.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`)
  await pool.query(`
    ALTER TABLE users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('EMPLOYEE', 'ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD'));

  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS employees (
      id SERIAL PRIMARY KEY,
      user_id INT UNIQUE REFERENCES users(id),
      phone VARCHAR(20),
      department VARCHAR(100) NOT NULL,
      position VARCHAR(100) NOT NULL,
      basic_salary DECIMAL(12,2) NOT NULL,
      bank_account VARCHAR(50),
      bank_name VARCHAR(100),
      is_active BOOLEAN DEFAULT TRUE,
      termination_date DATE,
      termination_reason TEXT,
      join_date DATE NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `)

  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS first_name CASCADE;`)
  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS last_name CASCADE;`)
  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS email CASCADE;`)

  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS user_id INT UNIQUE REFERENCES users(id);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS termination_date DATE;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS termination_reason TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS personal_email VARCHAR(100);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS personal_phone VARCHAR(20);`)
  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS nid CASCADE;`)
  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS nagrikta_number CASCADE;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS pan_number VARCHAR(50);`)
  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS driver_license CASCADE;`)
  await pool.query(`ALTER TABLE employees DROP COLUMN IF EXISTS passport_number CASCADE;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS nid_image TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS nagrikta_image TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS pan_image TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS driver_license_image TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS passport_image TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(100);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(20);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS emergency_contact_relation VARCHAR(50);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS profile_picture TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS contract_type VARCHAR(50);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS contract_document TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS qualification_certificate TEXT;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS qualification_document TEXT;`)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS shifts (
      id SERIAL PRIMARY KEY,
      tenant_id INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name VARCHAR(50) NOT NULL,
      start_time VARCHAR(10) NOT NULL,
      end_time VARCHAR(10) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS shift_id INT REFERENCES shifts(id) ON DELETE SET NULL;`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS custom_clock_in VARCHAR(10);`)
  await pool.query(`ALTER TABLE employees ADD COLUMN IF NOT EXISTS custom_clock_out VARCHAR(10);`)
  await pool.query(`ALTER TABLE employee_groups ADD COLUMN IF NOT EXISTS shift_id INT REFERENCES shifts(id) ON DELETE SET NULL;`)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id SERIAL PRIMARY KEY,
      employee_id INT NOT NULL REFERENCES employees(id),
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      reason TEXT NOT NULL,
      status VARCHAR(20) DEFAULT 'PENDING',
      handover_to_employee_id INT REFERENCES employees(id),
      handover_notes TEXT,
      applied_at TIMESTAMP DEFAULT NOW(),
      reviewed_by INT REFERENCES users(id),
      reviewed_at TIMESTAMP
    );
  `)
  await pool.query(`ALTER TABLE leave_requests DROP CONSTRAINT IF EXISTS leave_requests_status_check;`)
  await pool.query(`
    ALTER TABLE leave_requests
    ADD CONSTRAINT leave_requests_status_check
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'DEPT_APPROVED', 'CANCELLATION_PENDING', 'CANCELLATION_DEPT_APPROVED', 'CANCELLED'));
  `)

await pool.query(`ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS duration_type VARCHAR(20) DEFAULT 'FULL_DAY';`)
  await pool.query(`ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS half_day_period VARCHAR(20);`)
  await pool.query(`ALTER TABLE leave_requests ALTER COLUMN days_requested TYPE DECIMAL(5,1) USING days_requested::DECIMAL(5,1);`)
  await pool.query(`ALTER TABLE leave_balances ALTER COLUMN total_allocated TYPE DECIMAL(5,1) USING total_allocated::DECIMAL(5,1);`)
  await pool.query(`ALTER TABLE leave_balances ALTER COLUMN used TYPE DECIMAL(5,1) USING used::DECIMAL(5,1);`)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS salary_payments (
      id SERIAL PRIMARY KEY,
      employee_id INT NOT NULL REFERENCES employees(id),
      month INT NOT NULL,
      year INT NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      status VARCHAR(20) DEFAULT 'PENDING',
      notes TEXT,
      paid_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (employee_id, month, year)
    );
  `)
  await pool.query(`ALTER TABLE salary_payments DROP CONSTRAINT IF EXISTS salary_payments_status_check;`)
  await pool.query(`
    ALTER TABLE salary_payments
    ADD CONSTRAINT salary_payments_status_check
    CHECK (status IN ('PENDING', 'PAID'));
  `)

  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_history TEXT[] DEFAULT ARRAY[]::text[];`)
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '90 days';`)
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`)

  await pool.query(`ALTER TABLE salary_payments ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(12,2) DEFAULT 0;`)
  await pool.query(`ALTER TABLE salary_payments ADD COLUMN IF NOT EXISTS deductions_amount DECIMAL(12,2) DEFAULT 0;`)
  await pool.query(`ALTER TABLE salary_payments ADD COLUMN IF NOT EXISTS net_amount DECIMAL(12,2) DEFAULT 0;`)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id SERIAL PRIMARY KEY,
      employee_id INT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      clock_in TIMESTAMP NOT NULL DEFAULT NOW(),
      clock_out TIMESTAMP,
      date DATE NOT NULL DEFAULT CURRENT_DATE,
      hours_worked DECIMAL(5,2),
      UNIQUE (employee_id, date)
    );
  `)
}

module.exports = ensureSchema
