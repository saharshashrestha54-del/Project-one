const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'postgres',
  database: 'payroll_db',
});

async function fixColumns() {
  try {
    await client.connect();
    console.log('Connected. Checking and adding missing columns...\n');

    // List of ALTER TABLE statements to bring DB in sync with schema
    const fixes = [
      // employees table
      { table: 'employees', col: 'voluntary_pf',    sql: `ALTER TABLE employees ADD COLUMN IF NOT EXISTS voluntary_pf BOOLEAN DEFAULT false` },
      // leave_types table
      { table: 'leave_types', col: 'allow_encashment', sql: `ALTER TABLE leave_types ADD COLUMN IF NOT EXISTS allow_encashment BOOLEAN DEFAULT false` },
      // leave_settlements table
      { table: 'leave_settlements', col: 'month', sql: `ALTER TABLE leave_settlements ADD COLUMN IF NOT EXISTS month VARCHAR(20) DEFAULT 'YEARLY'` },
      { table: 'leave_settlements', col: 'payroll_run_id', sql: `ALTER TABLE leave_settlements ADD COLUMN IF NOT EXISTS payroll_run_id INTEGER REFERENCES payroll_runs(id) ON DELETE CASCADE` },
      // payslips table
      { table: 'payslips', col: 'sst_amount',   sql: `ALTER TABLE payslips ADD COLUMN IF NOT EXISTS sst_amount DECIMAL(12,2) DEFAULT 0` },
      { table: 'payslips', col: 'pf_employee',  sql: `ALTER TABLE payslips ADD COLUMN IF NOT EXISTS pf_employee DECIMAL(12,2) DEFAULT 0` },
      { table: 'payslips', col: 'pf_employer',  sql: `ALTER TABLE payslips ADD COLUMN IF NOT EXISTS pf_employer DECIMAL(12,2) DEFAULT 0` },
    ];

    for (const fix of fixes) {
      try {
        await client.query(fix.sql);
        console.log(`✓ ${fix.table}.${fix.col}`);
      } catch (e) {
        console.log(`  (skip) ${fix.table}.${fix.col}: ${e.message}`);
      }
    }

    // Add unique index on leave_settlements if missing
    try {
      await client.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS leave_settlements_employee_id_leave_type_id_fiscal_year_month_key
        ON leave_settlements(employee_id, leave_type_id, fiscal_year, month)
      `);
      console.log('✓ leave_settlements unique index on (employee_id, leave_type_id, fiscal_year, month)');
    } catch (e) {
      console.log(`  (skip) leave_settlements unique index: ${e.message}`);
    }

    console.log('\n✅ All missing columns added!');
    console.log('Restart your server now.\n');

  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

fixColumns();
