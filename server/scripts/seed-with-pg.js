const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'payroll_db',
});

async function seed() {
  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('✓ Connected\n');

    console.log('Seeding test data...\n');

    // Generate password hash
    const password = 'Saharsha1@';
    const passwordHash = '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC';

    console.log('Step 1: Creating tenant...');
    const tenantResult = await client.query(
      `INSERT INTO tenants (name, address, location, pan_number) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['Test Organization', 'Kathmandu, Nepal', 'Kathmandu', 'PAN001']
    );
    const tenantId = tenantResult.rows[0].id;
    console.log('✓ Tenant created: ID', tenantId);

    console.log('\nStep 2: Creating users...');
    const usersData = [
      { name: 'Rohit Admin', email: 'rohit@gmail.com', role: 'ADMIN' },
      { name: 'John Doe', email: 'john@test.com', role: 'EMPLOYEE' },
      { name: 'Jane Smith', email: 'jane@test.com', role: 'EMPLOYEE' },
    ];

    const userIds = [];
    for (const userData of usersData) {
      const result = await client.query(
        `INSERT INTO users (tenant_id, name, email, password, role, is_verified, is_active)
         VALUES ($1, $2, $3, $4, $5, true, true) RETURNING id`,
        [tenantId, userData.name, userData.email, passwordHash, userData.role]
      );
      userIds.push(result.rows[0].id);
      console.log(`✓ User created: ${userData.email} (ID: ${result.rows[0].id})`);
    }

    console.log('\nStep 3: Creating branch...');
    const branchResult = await client.query(
      `INSERT INTO branches (tenant_id, name)
       VALUES ($1, $2) RETURNING id`,
      [tenantId, 'Head Office']
    );
    const branchId = branchResult.rows[0].id;
    console.log('✓ Branch created: ID', branchId);

    console.log('\nStep 4: Creating department...');
    const deptResult = await client.query(
      `INSERT INTO departments (branch_id, name)
       VALUES ($1, $2) RETURNING id`,
      [branchId, 'Engineering']
    );
    const deptId = deptResult.rows[0].id;
    console.log('✓ Department created: ID', deptId);

    console.log('\nStep 5: Creating employees...');
    const empData = [
      { userId: userIds[1], basicSalary: 100000, ssf: 'SSF001', cit: 5000 },
      { userId: userIds[2], basicSalary: 90000, ssf: 'SSF002', cit: 5000 },
    ];

    const empIds = [];
    for (const emp of empData) {
      const result = await client.query(
        `INSERT INTO employees (tenant_id, branch_id, department_id, user_id, position, basic_salary, ssf_number, cit_contribution_amount, contract_type, is_active, join_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10) RETURNING id`,
        [tenantId, branchId, deptId, emp.userId, 'Software Engineer', emp.basicSalary, emp.ssf, emp.cit, 'PERMANENT', '2026-01-01']
      );
      empIds.push(result.rows[0].id);
      console.log(`✓ Employee created: ID ${result.rows[0].id} (User ID: ${emp.userId})`);
    }

    console.log('\nStep 6: Creating leave type...');
    const ltResult = await client.query(
      `INSERT INTO leave_types (tenant_id, name, is_paid, allow_encashment, paid_type, is_deleted)
       VALUES ($1, $2, true, true, $3, false) RETURNING id`,
      [tenantId, 'Annual Leave', 'FULL']
    );
    const ltId = ltResult.rows[0].id;
    console.log('✓ Leave type created: ID', ltId);

    console.log('\nStep 7: Creating leave settlements...');
    const settlements = [
      { empId: empIds[0], encashDays: 5, encashAmount: 5000, ratePerDay: 1000 },
      { empId: empIds[1], encashDays: 3, encashAmount: 3000, ratePerDay: 1000 },
    ];

    for (const settlement of settlements) {
      await client.query(
        `INSERT INTO leave_settlements (tenant_id, employee_id, leave_type_id, fiscal_year, total_allocated, total_used, remaining_balance, action, encash_days, carry_forward_days, lapsed_days, encash_amount, encash_rate_per_day, status, month)
         VALUES ($1, $2, $3, $4, 15, 10, 5, $5, $6, 0, 0, $7, $8, $9, $10)`,
        [tenantId, settlement.empId, ltId, '2081', 'ENCASH', settlement.encashDays, settlement.encashAmount, settlement.ratePerDay, 'APPROVED', 'June']
      );
      console.log(`✓ Settlement created: Employee ${settlement.empId} - Encashment: ${settlement.encashAmount}`);
    }

    console.log('\nStep 8: Creating attendance records...');
    let attendanceCount = 0;
    const attendanceDates = [];
    for (let day = 1; day <= 30; day++) {
      const date = `2026-06-${String(day).padStart(2, '0')}`;
      // Skip weekends (6=Saturday, 0=Sunday)
      const dayOfWeek = new Date(`${date}T00:00:00Z`).getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        attendanceDates.push(date);
      }
    }

    for (const empId of empIds) {
      for (const date of attendanceDates) {
        await client.query(
          `INSERT INTO attendance (employee_id, date, status, check_in_time, check_out_time)
           VALUES ($1, $2, $3, $4, $5)`,
          [empId, date, 'PRESENT', `${date} 09:00:00`, `${date} 17:00:00`]
        );
        attendanceCount++;
      }
    }
    console.log(`✓ Attendance records created: ${attendanceCount} records`);

    console.log('\n' + '='.repeat(50));
    console.log('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(50));
    console.log('\nLogin Credentials:');
    console.log('  Email: rohit@gmail.com');
    console.log('  Password: Saharsha1@\n');
    console.log('Test Data Summary:');
    console.log(`  Tenant ID: ${tenantId}`);
    console.log(`  Employees: John Doe (ID: ${empIds[0]}), Jane Smith (ID: ${empIds[1]})`);
    console.log(`  Leave Encashments: 5,000 + 3,000 = 8,000 NPR total`);
    console.log(`  Attendance Records: ${attendanceCount} days\n`);

  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seed();
