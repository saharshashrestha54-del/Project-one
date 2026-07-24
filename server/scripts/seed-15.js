require('dotenv').config();
const prisma = require('../src/lib/prisma');
const payrollRunService = require('../src/services/impl/payrollRun.serviceImpl');

async function main() {
  console.log('🌱 Starting comprehensive database seed (15 Employees + 3 Months Payroll)...');

  // 1. Truncate tables
  console.log('🗑️ Truncating existing tables...');
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE "payslips", "payroll_runs", "attendance", "leave_settlements", "leave_requests", "employee_allowances", "employees", "users", "departments", "branches", "tenants" CASCADE;`
  );

  // 2. Create Tenant
  const tenant = await prisma.tenants.create({
    data: {
      name: 'Test Organization',
      address: 'Kathmandu, Nepal',
      location: 'Kathmandu',
      pan_number: '987654321'
    }
  });
  console.log('✓ Tenant created:', tenant.id);

  // 3. Create Super Admin and Tenant Admin
  const passwordHash = '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC'; // Saharsha1@

  const superAdmin = await prisma.users.create({
    data: {
      name: 'Saharsha SuperAdmin',
      email: 'saharsha.xtha.3@gmail.com',
      password: passwordHash,
      role: 'SUPER_ADMIN',
      is_verified: true,
      is_active: true
    }
  });
  console.log('✓ Super Admin created: saharsha.xtha.3@gmail.com');

  const tenantAdmin = await prisma.users.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'Rohit Admin',
      email: 'rohit@gmail.com',
      password: passwordHash,
      role: 'ADMIN',
      is_verified: true,
      is_active: true
    }
  });
  console.log('✓ Tenant Admin created: rohit@gmail.com');

  // 4. Create Branch first, then Department
  const branch = await prisma.branches.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'Head Office'
    }
  });

  const dept = await prisma.departments.create({
    data: {
      branch: { connect: { id: branch.id } },
      name: 'Engineering'
    }
  });

  // 5. Create 15 Employees
  const employeesToSeed = [
    { name: 'John Doe', email: 'john@test.com', phone: '9802234567', basic: 100000, ssf: 'SSF001', cit: 5000, voluntary_pf: false },
    { name: 'Jane Smith', email: 'jane@test.com', phone: '9803234567', basic: 90000, ssf: 'SSF002', cit: 4000, voluntary_pf: true },
    { name: 'Aarav Sharma', email: 'aarav@test.com', phone: '9804234567', basic: 85000, ssf: 'SSF003', cit: 3000, voluntary_pf: true },
    { name: 'Bipul Joshi', email: 'bipul@test.com', phone: '9805234567', basic: 120000, ssf: '', cit: 10000, voluntary_pf: false },
    { name: 'Chitra Devkota', email: 'chitra@test.com', phone: '9806234567', basic: 75000, ssf: 'SSF004', cit: 0, voluntary_pf: false },
    { name: 'Deepak Adhikari', email: 'deepak@test.com', phone: '9807234567', basic: 65000, ssf: 'SSF005', cit: 2000, voluntary_pf: true },
    { name: 'Elina Shrestha', email: 'elina@test.com', phone: '9808234567', basic: 95000, ssf: '', cit: 5000, voluntary_pf: false },
    { name: 'Gopal Thapa', email: 'gopal@test.com', phone: '9809234567', basic: 80000, ssf: '', cit: 3000, voluntary_pf: false },
    { name: 'Hari Karki', email: 'hari@test.com', phone: '9810234567', basic: 110000, ssf: '', cit: 8000, voluntary_pf: false },
    { name: 'Isha Rijal', email: 'isha@test.com', phone: '9811234567', basic: 70000, ssf: '', cit: 0, voluntary_pf: false },
    { name: 'Jyoti Basnet', email: 'jyoti@test.com', phone: '9812234567', basic: 105000, ssf: '', cit: 6000, voluntary_pf: false },
    { name: 'Kiran KC', email: 'kiran@test.com', phone: '9813234567', basic: 88000, ssf: 'SSF009', cit: 4500, voluntary_pf: true },
    { name: 'Laxmi Poudel', email: 'laxmi@test.com', phone: '9814234567', basic: 62000, ssf: '', cit: 1500, voluntary_pf: false },
    { name: 'Manish Shakya', email: 'manish@test.com', phone: '9815234567', basic: 130000, ssf: 'SSF011', cit: 12000, voluntary_pf: false },
    { name: 'Nisha Tamang', email: 'nisha@test.com', phone: '9816234567', basic: 78000, ssf: '', cit: 2500, voluntary_pf: false }
  ];

  const dbEmployees = [];

  for (const empData of employeesToSeed) {
    const user = await prisma.users.create({
      data: {
        tenant: { connect: { id: tenant.id } },
        name: empData.name,
        email: empData.email,
        password: passwordHash,
        role: 'EMPLOYEE',
        is_verified: true,
        is_active: true
      }
    });

    const emp = await prisma.employees.create({
      data: {
        tenant: { connect: { id: tenant.id } },
        users: { connect: { id: user.id } },
        department: { connect: { id: dept.id } },
        branch: { connect: { id: branch.id } },
        phone: empData.phone,
        position: 'Software Engineer',
        basic_salary: empData.basic,
        ssf_number: empData.ssf,
        cit_contribution_amount: empData.cit,
        voluntary_pf: empData.voluntary_pf || false,
        contract_type: 'PERMANENT',
        join_date: new Date('2025-01-01'),
        is_active: true
      }
    });

    dbEmployees.push(emp);
  }
  console.log(`✓ Seeded ${dbEmployees.length} employees`);

  // 6. Seed Attendance logs for 3 months (June = 6, July = 7, August = 8)
  console.log('⏰ Generating attendance logs for 3 months...');
  const years = [2026];
  const months = [6, 7, 8];

  for (const year of years) {
    for (const month of months) {
      const daysInMonth = new Date(year, month, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month - 1, day);
        const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
        if (dayOfWeek === 6) continue; // skip Saturdays

        for (const emp of dbEmployees) {
          // 95% chance to be present
          const isPresent = Math.random() < 0.95;
          if (isPresent) {
            await prisma.attendance.create({
              data: {
                employee_id: emp.id,
                date: date,
                clock_in: new Date(year, month - 1, day, 9, 0, 0),
                clock_out: new Date(year, month - 1, day, 17, 0, 0)
              }
            });
          }
        }
      }
    }
  }
  console.log('✓ Attendance logs seeded');

  // 7. Seed payroll runs using the business service
  console.log('💸 Generating 3 months of payroll runs (June, July, August 2026)...');
  const runs = [
    { month: 6, year: 2026 },
    { month: 7, year: 2026 },
    { month: 8, year: 2026 }
  ];

  for (const r of runs) {
    const run = await payrollRunService.generatePayrollRun(tenant.id, r.month, r.year, tenantAdmin.id);
    console.log(`  ✓ Generated draft payroll run for ${r.month}/${r.year} (Run ID: ${run.id})`);

    // Finalize the run
    await payrollRunService.finalizePayrollRun(run.id, tenant.id, tenantAdmin.id);
    console.log(`  ✓ Finalized payroll run for ${r.month}/${r.year}`);

    // Mark as paid
    await payrollRunService.markPayrollPaid(run.id, tenant.id);
    console.log(`  ✓ Marked payroll run for ${r.month}/${r.year} as Paid`);
  }

  console.log('\n🚀 COMPREHENSIVE SEEDING COMPLETED SUCCESSFULLY!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (e) => {
    console.error('❌ Seeding error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
