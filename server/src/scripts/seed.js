require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const logger = require('../utils/logger');

async function seed() {
  const currentYear = new Date().getFullYear();
  const employeePasswordHash = await bcrypt.hash('Mercury@1234', 10);
  const adminPasswordHash = await bcrypt.hash('Saharsha1@', 10);

  try {
    logger.info('Cleaning up existing database data...');
    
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
    await prisma.employee_allowances.deleteMany();
    await prisma.employees.deleteMany();
    await prisma.departments.deleteMany();
    await prisma.branches.deleteMany();
    await prisma.allowance_types.deleteMany();
    await prisma.users.deleteMany();
    await prisma.tenants.deleteMany();
    await prisma.system_settings.deleteMany();
    logger.info('Database cleanup completed successfully.');

    logger.info('Creating Tenant "Mercury Corp"...');
    const tenant = await prisma.tenants.create({
      data: {
        name: 'Mercury Corp',
        pan_number: '500123456',
        address: 'Kamaladi',
        location: 'Kathmandu',
        ward_registration_number: 'WARD-01'
      }
    });

    logger.info('Creating Branches...');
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

    logger.info('Creating Departments...');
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

    logger.info('Creating standard leave types...');
    const leaveAnnual = await prisma.leave_types.create({
      data: { tenant_id: tenant.id, name: 'Annual Leave', description: 'Paid annual vacation', is_paid: true, paid_type: 'FULL' }
    });
    const leaveSick = await prisma.leave_types.create({
      data: { tenant_id: tenant.id, name: 'Sick Leave', description: 'Paid sick leave', is_paid: true, paid_type: 'FULL' }
    });
    const leaveCasual = await prisma.leave_types.create({
      data: { tenant_id: tenant.id, name: 'Casual Leave', description: 'Paid casual short leave', is_paid: true, paid_type: 'FULL' }
    });
    const leaveMaternity = await prisma.leave_types.create({
      data: { tenant_id: tenant.id, name: 'Maternity Leave', description: 'Paid maternity leave', is_paid: true, paid_type: 'FULL' }
    });
    const leaveUnpaid = await prisma.leave_types.create({
      data: { tenant_id: tenant.id, name: 'Unpaid Leave', description: 'Unpaid personal/sick leave', is_paid: false, paid_type: 'NONE' }
    });
    const leaveHalfPaid = await prisma.leave_types.create({
      data: { tenant_id: tenant.id, name: 'Half Paid Leave', description: 'Half paid special leave', is_paid: true, paid_type: 'HALF' }
    });

    logger.info('Creating standard allowance types...');
    const allowanceHousing = await prisma.allowance_types.create({
      data: { tenant_id: tenant.id, name: 'Housing Allowance', description: 'Monthly housing support', is_taxable: true, is_percentage: false }
    });
    const allowanceTravel = await prisma.allowance_types.create({
      data: { tenant_id: tenant.id, name: 'Travel Allowance', description: 'Fuel & commute allowance', is_taxable: true, is_percentage: false }
    });
    const allowanceInternet = await prisma.allowance_types.create({
      data: { tenant_id: tenant.id, name: 'Internet Allowance', description: 'Remote work internet support', is_taxable: false, is_percentage: false }
    });

    logger.info('Creating default shift...');
    const shiftDefault = await prisma.shifts.create({
      data: {
        tenant_id: tenant.id,
        name: 'Standard Shift',
        start_time: '09:00',
        end_time: '18:00'
      }
    });

    logger.info('Creating Tenant Admin / Owner...');
    const adminUser = await prisma.users.create({
      data: {
        tenant_id: tenant.id,
        name: 'Rohit Gurung',
        email: 'rohit@gmail.com',
        password: adminPasswordHash,
        role: 'ADMIN',
        password_history: { set: [adminPasswordHash] }
      }
    });
    logger.info(`Created admin user: ${adminUser.email}`);

    logger.info('Creating Super Admin user...');
    const superAdminUser = await prisma.users.create({
      data: {
        name: 'Saharsha Shrestha',
        email: 'saharsha.xtha.3@gmail.com',
        password: adminPasswordHash,
        role: 'SUPER_ADMIN',
        password_history: { set: [adminPasswordHash] }
      }
    });
    logger.info(`Created super admin user: ${superAdminUser.email}`);

const employeesToSeed = [
      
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

    logger.info(`Seeding ${employeesToSeed.length} employees...`);

    for (const empData of employeesToSeed) {
      
      const user = await prisma.users.create({
        data: {
          tenant_id: tenant.id,
          name: empData.name,
          email: empData.email,
          password: employeePasswordHash,
          role: empData.role,
          password_history: { set: [employeePasswordHash] }
        }
      });

const joinDate = new Date();
      joinDate.setDate(joinDate.getDate() - 60);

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
          contract_type: 'Full-time', 
          shift_id: shiftDefault.id,
          ssf_number: Math.random() > 0.3 ? `100${Math.floor(100000000 + Math.random() * 900000000)}` : null,
          cit_number: `900${Math.floor(100000000 + Math.random() * 900000000)}`,
          pan_number: `600${Math.floor(100000000 + Math.random() * 900000000)}`,
          cit_contribution_amount: Math.floor(Math.random() * 3 + 1) * 5000
        }
      });

await prisma.user_branch_roles.create({
        data: {
          user_id: user.id,
          branch_id: empData.branchId,
          department_id: empData.role === 'DEPARTMENT_HEAD' ? empData.departmentId : null,
          role: empData.role
        }
      });

if (empData.role === 'DEPARTMENT_HEAD') {
        await prisma.employee_allowances.create({
          data: {
            employee_id: employee.id,
            allowance_type_id: allowanceHousing.id,
            amount: 15000,
            is_active: true,
            is_recurring: true
          }
        });
        await prisma.employee_allowances.create({
          data: {
            employee_id: employee.id,
            allowance_type_id: allowanceTravel.id,
            amount: 8000,
            is_active: true,
            is_recurring: true
          }
        });
      } else {
        await prisma.employee_allowances.create({
          data: {
            employee_id: employee.id,
            allowance_type_id: allowanceInternet.id,
            amount: 3000,
            is_active: true,
            is_recurring: true
          }
        });
      }

const leaveBalancesList = [
        { leaveTypeId: leaveAnnual.id, total: 18 },
        { leaveTypeId: leaveSick.id, total: 12 },
        { leaveTypeId: leaveCasual.id, total: 6 },
        { leaveTypeId: leaveMaternity.id, total: 60 },
        { leaveTypeId: leaveUnpaid.id, total: 15 },
        { leaveTypeId: leaveHalfPaid.id, total: 10 }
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

for (let offset = 35; offset >= 0; offset--) {
        const logDate = new Date();
        logDate.setDate(logDate.getDate() - offset);
        logDate.setHours(0, 0, 0, 0);

        if (logDate > new Date()) continue;

        const dayOfWeek = logDate.getDay();
        if (dayOfWeek === 6) continue; 

const presenceThreshold = (empData.email === 'melina.shakya@mercury.com' || empData.email === 'kiran.adhikari@mercury.com') ? 0.70 : 0.90;
        const isPresent = Math.random() < presenceThreshold;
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
      logger.info(`Successfully seeded employee: ${empData.name} (${empData.role})`);
    }

logger.info('Seeding demo leave requests...');
    const arjun = await prisma.employees.findFirst({
      where: { users: { email: 'arjun.sharma@mercury.com' } }
    });
    const sandeep = await prisma.employees.findFirst({
      where: { users: { email: 'sandeep.joshi@mercury.com' } }
    });
    const tara = await prisma.employees.findFirst({
      where: { users: { email: 'tara.bajra@mercury.com' } }
    });
    const melina = await prisma.employees.findFirst({
      where: { users: { email: 'melina.shakya@mercury.com' } }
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

const startUnpaid = new Date();
      startUnpaid.setDate(startUnpaid.getDate() - 10);
      const endUnpaid = new Date();
      endUnpaid.setDate(endUnpaid.getDate() - 8);

      await prisma.leave_requests.create({
        data: {
          employee_id: sandeep.id,
          leave_type_id: leaveUnpaid.id,
          start_date: startUnpaid,
          end_date: endUnpaid,
          days_requested: 3,
          reason: 'Personal family emergency',
          status: 'APPROVED',
          dept_head_status: 'APPROVED',
          hr_status: 'APPROVED',
          dept_head_reviewed_at: new Date(),
          hr_reviewed_at: new Date()
        }
      });

await prisma.leave_balances.update({
        where: {
          employee_id_leave_type_id_year: {
            employee_id: sandeep.id,
            leave_type_id: leaveUnpaid.id,
            year: currentYear
          }
        },
        data: {
          used: 3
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

    if (melina) {
      const startHalfPaid = new Date();
      startHalfPaid.setDate(startHalfPaid.getDate() - 15);
      const endHalfPaid = new Date();
      endHalfPaid.setDate(endHalfPaid.getDate() - 13); 

      await prisma.leave_requests.create({
        data: {
          employee_id: melina.id,
          leave_type_id: leaveHalfPaid.id,
          start_date: startHalfPaid,
          end_date: endHalfPaid,
          days_requested: 3,
          reason: 'Medical recovery',
          status: 'APPROVED',
          dept_head_status: 'APPROVED',
          hr_status: 'APPROVED',
          dept_head_reviewed_at: new Date(),
          hr_reviewed_at: new Date()
        }
      });

await prisma.leave_balances.update({
        where: {
          employee_id_leave_type_id_year: {
            employee_id: melina.id,
            leave_type_id: leaveHalfPaid.id,
            year: currentYear
          }
        },
        data: {
          used: 3
        }
      });
    }

    logger.info('Clean seeding completed successfully!');
  } catch (error) {
    logger.error('Error during seeding: ' + error.message);
  } finally {
    process.exit(0);
  }
}

seed();
