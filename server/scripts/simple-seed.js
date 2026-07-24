const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'postgres',
  database: 'payroll_db',
});

async function seed() {
  try {
    console.log('Connecting...');
    await client.connect();
    console.log('✓ Connected\n');

    const password = '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC'; // Saharsha1@

    console.log('Step 1: Creating tenant...');
    const tenantRes = await client.query(
      'INSERT INTO tenants (name) VALUES ($1) RETURNING id',
      ['Test Organization']
    );
    const tenantId = tenantRes.rows[0].id;
    console.log(`✓ Tenant: ${tenantId}\n`);

    console.log('Step 2: Creating users...');
    const adminRes = await client.query(
      'INSERT INTO users (tenant_id, name, email, password, role, is_verified) VALUES ($1, $2, $3, $4, $5, true) RETURNING id',
      [tenantId, 'Rohit Admin', 'rohit@gmail.com', password, 'ADMIN']
    );
    console.log(`✓ Admin: rohit@gmail.com (ID: ${adminRes.rows[0].id})`);

    const john = await client.query(
      'INSERT INTO users (tenant_id, name, email, password, role, is_verified) VALUES ($1, $2, $3, $4, $5, true) RETURNING id',
      [tenantId, 'John Doe', 'john@test.com', password, 'EMPLOYEE']
    );
    console.log(`✓ Employee 1: john@test.com (ID: ${john.rows[0].id})`);

    const jane = await client.query(
      'INSERT INTO users (tenant_id, name, email, password, role, is_verified) VALUES ($1, $2, $3, $4, $5, true) RETURNING id',
      [tenantId, 'Jane Smith', 'jane@test.com', password, 'EMPLOYEE']
    );
    console.log(`✓ Employee 2: jane@test.com (ID: ${jane.rows[0].id})\n`);

    console.log('Step 3: Creating branch...');
    const branchRes = await client.query(
      'INSERT INTO branches (tenant_id, name) VALUES ($1, $2) RETURNING id',
      [tenantId, 'Head Office']
    );
    const branchId = branchRes.rows[0].id;
    console.log(`✓ Branch: ${branchId}\n`);

    console.log('Step 4: Creating department...');
    const deptRes = await client.query(
      'INSERT INTO departments (branch_id, name) VALUES ($1, $2) RETURNING id',
      [branchId, 'Engineering']
    );
    const deptId = deptRes.rows[0].id;
    console.log(`✓ Department: ${deptId}\n`);

    console.log('Step 5: Creating employees...');
    const emp1 = await client.query(
      'INSERT INTO employees (tenant_id, branch_id, department_id, user_id, position, basic_salary, ssf_number, cit_contribution_amount, contract_type, join_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id',
      [tenantId, branchId, deptId, john.rows[0].id, 'Senior Engineer', 100000, 'SSF001', 5000, 'PERMANENT', '2026-01-01']
    );
    console.log(`✓ Employee 1: ${emp1.rows[0].id}`);

    const emp2 = await client.query(
      'INSERT INTO employees (tenant_id, branch_id, department_id, user_id, position, basic_salary, ssf_number, cit_contribution_amount, contract_type, join_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id',
      [tenantId, branchId, deptId, jane.rows[0].id, 'Junior Engineer', 90000, 'SSF002', 5000, 'PERMANENT', '2026-01-01']
    );
    console.log(`✓ Employee 2: ${emp2.rows[0].id}\n`);

    console.log('='.repeat(50));
    console.log('✅ SEEDING COMPLETE!');
    console.log('='.repeat(50));
    console.log('\nLogin Credentials:');
    console.log('  Email: rohit@gmail.com');
    console.log('  Password: Saharsha1@\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seed();
