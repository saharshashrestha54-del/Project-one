const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'postgres',
  database: 'payroll_db',
});

async function clean() {
  try {
    console.log('Connecting...');
    await client.connect();

    console.log('Cleaning database (keeping schema)...');
    
    // Disable foreign key constraints temporarily
    await client.query('SET session_replication_role = REPLICA');

    // Delete data in order of dependencies
    const tables = [
      'attendance',
      'audit_logs',
      'leave_requests',
      'leave_settlements',
      'leave_types',
      'employee_allowances',
      'allowance_types',
      'employees',
      'deductions',
      'user_branch_roles',
      'departments',
      'branches',
      'employee_groups',
      'employee_group_members',
      'shifts',
      'public_holidays',
      'payslips',
      'payroll_runs',
      'salaries',
      'salary_payments',
      'registration_otps',
      'users',
      'tenants',
    ];

    for (const table of tables) {
      try {
        await client.query(`DELETE FROM ${table}`);
        const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
        console.log(`✓ Cleared ${table}`);
      } catch (e) {
        // Table might not exist or is empty
      }
    }

    // Re-enable foreign key constraints
    await client.query('SET session_replication_role = DEFAULT');

    console.log('\n✅ Database cleaned!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.end();
  }
}

clean();
