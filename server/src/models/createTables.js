const pool = require('../lib/db')
const logger = require('../utils/logger')

const createTables = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'EMPLOYEE' CHECK (role IN ('EMPLOYEE', 'ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD')),
        password_history TEXT[] DEFAULT ARRAY[]::text[],
        password_expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '90 days',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS employees (
        id SERIAL PRIMARY KEY,
        user_id INT UNIQUE REFERENCES users(id),
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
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

      CREATE TABLE IF NOT EXISTS leave_requests (
        id SERIAL PRIMARY KEY,
        employee_id INT NOT NULL REFERENCES employees(id),
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
        handover_to_employee_id INT REFERENCES employees(id),
        handover_notes TEXT,
        applied_at TIMESTAMP DEFAULT NOW(),
        reviewed_by INT REFERENCES users(id),
        reviewed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS salary_payments (
        id SERIAL PRIMARY KEY,
        employee_id INT NOT NULL REFERENCES employees(id),
        month INT NOT NULL,
        year INT NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID')),
        notes TEXT,
        paid_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (employee_id, month, year)
      );

      CREATE TABLE IF NOT EXISTS payroll_runs (
        id SERIAL PRIMARY KEY,
        period VARCHAR(50) NOT NULL,
        month INT NOT NULL,
        year INT NOT NULL,
        status VARCHAR(30) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PROCESSED', 'CANCELLED')),
        total_gross DECIMAL(14,2) DEFAULT 0,
        total_net DECIMAL(14,2) DEFAULT 0,
        total_tax DECIMAL(14,2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS payslips (
        id SERIAL PRIMARY KEY,
        payroll_run_id INT REFERENCES payroll_runs(id),
        employee_id INT REFERENCES employees(id),
        basic_salary DECIMAL(12,2) NOT NULL,
        gross_salary DECIMAL(12,2) NOT NULL,
        total_deductions DECIMAL(12,2) NOT NULL,
        tax_amount DECIMAL(12,2) NOT NULL,
        net_salary DECIMAL(12,2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS deductions (
        id SERIAL PRIMARY KEY,
        employee_id INT REFERENCES employees(id),
        name VARCHAR(100) NOT NULL,
        type VARCHAR(50) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        is_percentage BOOLEAN DEFAULT FALSE,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        action VARCHAR(100) NOT NULL,
        entity VARCHAR(50) NOT NULL,
        entity_id INT,
        performed_by INT REFERENCES users(id),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `)

    logger.info('All tables created successfully')
    process.exit(0)
  } catch (error) {
    logger.error('Error creating tables: ' + error.message)
    process.exit(1)
  }
}

createTables()
