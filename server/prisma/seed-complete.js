require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../src/lib/prisma');


async function seed() {
  const currentYear = new Date().getFullYear();
  const employeePasswordHash = await bcrypt.hash('Mercury@1234', 10);
  const adminPasswordHash = await bcrypt.hash('Saharsha1@', 10);

  try {
    console.log('Cleaning up existing database data...');
    // Delete in reverse order of foreign key dependencies
    await prisma.audit_logs.deleteMany({});
    await prisma.attendance.deleteMany({});
    await prisma.salary_payments.deleteMany({});
    await prisma.payslips.deleteMany({});
    await prisma.payroll_runs.deleteMany({});
    await prisma.leave_requests.deleteMany({});
    await prisma.leave_balances.deleteMany({});
    await prisma.leave_settlements.deleteMany({});
    await prisma.employee_group_members.deleteMany({});
    await prisma.employee_groups.deleteMany({});
    await prisma.user_branch_roles.deleteMany({});
    await prisma.employees.deleteMany({});
    await prisma.departments.deleteMany({});
    await prisma.branches.deleteMany({});
    await prisma.users.deleteMany({});
    await prisma.tenants.deleteMany({});
    console.log('✓ Database cleanup completed\n');

    console.log('Creating Tenant "Mercury Corp"...');
    const tenant = await prisma.tenants.create({
      data: {
        name: 'Mercury Corp',
        pan_number: '500123456',
        address: 'Kamaladi',
        location: 'Kathmandu',
        ward_registration_number: 'WARD-01',
        ssf_number: 'SSF-EMP-998877',
        pf_number: 'PF-EMP-112233'
      }
    });
    console.log(`✓ Tenant created: ${tenant.name}\n`);

    console.log('Creating Branches...');
    const branchKathmandu = await prisma.branches.create({
      data: {
        tenant_id: tenant.id,
        name: 'Kathmandu HQ',
        ward_registration_number: 'WARD-01'
      }
    });
    const branchPokhara = await prisma.branches.create({
      data: {
        tenant_id: tenant.id,
        name: 'Pokhara Office',
        ward_registration_number: 'WARD-09'
      }
    });
    console.log(`✓ 2 branches created\n`);

    console.log('Creating Departments...');
    const deptEngineering = await prisma.departments.create({
      data: { branch_id: branchKathmandu.id, name: 'Engineering' }
    });
    const deptFinance = await prisma.departments.create({
      data: { branch_id: branchKathmandu.id, name: 'Finance' }
    });
    const deptOperations = await prisma.departments.create({
      data: { branch_id: branchPokhara.id, name: 'Operations' }
    });
    const deptSales = await prisma.departments.create({
      data: { branch_id: branchPokhara.id, name: 'Sales' }
    });
    console.log(`✓ 4 departments created\n`);

    console.log('Creating leave types with encashment enabled...');
    const leaveAnnual = await prisma.leave_types.create({
      data: { 
        tenant_id: tenant.id, 
        name: 'Annual Leave', 
        description: 'Paid annual vacation', 
        is_paid: true,
        allow_encashment: true
      }
    });
    const leaveSick = await prisma.leave_types.create({
      data: { 
        tenant_id: tenant.id, 
        name: 'Sick Leave', 
        description: 'Paid sick leave', 
        is_paid: true,
        allow_encashment: false
      }
    });
    const leaveCasual = await prisma.leave_types.create({
      data: { 
        tenant_id: tenant.id, 
        name: 'Casual Leave', 
        description: 'Paid casual short leave', 
        is_paid: true,
        allow_encashment: true
      }
    });
    const leaveMaternity = await prisma.leave_types.create({
      data: { 
        tenant_id: tenant.id, 
        name: 'Maternity Leave', 
        description: 'Paid maternity leave', 
        is_paid: true,
        allow_encashment: false
      }
    });
    console.log(`✓ 4 leave types created\n`);

    console.log('Creating default shift...');
    const shiftDefault = await prisma.shifts.create({
      data: {
        tenant_id: tenant.id,
        name: 'Standard Shift',
        start_time: '09:00',
        end_time: '18:00'
      }
    });
    console.log(`✓ Default shift created\n`);

    console.log('Creating admin users...');
    const adminUser = await prisma.users.create({
      data: {
        tenant_id: tenant.id,
        name: 'Rohit Gurung',
        email: 'rohit@gmail.com',
        password: adminPasswordHash,
        role: 'ADMIN',
        is_verified: true
      }
    });
    console.log(`✓ Admin created: ${adminUser.email}`);

    const superAdminUser = await prisma.users.create({
      data: {
        name: 'Saharsha Shrestha',
        email: 'saharsha.xtha.3@gmail.com',
        password: adminPasswordHash,
        role: 'SUPER_ADMIN',
        is_verified: true
      }
    });
    console.log(`✓ Super admin created: ${superAdminUser.email}\n`);

    // Define employees with SSF and CIT for contribution scheme testing
    const employeesToSeed = [
      {
        email: 'arjun.sharma@mercury.com',
        name: 'Arjun Sharma',
        role: 'DEPARTMENT_HEAD',
        position: 'Engineering Head',
        basic_salary: 150000,
        phone: '9851011223',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id,
        ssf_number: '100001234567',
        voluntary_pf: false, // SSF Only
        cit_number: '900001234567',
        cit_amount: 5000
      },
      {
        email: 'sandeep.joshi@mercury.com',
        name: 'Sandeep Joshi',
        role: 'EMPLOYEE',
        position: 'Fullstack Developer',
        basic_salary: 85000,
        phone: '9851022334',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id,
        ssf_number: '100002234567',
        voluntary_pf: true, // Both
        cit_number: '900002234567',
        cit_amount: 3000
      },
      {
        email: 'melina.shakya@mercury.com',
        name: 'Melina Shakya',
        role: 'EMPLOYEE',
        position: 'UI/UX Designer',
        basic_salary: 75000,
        phone: '9851033445',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id,
        ssf_number: '100003234567',
        voluntary_pf: true, // Both
        cit_number: '900003234567',
        cit_amount: 2000
      },
      {
        email: 'kiran.adhikari@mercury.com',
        name: 'Kiran Adhikari',
        role: 'EMPLOYEE',
        position: 'QA Engineer',
        basic_salary: 60000,
        phone: '9851044556',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900004234567',
        cit_amount: 2000
      },
      {
        email: 'ramesh.shrestha@mercury.com',
        name: 'Ramesh Shrestha',
        role: 'DEPARTMENT_HEAD',
        position: 'Finance Head',
        basic_salary: 140000,
        phone: '9851055668',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id,
        ssf_number: '100005234567',
        voluntary_pf: false, // SSF Only
        cit_number: '900005234567',
        cit_amount: 5000
      },
      {
        email: 'priya.thapa@mercury.com',
        name: 'Priya Thapa',
        role: 'HR',
        position: 'Finance & HR Manager',
        basic_salary: 95000,
        phone: '9851055667',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id,
        ssf_number: '100006234567',
        voluntary_pf: true, // Both
        cit_number: '900006234567',
        cit_amount: 4000
      },
      {
        email: 'subash.shrestha@mercury.com',
        name: 'Subash Shrestha',
        role: 'EMPLOYEE',
        position: 'Senior Accountant',
        basic_salary: 80000,
        phone: '9851066778',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900007234567',
        cit_amount: 2000
      },
      {
        email: 'rupa.khatri@mercury.com',
        name: 'Rupa Khatri',
        role: 'EMPLOYEE',
        position: 'Junior Accountant',
        basic_salary: 50000,
        phone: '9851077889',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900008234567',
        cit_amount: 1000
      },
      {
        email: 'binod.gurung@mercury.com',
        name: 'Binod Gurung',
        role: 'DEPARTMENT_HEAD',
        position: 'Operations Head',
        basic_salary: 130000,
        phone: '9801011223',
        branchId: branchPokhara.id,
        departmentId: deptOperations.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900009234567',
        cit_amount: 5000
      },
      {
        email: 'tara.bajra@mercury.com',
        name: 'Tara Bajracharya',
        role: 'EMPLOYEE',
        position: 'Logistics Executive',
        basic_salary: 70000,
        phone: '9801022334',
        branchId: branchPokhara.id,
        departmentId: deptOperations.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900010234567',
        cit_amount: 2000
      },
      {
        email: 'rajesh.baniya@mercury.com',
        name: 'Rajesh Baniya',
        role: 'EMPLOYEE',
        position: 'Operations Coordinator',
        basic_salary: 55000,
        phone: '9801033445',
        branchId: branchPokhara.id,
        departmentId: deptOperations.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900011234567',
        cit_amount: 1500
      },
      {
        email: 'hari.pandey@mercury.com',
        name: 'Hari Pandey',
        role: 'DEPARTMENT_HEAD',
        position: 'Sales Head',
        basic_salary: 125000,
        phone: '9801044557',
        branchId: branchPokhara.id,
        departmentId: deptSales.id,
        ssf_number: '100011234567',
        voluntary_pf: true, // Both
        cit_number: '900012234567',
        cit_amount: 4000
      },
      {
        email: 'sita.rai@mercury.com',
        name: 'Sita Rai',
        role: 'HR',
        position: 'Sales & HR Lead',
        basic_salary: 90000,
        phone: '9801044556',
        branchId: branchPokhara.id,
        departmentId: deptSales.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900013234567',
        cit_amount: 3000
      },
      {
        email: 'sunil.malla@mercury.com',
        name: 'Sunil Malla',
        role: 'EMPLOYEE',
        position: 'Account Executive',
        basic_salary: 65000,
        phone: '9801055667',
        branchId: branchPokhara.id,
        departmentId: deptSales.id,
        ssf_number: '100012234567',
        voluntary_pf: false, // SSF Only
        cit_number: '900014234567',
        cit_amount: 2500
      },
      {
        email: 'deepa.devkota@mercury.com',
        name: 'Deepa Devkota',
        role: 'EMPLOYEE',
        position: 'Sales Associate',
        basic_salary: 45000,
        phone: '9801066778',
        branchId: branchPokhara.id,
        departmentId: deptSales.id,
        ssf_number: null, // PF Only
        voluntary_pf: false,
        cit_number: '900015234567',
        cit_amount: 1000
      }
    ];

    console.log(`\nSeeding ${employeesToSeed.length} employees...\n`);
    const createdEmployees = [];

    for (const empData of employeesToSeed) {
      // Create user
      const user = await prisma.users.create({
        data: {
          tenant_id: tenant.id,
          name: empData.name,
          email: empData.email,
          password: employeePasswordHash,
          role: empData.role,
          is_verified: true
        }
      });

      // Create employee
      const joinDate = new Date();
      joinDate.setDate(joinDate.getDate() - 90);

      const employee = await prisma.employees.create({
        data: {
          tenant_id: tenant.id,
          branch_id: empData.branchId,
          department_id: empData.departmentId,
          user_id: user.id,
          phone: empData.phone,
          position: empData.position,
          basic_salary: empData.basic_salary,
          bank_account: '9876543210123456',
          bank_name: 'Nabil Bank Ltd',
          join_date: joinDate,
          shift_id: shiftDefault.id,
          ssf_number: empData.ssf_number,
          pf_number: (!empData.ssf_number || empData.voluntary_pf) ? ('PF-000' + user.id + '999') : null,
          cit_number: empData.cit_number,
          cit_contribution_amount: empData.cit_amount,
          voluntary_pf: empData.voluntary_pf || false,
          contract_type: 'PERMANENT',
          is_active: true
        }
      });

      createdEmployees.push({
        ...employee,
        userName: empData.name,
        email: empData.email
      });

      // Create user branch role
      await prisma.user_branch_roles.create({
        data: {
          user_id: user.id,
          branch_id: empData.branchId,
          department_id: empData.role === 'DEPARTMENT_HEAD' ? empData.departmentId : null,
          role: empData.role
        }
      });

      // Allocate leave balances
      const leaveBalancesList = [
        { leaveTypeId: leaveAnnual.id, total: 18 },
        { leaveTypeId: leaveSick.id, total: 12 },
        { leaveTypeId: leaveCasual.id, total: 6 },
        { leaveTypeId: leaveMaternity.id, total: 60 }
      ];

      for (const lb of leaveBalancesList) {
        await prisma.leave_balances.create({
          data: {
            employee_id: employee.id,
            leave_type_id: lb.leaveTypeId,
            year: currentYear,
            total_allocated: lb.total,
            used: 0
          }
        });
      }

      // Seed 3 months of salary payments (March, April, May 2026)
      const months = [3, 4, 5];
      for (const m of months) {
        const basic = empData.basic_salary;
        const tax = Math.round(basic * 0.10);
        const ded = Math.round(basic * 0.05);
        const net = basic - tax - ded;

        await prisma.salary_payments.create({
          data: {
            employee_id: employee.id,
            month: m,
            year: 2026,
            amount: basic,
            tax_amount: tax,
            deductions_amount: ded,
            net_amount: net,
            status: 'PAID',
            notes: `Monthly payroll processed for ${m}/2026`,
            paid_at: new Date(2026, m - 1, 28, 17, 0, 0)
          }
        });
      }

      // Seed 60 days of attendance logs (March - May)
      for (let offset = 60; offset >= 0; offset--) {
        const logDate = new Date();
        logDate.setDate(logDate.getDate() - offset);
        logDate.setHours(0, 0, 0, 0);

        if (logDate > new Date()) continue;

        const dayOfWeek = logDate.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) continue; // Skip Sunday & Saturday

        const isPresent = Math.random() < 0.92;
        if (isPresent) {
          const clockInTime = new Date(logDate);
          clockInTime.setHours(8, 40 + Math.floor(Math.random() * 35), 0, 0);

          const clockOutTime = new Date(logDate);
          clockOutTime.setHours(17, 45 + Math.floor(Math.random() * 30), 0, 0);

          const hoursWorked = (clockOutTime - clockInTime) / (1000 * 60 * 60);

          await prisma.attendance.create({
            data: {
              employee_id: employee.id,
              date: logDate,
              clock_in: clockInTime,
              clock_out: clockOutTime,
              hours_worked: hoursWorked
            }
          });
        }
      }

      console.log(`✓ Seeded: ${empData.name} (${empData.role}) - SSF: ${empData.ssf_number || 'None (PF)'}`);
    }

    // Seed demo leave requests
    console.log('\n\nCreating demo leave requests...\n');

    const arjun = createdEmployees.find(e => e.email === 'arjun.sharma@mercury.com');
    const sandeep = createdEmployees.find(e => e.email === 'sandeep.joshi@mercury.com');
    const tara = createdEmployees.find(e => e.email === 'tara.bajra@mercury.com');

    if (sandeep) {
      const start = new Date();
      start.setDate(start.getDate() + 5);
      const end = new Date(start);
      end.setDate(end.getDate() + 2);

      await prisma.leave_requests.create({
        data: {
          employee_id: sandeep.id,
          leave_type_id: leaveAnnual.id,
          start_date: start,
          end_date: end,
          days_requested: 3,
          reason: 'Family wedding in Pokhara',
          status: 'PENDING',
          dept_head_status: 'PENDING',
          hr_status: 'PENDING'
        }
      });
      console.log(`✓ Pending leave request created for ${sandeep.userName}`);
    }

    if (tara) {
      const start = new Date();
      start.setDate(start.getDate() - 10);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);

      const lr = await prisma.leave_requests.create({
        data: {
          employee_id: tara.id,
          leave_type_id: leaveCasual.id,
          start_date: start,
          end_date: end,
          days_requested: 2,
          reason: 'Personal urgent work at home',
          status: 'APPROVED',
          dept_head_status: 'APPROVED',
          hr_status: 'APPROVED',
          dept_head_reviewed_at: new Date(),
          hr_reviewed_at: new Date(),
          duration_type: 'FULL_DAY'
        }
      });

      // Update leave balance
      await prisma.leave_balances.update({
        where: {
          employee_id_leave_type_id_year: {
            employee_id: tara.id,
            leave_type_id: leaveCasual.id,
            year: currentYear
          }
        },
        data: { used: 2 }
      });

      console.log(`✓ Approved leave request created for ${tara.userName}`);
    }

    // Create leave settlements for July payroll (for encashment testing)
    console.log('\n\nCreating leave settlements for encashment testing...\n');

    const settlementData = [
      { empIndex: 0, days: 5, amount: 7500, month: 'July' }, // Arjun - 5 days
      { empIndex: 1, days: 3, amount: 4250, month: 'July' }, // Sandeep - 3 days
      { empIndex: 2, days: 2, amount: 3500, month: 'July' }, // Melina - 2 days
    ];

    for (const settlement of settlementData) {
      const emp = createdEmployees[settlement.empIndex];
      await prisma.leave_settlements.create({
        data: {
          tenant_id: tenant.id,
          employee_id: emp.id,
          leave_type_id: leaveAnnual.id,
          fiscal_year: '2081',
          total_allocated: 18,
          total_used: 18 - settlement.days,
          remaining_balance: settlement.days,
          action: 'ENCASH',
          encash_days: settlement.days,
          carry_forward_days: 0,
          lapsed_days: 0,
          encash_amount: settlement.amount,
          encash_rate_per_day: settlement.amount / settlement.days,
          status: 'APPROVED',
          month: settlement.month
        }
      });
      console.log(`✓ Settlement: ${emp.userName} - ${settlement.days} days (${settlement.amount} NPR)`);
    }

    // Add attendance for July for settlement testing
    console.log('\n\nAdding July attendance for encashment calculation...');
    let attendanceCount = 0;

    for (const emp of createdEmployees.slice(0, 3)) {
      for (let d = 1; d <= 22; d++) {
        const date = new Date(2026, 6, d); // July 2026
        const dow = date.getDay();
        if (dow === 0 || dow === 6) continue; // Skip weekends

        await prisma.attendance.create({
          data: {
            employee_id: emp.id,
            date: new Date(date),
            clock_in: new Date(date.setHours(9, 0, 0, 0)),
            clock_out: new Date(date.setHours(18, 0, 0, 0)),
            hours_worked: 9
          }
        }).catch(() => {}); // Ignore duplicates

        attendanceCount++;
      }
    }
    console.log(`✓ Added ${attendanceCount} attendance records for July\n`);

    console.log('='.repeat(60));
    console.log('✅ SEEDING COMPLETE!');
    console.log('='.repeat(60));
    console.log('\n📊 SUMMARY:');
    console.log(`  • Tenant: Mercury Corp`);
    console.log(`  • Branches: 2 (Kathmandu, Pokhara)`);
    console.log(`  • Departments: 4`);
    console.log(`  • Employees: ${createdEmployees.length}`);
    console.log(`  • Leave Types: 4 (Annual, Sick, Casual, Maternity)`);
    console.log(`  • Leave Settlements: 3 (for July encashment testing)`);
    console.log(`  • Salary Payments: 3 months (Mar, Apr, May 2026)`);
    console.log(`  • Attendance: 60+ days per employee`);
    console.log('\n🔐 LOGIN CREDENTIALS:');
    console.log(`  • Admin: rohit@gmail.com / Saharsha1@`);
    console.log(`  • Super Admin: saharsha.xtha.3@gmail.com / Saharsha1@`);
    console.log(`  • Employees: [name]@mercury.com / Mercury@1234`);
    console.log('\n📝 TEST FEATURES:');
    console.log(`  • SSF Employees: 10 (should show SST=0, SSF=11%, PF=0)`);
    console.log(`  • Non-SSF Employees: 5 (should show SST=1%, SSF=0, PF=10%)`);
    console.log(`  • Leave Encashments: 3 approved for July`);
    console.log(`  • Pending Leave Request: 1`);
    console.log(`  • Approved Leave Request: 1`);
    console.log('\n🚀 NEXT STEPS:');
    console.log(`  1. Start server: npm run dev`);
    console.log(`  2. Login with admin credentials`);
    console.log(`  3. Generate payroll for July 2026 (month=7, year=2026)`);
    console.log(`  4. Verify leave encashment in payroll table`);
    console.log(`  5. Test contribution scheme calculations\n`);

  } catch (error) {
    console.error('❌ Error during seeding:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    if (prisma.$pool) {
      await prisma.$pool.end();
    }
    process.exit(0);
  }
}

seed();
