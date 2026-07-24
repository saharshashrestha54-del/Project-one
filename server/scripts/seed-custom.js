require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../src/lib/prisma');

async function seed() {
  const currentYear = new Date().getFullYear();
  const employeePasswordHash = await bcrypt.hash('Mercury@1234', 10);
  const adminPasswordHash = await bcrypt.hash('Saharsha1@', 10);

  try {
    console.log('Cleaning up existing database data...');
    // Delete in reverse order of foreign key dependencies to avoid constraints issues
    await prisma.audit_logs.deleteMany();
    await prisma.attendance.deleteMany();
    await prisma.salary_payments.deleteMany();
    await prisma.payslips.deleteMany();
    await prisma.payroll_runs.deleteMany();
    await prisma.leave_requests.deleteMany();
    await prisma.leave_balances.deleteMany();
    await prisma.employee_group_members.deleteMany();
    await prisma.employee_groups.deleteMany();
    await prisma.user_branch_roles.deleteMany();
    await prisma.employees.deleteMany();
    await prisma.departments.deleteMany();
    await prisma.branches.deleteMany();
    await prisma.users.deleteMany();
    await prisma.tenants.deleteMany();
    await prisma.system_settings.deleteMany();
    console.log('Database cleanup completed successfully.');

    console.log('Creating Tenant "Mercury Corp"...');
    const tenant = await prisma.tenants.create({
      data: {
        name: 'Mercury Corp',
        pan_number: '500123456',
        address: 'Kamaladi',
        location: 'Kathmandu',
        ward_registration_number: 'WARD-01'
      }
    });

    console.log('Creating Branches...');
    const branchKathmandu = await prisma.branches.create({
      data: {
        tenant: { connect: { id: tenant.id } },
        name: 'Kathmandu HQ',
        ward_registration_number: 'WARD-01'
      }
    });

    const branchPokhara = await prisma.branches.create({
      data: {
        tenant: { connect: { id: tenant.id } },
        name: 'Pokhara Office',
        ward_registration_number: 'WARD-09'
      }
    });

    console.log('Creating Departments...');
    const deptEngineering = await prisma.departments.create({
      data: { branch: { connect: { id: branchKathmandu.id } }, name: 'Engineering' }
    });
    const deptFinance = await prisma.departments.create({
      data: { branch: { connect: { id: branchKathmandu.id } }, name: 'Finance' }
    });
    const deptOperations = await prisma.departments.create({
      data: { branch: { connect: { id: branchPokhara.id } }, name: 'Operations' }
    });
    const deptSales = await prisma.departments.create({
      data: { branch: { connect: { id: branchPokhara.id } }, name: 'Sales' }
    });

    console.log('Creating standard leave types...');
    const leaveAnnual = await prisma.leave_types.create({
      data: { tenant: { connect: { id: tenant.id } }, name: 'Annual Leave', description: 'Paid annual vacation', is_paid: true }
    });
    const leaveSick = await prisma.leave_types.create({
      data: { tenant: { connect: { id: tenant.id } }, name: 'Sick Leave', description: 'Paid sick leave', is_paid: true }
    });
    const leaveCasual = await prisma.leave_types.create({
      data: { tenant: { connect: { id: tenant.id } }, name: 'Casual Leave', description: 'Paid casual short leave', is_paid: true }
    });
    const leaveMaternity = await prisma.leave_types.create({
      data: { tenant: { connect: { id: tenant.id } }, name: 'Maternity Leave', description: 'Paid maternity leave', is_paid: true }
    });

    console.log('Creating default shift...');
    const shiftDefault = await prisma.shifts.create({
      data: {
        tenant: { connect: { id: tenant.id } },
        name: 'Standard Shift',
        start_time: '09:00',
        end_time: '18:00'
      }
    });

    console.log('Creating Tenant Admin / Owner...');
    const adminUser = await prisma.users.create({
      data: {
        tenant: { connect: { id: tenant.id } },
        name: 'Rohit Gurung',
        email: 'rohit@gmail.com',
        password: adminPasswordHash,
        role: 'ADMIN',
        password_history: { set: [adminPasswordHash] }
      }
    });
    console.log(`Created admin user: ${adminUser.email}`);

    console.log('Creating Super Admin user...');
    const superAdminUser = await prisma.users.create({
      data: {
        name: 'Saharsha Shrestha',
        email: 'saharsha.xtha.3@gmail.com',
        password: adminPasswordHash,
        role: 'SUPER_ADMIN',
        password_history: { set: [adminPasswordHash] }
      }
    });
    console.log(`Created super admin user: ${superAdminUser.email}`);

    // Define multi-branch employees
    const employeesToSeed = [
      // Branch A: Kathmandu HQ - Engineering
      {
        email: 'arjun.sharma@mercury.com',
        name: 'Arjun Sharma',
        role: 'DEPARTMENT_HEAD',
        position: 'Engineering Head',
        basic_salary: 150000,
        phone: '9851011223',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id
      },
      {
        email: 'sandeep.joshi@mercury.com',
        name: 'Sandeep Joshi',
        role: 'EMPLOYEE',
        position: 'Fullstack Developer',
        basic_salary: 85000,
        phone: '9851022334',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id
      },
      {
        email: 'melina.shakya@mercury.com',
        name: 'Melina Shakya',
        role: 'EMPLOYEE',
        position: 'UI/UX Designer',
        basic_salary: 75000,
        phone: '9851033445',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id
      },
      {
        email: 'kiran.adhikari@mercury.com',
        name: 'Kiran Adhikari',
        role: 'EMPLOYEE',
        position: 'QA Engineer',
        basic_salary: 60000,
        phone: '9851044556',
        branchId: branchKathmandu.id,
        departmentId: deptEngineering.id
      },

      // Branch A: Kathmandu HQ - Finance
      {
        email: 'ramesh.shrestha@mercury.com',
        name: 'Ramesh Shrestha',
        role: 'DEPARTMENT_HEAD',
        position: 'Finance Head',
        basic_salary: 140000,
        phone: '9851055668',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id
      },
      {
        email: 'priya.thapa@mercury.com',
        name: 'Priya Thapa',
        role: 'HR',
        position: 'Finance & HR Manager',
        basic_salary: 95000,
        phone: '9851055667',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id
      },
      {
        email: 'subash.shrestha@mercury.com',
        name: 'Subash Shrestha',
        role: 'EMPLOYEE',
        position: 'Senior Accountant',
        basic_salary: 80000,
        phone: '9851066778',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id
      },
      {
        email: 'rupa.khatri@mercury.com',
        name: 'Rupa Khatri',
        role: 'EMPLOYEE',
        position: 'Junior Accountant',
        basic_salary: 50000,
        phone: '9851077889',
        branchId: branchKathmandu.id,
        departmentId: deptFinance.id
      },

      // Branch B: Pokhara Office - Operations
      {
        email: 'binod.gurung@mercury.com',
        name: 'Binod Gurung',
        role: 'DEPARTMENT_HEAD',
        position: 'Operations Head',
        basic_salary: 130000,
        phone: '9801011223',
        branchId: branchPokhara.id,
        departmentId: deptOperations.id
      },
      {
        email: 'tara.bajra@mercury.com',
        name: 'Tara Bajracharya',
        role: 'EMPLOYEE',
        position: 'Logistics Executive',
        basic_salary: 70000,
        phone: '9801022334',
        branchId: branchPokhara.id,
        departmentId: deptOperations.id
      },
      {
        email: 'rajesh.baniya@mercury.com',
        name: 'Rajesh Baniya',
        role: 'EMPLOYEE',
        position: 'Operations Coordinator',
        basic_salary: 55000,
        phone: '9801033445',
        branchId: branchPokhara.id,
        departmentId: deptOperations.id
      },

      // Branch B: Pokhara Office - Sales
      {
        email: 'hari.pandey@mercury.com',
        name: 'Hari Pandey',
        role: 'DEPARTMENT_HEAD',
        position: 'Sales Head',
        basic_salary: 125000,
        phone: '9801044557',
        branchId: branchPokhara.id,
        departmentId: deptSales.id
      },
      {
        email: 'sita.rai@mercury.com',
        name: 'Sita Rai',
        role: 'HR',
        position: 'Sales & HR Lead',
        basic_salary: 90000,
        phone: '9801044556',
        branchId: branchPokhara.id,
        departmentId: deptSales.id
      },
      {
        email: 'sunil.malla@mercury.com',
        name: 'Sunil Malla',
        role: 'EMPLOYEE',
        position: 'Account Executive',
        basic_salary: 65000,
        phone: '9801055667',
        branchId: branchPokhara.id,
        departmentId: deptSales.id
      },
      {
        email: 'deepa.devkota@mercury.com',
        name: 'Deepa Devkota',
        role: 'EMPLOYEE',
        position: 'Sales Associate',
        basic_salary: 45000,
        phone: '9801066778',
        branchId: branchPokhara.id,
        departmentId: deptSales.id
      }
    ];

    console.log(`Seeding ${employeesToSeed.length} employees...`);

    for (const empData of employeesToSeed) {
      // Create user
      const user = await prisma.users.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          name: empData.name,
          email: empData.email,
          password: employeePasswordHash,
          role: empData.role,
          password_history: { set: [employeePasswordHash] }
        }
      });

      // Create employee
      const joinDate = new Date();
      joinDate.setDate(joinDate.getDate() - 60);

      const employee = await prisma.employees.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          branch: { connect: { id: empData.branchId } },
          department: { connect: { id: empData.departmentId } },
          users: { connect: { id: user.id } },
          phone: empData.phone,
          position: empData.position,
          basic_salary: empData.basic_salary,
          bank_account: '9876543210123456',
          bank_name: 'Nabil Bank Ltd',
          join_date: joinDate,
          shift: { connect: { id: shiftDefault.id } },
          ssf_number: `100${Math.floor(100000000 + Math.random() * 900000000)}`,
          cit_number: `900${Math.floor(100000000 + Math.random() * 900000000)}`,
          cit_contribution_amount: Math.floor(Math.random() * 3 + 1) * 5000,
          contract_type: 'PERMANENT'
        }
      });

      // Create user branch role mapping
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
            employee: { connect: { id: employee.id } },
            leave_type: { connect: { id: lb.leaveTypeId } },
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

      // Seed 30 days of attendance logs
      for (let offset = 35; offset >= 0; offset--) {
        const logDate = new Date();
        logDate.setDate(logDate.getDate() - offset);
        logDate.setHours(0, 0, 0, 0);

        if (logDate > new Date()) continue;

        const dayOfWeek = logDate.getDay();
        if (dayOfWeek === 6) continue; // Skip Saturday

        const isPresent = Math.random() < 0.90;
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
      console.log(`Successfully seeded employee: ${empData.name} (${empData.role})`);
    }

    // Seed demo leave requests
    console.log('Seeding demo leave requests...');
    const arjun = await prisma.employees.findFirst({
      where: { users: { email: 'arjun.sharma@mercury.com' } }
    });
    const sandeep = await prisma.employees.findFirst({
      where: { users: { email: 'sandeep.joshi@mercury.com' } }
    });
    const tara = await prisma.employees.findFirst({
      where: { users: { email: 'tara.bajra@mercury.com' } }
    });

    if (sandeep && arjun) {
      const start = new Date();
      start.setDate(start.getDate() + 5);
      const end = new Date();
      end.setDate(end.getDate() + 7);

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
    }

    if (tara) {
      const start = new Date();
      start.setDate(start.getDate() - 5);
      const end = new Date();
      end.setDate(end.getDate() - 4);

      await prisma.leave_requests.create({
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
          hr_reviewed_at: new Date()
        }
      });

      // Sync the leave balance used count with the approved leave request
      await prisma.leave_balances.update({
        where: {
          employee_id_leave_type_id_year: {
            employee_id: tara.id,
            leave_type_id: leaveCasual.id,
            year: currentYear
          }
        },
        data: {
          used: 2
        }
      });
    }

    console.log('Clean seeding completed successfully!');
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    process.exit(0);
  }
}

seed();
