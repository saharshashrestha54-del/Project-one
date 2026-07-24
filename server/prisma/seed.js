require('dotenv').config();
const prisma = require('../src/lib/prisma');

async function main() {
  console.log('Starting seed...');

  // Create tenant
  const tenant = await prisma.tenants.create({
    data: {
      name: 'Test Organization',
      address: 'Kathmandu, Nepal',
      location: 'Kathmandu',
      pan_number: 'PAN001'
    }
  });
  console.log('✓ Tenant created:', tenant.id);

  // Create users (password: Saharsha1@)
  const passwordHash = '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC';

  const admin = await prisma.users.create({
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
  console.log('✓ Admin user created:', admin.id, '(rohit@gmail.com)');

  const employee1 = await prisma.users.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'John Doe',
      email: 'john@test.com',
      password: passwordHash,
      role: 'EMPLOYEE',
      is_verified: true,
      is_active: true
    }
  });
  console.log('✓ Employee 1 created:', employee1.id, '(john@test.com)');

  const employee2 = await prisma.users.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'Jane Smith',
      email: 'jane@test.com',
      password: passwordHash,
      role: 'EMPLOYEE',
      is_verified: true,
      is_active: true
    }
  });
  console.log('✓ Employee 2 created:', employee2.id, '(jane@test.com)');

  // Create department
  const department = await prisma.departments.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'Engineering',
      description: 'Engineering Department'
    }
  });
  console.log('✓ Department created:', department.id);

  // Create branch
  const branch = await prisma.branches.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'Head Office',
      city: 'Kathmandu'
    }
  });
  console.log('✓ Branch created:', branch.id);

  // Create employees
  const emp1 = await prisma.employees.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      user: { connect: { id: employee1.id } },
      department: { connect: { id: department.id } },
      branch: { connect: { id: branch.id } },
      basic_salary: 100000,
      ssf_number: 'SSF001',
      cit_contribution_amount: 5000,
      contract_type: 'PERMANENT',
      is_active: true
    }
  });
  console.log('✓ Employee 1 record created:', emp1.id);

  const emp2 = await prisma.employees.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      user: { connect: { id: employee2.id } },
      department: { connect: { id: department.id } },
      branch: { connect: { id: branch.id } },
      basic_salary: 90000,
      ssf_number: 'SSF002',
      cit_contribution_amount: 5000,
      contract_type: 'PERMANENT',
      is_active: true
    }
  });
  console.log('✓ Employee 2 record created:', emp2.id);

  // Create leave type
  const leaveType = await prisma.leave_types.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      name: 'Annual Leave',
      total_days: 15,
      is_paid: true,
      allow_encashment: true,
      paid_type: 'FULL',
      is_active: true
    }
  });
  console.log('✓ Leave type created:', leaveType.id);

  // Create leave settlement with encashment
  const settlement1 = await prisma.leave_settlements.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      employee: { connect: { id: emp1.id } },
      leave_type: { connect: { id: leaveType.id } },
      fiscal_year: '2081',
      total_allocated: 15,
      total_used: 10,
      remaining_balance: 5,
      action: 'ENCASH',
      encash_days: 5,
      carry_forward_days: 0,
      lapsed_days: 0,
      encash_amount: 5000,
      encash_rate_per_day: 1000,
      status: 'APPROVED',
      month: 'June'
    }
  });
  console.log('✓ Leave settlement 1 created:', settlement1.id, 'with encashment:', settlement1.encash_amount);

  const settlement2 = await prisma.leave_settlements.create({
    data: {
      tenant: { connect: { id: tenant.id } },
      employee: { connect: { id: emp2.id } },
      leave_type: { connect: { id: leaveType.id } },
      fiscal_year: '2081',
      total_allocated: 15,
      total_used: 8,
      remaining_balance: 7,
      action: 'ENCASH',
      encash_days: 3,
      carry_forward_days: 4,
      lapsed_days: 0,
      encash_amount: 3000,
      encash_rate_per_day: 1000,
      status: 'APPROVED',
      month: 'June'
    }
  });
  console.log('✓ Leave settlement 2 created:', settlement2.id, 'with encashment:', settlement2.encash_amount);

  // Create attendance records for June
  const attendanceDates = [];
  for (let day = 1; day <= 20; day++) {
    attendanceDates.push(new Date(2026, 5, day)); // June (month 5 = June)
  }

  for (const date of attendanceDates) {
    await prisma.attendance.create({
      data: {
        employee: { connect: { id: emp1.id } },
        date: date,
        status: 'PRESENT',
        check_in_time: new Date(date.setHours(9, 0)),
        check_out_time: new Date(date.setHours(17, 0))
      }
    });
  }
  console.log('✓ Attendance records created for emp1');

  for (const date of attendanceDates) {
    await prisma.attendance.create({
      data: {
        employee: { connect: { id: emp2.id } },
        date: date,
        status: 'PRESENT',
        check_in_time: new Date(date.setHours(9, 0)),
        check_out_time: new Date(date.setHours(17, 0))
      }
    });
  }
  console.log('✓ Attendance records created for emp2');

  console.log('\n✓ Seed completed successfully!');
  console.log('\nTest Data Summary:');
  console.log('- Tenant ID:', tenant.id);
  console.log('- Admin: rohit@gmail.com | Password: Saharsha1@');
  console.log('- Employee 1:', emp1.id, '(John Doe) - SSF: SSF001 - Encashment: 5000');
  console.log('- Employee 2:', emp2.id, '(Jane Smith) - SSF: SSF002 - Encashment: 3000');
  console.log('- Leave Settlement 1:', settlement1.id, '- APPROVED - Month: June');
  console.log('- Leave Settlement 2:', settlement2.id, '- APPROVED - Month: June');
  console.log('\nNow you can generate payroll for June 2026 to test leave encashment');
  console.log('\nAll users password: Saharsha1@');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Seed error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
