/**
 * Seed script that adds 15 employees to an existing tenant
 * (assumes admin user and tenant already exist)
 */
require('dotenv').config();
const prisma = require('../src/lib/prisma');

const PASSWORD_HASH = '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC'; // Saharsha1@

async function main() {
  console.log('\n🌱 Seeding 15 employees with full test data...\n');

  try {
    // Get or create tenant
    let tenant = await prisma.tenants.findFirst();
    if (!tenant) {
      tenant = await prisma.tenants.create({
        data: {
          name: 'Mercury Corp',
          address: 'Kathmandu, Nepal',
          location: 'Kathmandu',
          pan_number: 'PAN-MERC-2026'
        }
      });
      console.log(`✓ Created tenant: Mercury Corp (ID: ${tenant.id})\n`);
    } else {
      console.log(`✓ Using existing tenant: ${tenant.name} (ID: ${tenant.id})\n`);
    }

    // Ensure admin user exists
    let admin = await prisma.users.findUnique({
      where: { email: 'rohit@gmail.com' }
    });
    if (!admin) {
      admin = await prisma.users.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          name: 'Rohit Admin',
          email: 'rohit@gmail.com',
          password: PASSWORD_HASH,
          role: 'ADMIN',
          is_verified: true,
          is_active: true
        }
      });
      console.log(`✓ Created admin: rohit@gmail.com`);
    } else {
      console.log(`✓ Using existing admin: rohit@gmail.com`);
    }
    console.log();

    // Get or create branches
    let branches = await prisma.branches.findMany({
      where: { tenant_id: tenant.id }
    });
    
    if (branches.length === 0) {
      branches = await Promise.all([
        prisma.branches.create({
          data: {
            tenant: { connect: { id: tenant.id } },
            name: 'Head Office - Kathmandu'
          }
        }),
        prisma.branches.create({
          data: {
            tenant: { connect: { id: tenant.id } },
            name: 'Pokhara Branch'
          }
        })
      ]);
      console.log(`✓ Created branches: ${branches.map(b => b.name).join(', ')}\n`);
    } else {
      console.log(`✓ Using existing branches: ${branches.map(b => b.name).join(', ')}\n`);
    }

    // Get or create departments
    let depts = await prisma.departments.findMany({
      where: { branch: { tenant_id: tenant.id } }
    });
    
    if (depts.length === 0) {
      depts = await Promise.all([
        prisma.departments.create({
          data: {
            branch: { connect: { id: branches[0].id } },
            name: 'Engineering'
          }
        }),
        prisma.departments.create({
          data: {
            branch: { connect: { id: branches[0].id } },
            name: 'Finance'
          }
        }),
        prisma.departments.create({
          data: {
            branch: { connect: { id: branches[0].id } },
            name: 'HR'
          }
        }),
        prisma.departments.create({
          data: {
            branch: { connect: { id: branches[1].id } },
            name: 'Operations'
          }
        })
      ]);
      console.log(`✓ Created departments: ${depts.map(d => d.name).join(', ')}\n`);
    } else {
      console.log(`✓ Using existing departments: ${depts.map(d => d.name).join(', ')}\n`);
    }

    // Get or create leave types
    let leaveTypes = await prisma.leave_types.findMany({
      where: { tenant_id: tenant.id }
    });
    
    if (leaveTypes.length === 0) {
      leaveTypes = await Promise.all([
        prisma.leave_types.create({
          data: {
            tenant: { connect: { id: tenant.id } },
            name: 'Annual Leave',
            description: 'Annual paid leave',
            is_paid: true,
            allow_encashment: true,
            paid_type: 'FULL',
            year_end_policy: 'ENCASH',
            max_encash_days: 5
          }
        }),
        prisma.leave_types.create({
          data: {
            tenant: { connect: { id: tenant.id } },
            name: 'Sick Leave',
            description: 'Paid sick leave',
            is_paid: true,
            allow_encashment: false,
            paid_type: 'FULL'
          }
        })
      ]);
      console.log(`✓ Created leave types: ${leaveTypes.map(lt => lt.name).join(', ')}\n`);
    } else {
      console.log(`✓ Using existing leave types: ${leaveTypes.map(lt => lt.name).join(', ')}\n`);
    }

    // Create 15 employees
    console.log('Creating 15 employees...');
    const employeeData = [
      // SSF employees (7)
      { name: 'Sandeep Joshi', email: 'sandeep.joshi@mercury.com', dept: 0, salary: 150000, ssf: 'SSF-001', hasSsf: true, cit: 10000 },
      { name: 'Priya Sharma', email: 'priya.sharma@mercury.com', dept: 0, salary: 140000, ssf: 'SSF-002', hasSsf: true, cit: 8000 },
      { name: 'Amit Kumar', email: 'amit.kumar@mercury.com', dept: 1, salary: 130000, ssf: 'SSF-003', hasSsf: true, cit: 7000 },
      { name: 'Neha Singh', email: 'neha.singh@mercury.com', dept: 1, salary: 125000, ssf: 'SSF-004', hasSsf: true, cit: 6000 },
      { name: 'Rajesh Patel', email: 'rajesh.patel@mercury.com', dept: 2, salary: 120000, ssf: 'SSF-005', hasSsf: true, cit: 5000 },
      { name: 'Deepika Verma', email: 'deepika.verma@mercury.com', dept: 3, salary: 115000, ssf: 'SSF-006', hasSsf: true, cit: 4000 },
      { name: 'Vikram Reddy', email: 'vikram.reddy@mercury.com', dept: 3, salary: 110000, ssf: 'SSF-007', hasSsf: true, cit: 3000 },
      
      // Non-SSF employees (8) - will have PF instead
      { name: 'Anish Gupta', email: 'anish.gupta@mercury.com', dept: 0, salary: 105000, ssf: null, hasSsf: false, cit: 5000 },
      { name: 'Pooja Desai', email: 'pooja.desai@mercury.com', dept: 1, salary: 100000, ssf: null, hasSsf: false, cit: 4000 },
      { name: 'Arjun Singh', email: 'arjun.singh@mercury.com', dept: 1, salary: 95000, ssf: null, hasSsf: false, cit: 3000 },
      { name: 'Kavya Nair', email: 'kavya.nair@mercury.com', dept: 2, salary: 90000, ssf: null, hasSsf: false, cit: 2000 },
      { name: 'Sanjay Rao', email: 'sanjay.rao@mercury.com', dept: 2, salary: 85000, ssf: null, hasSsf: false, cit: 2000 },
      { name: 'Anjali Mishra', email: 'anjali.mishra@mercury.com', dept: 3, salary: 80000, ssf: null, hasSsf: false, cit: 1500 },
      { name: 'Rohan Chopra', email: 'rohan.chopra@mercury.com', dept: 3, salary: 75000, ssf: null, hasSsf: false, cit: 1000 },
      { name: 'Nisha Banerjee', email: 'nisha.banerjee@mercury.com', dept: 3, salary: 70000, ssf: null, hasSsf: false, cit: 1000 }
    ];

    const employees = [];
    for (const empData of employeeData) {
      // Check if user already exists
      let user = await prisma.users.findUnique({
        where: { email: empData.email }
      });
      
      if (!user) {
        user = await prisma.users.create({
          data: {
            tenant: { connect: { id: tenant.id } },
            name: empData.name,
            email: empData.email,
            password: PASSWORD_HASH,
            role: 'EMPLOYEE',
            is_verified: true,
            is_active: true
          }
        });
      }

      // Check if employee record exists
      let employee = await prisma.employees.findUnique({
        where: { user_id: user.id }
      });
      
      if (!employee) {
        employee = await prisma.employees.create({
          data: {
            tenant_id: tenant.id,
            user_id: user.id,
            department_id: depts[empData.dept].id,
            branch_id: depts[empData.dept].branch_id,
            position: 'Senior Developer',
            join_date: new Date(2020, 0, 1),
            basic_salary: empData.salary,
            ssf_number: empData.ssf,
            cit_contribution_amount: empData.cit,
            contract_type: 'PERMANENT',
            is_active: true
          }
        });
      }

      employees.push({
        ...employee,
        has_ssf: empData.hasSsf,
        name: empData.name
      });
    }
    console.log(`✓ Created/verified 15 employees`);
    console.log(`  - 7 with SSF: ${employees.filter(e => e.has_ssf).map(e => e.name).slice(0, 3).join(', ')}...`);
    console.log(`  - 8 without SSF (PF): ${employees.filter(e => !e.has_ssf).map(e => e.name).slice(0, 3).join(', ')}...\n`);

    // Create attendance records (3 months: Mar, Apr, May 2026)
    console.log('Creating attendance records (3 months)...');
    let attendanceCount = 0;
    for (const employee of employees) {
      for (const month of [2, 3, 4]) { // Mar, Apr, May (0-indexed)
        const daysInMonth = month === 1 ? 29 : (month === 3 ? 30 : 31);
        for (let day = 1; day <= daysInMonth; day++) {
          // Skip Sundays
          const date = new Date(2026, month, day);
          if (date.getDay() === 0) continue;
          
          // Check if attendance already exists
          const existing = await prisma.attendance.findFirst({
            where: {
              employee_id: employee.id,
              date: { gte: new Date(2026, month, day, 0, 0, 0), lt: new Date(2026, month, day + 1, 0, 0, 0) }
            }
          });

          if (!existing) {
            await prisma.attendance.create({
              data: {
                employee_id: employee.id,
                date: date,
                clock_in: new Date(2026, month, day, 9, 0),
                clock_out: new Date(2026, month, day, 17, 0)
              }
            });
          }
        }
      }
      attendanceCount += 66; // ~22 days per month
    }
    console.log(`✓ Created attendance records (~${attendanceCount} records)\n`);

    // Create leave settlements (with encashment for July 2026)
    console.log('Creating leave settlements...');
    const settlementEmployees = employees.slice(0, 3);
    let settlementCount = 0;

    for (const employee of settlementEmployees) {
      // Check if settlement already exists
      const existing = await prisma.leave_settlements.findFirst({
        where: {
          employee_id: employee.id,
          status: 'APPROVED'
        }
      });

      if (!existing) {
        const settlement = await prisma.leave_settlements.create({
          data: {
            tenant_id: tenant.id,
            employee_id: employee.id,
            leave_type_id: leaveTypes[0].id,
            fiscal_year: '2083',
            total_allocated: 15,
            total_used: employee.id % 2 === 0 ? 10 : 8,
            remaining_balance: employee.id % 2 === 0 ? 5 : 7,
            action: 'ENCASH',
            encash_days: employee.id % 2 === 0 ? 5 : 3,
            carry_forward_days: 0,
            lapsed_days: 0,
            encash_amount: (employee.id % 2 === 0 ? 5 : 3) * Math.round(employee.basic_salary / 30),
            encash_rate_per_day: Math.round(employee.basic_salary / 30),
            status: 'APPROVED',
            month: 'June'
          }
        });
        settlementCount++;
      }
    }
    console.log(`✓ Created ${settlementCount} leave settlements\n`);

    // Summary
    console.log('='.repeat(70));
    console.log('✅ SEED COMPLETED!');
    console.log('='.repeat(70) + '\n');

    console.log('📋 TEST DATA:');
    console.log('─'.repeat(70));
    console.log(`Admin: rohit@gmail.com | Password: Saharsha1@`);
    console.log(`Employees: 15 (7 SSF, 8 non-SSF for PF)`);
    console.log(`Attendance: ~${Math.round(15 * 66)} records (3 months x ~22 days)`);
    console.log(`Leave Settlements: ${settlementCount} (APPROVED with encashment)`);
    console.log('─'.repeat(70));

    console.log('\n🧪 NEXT: Test payroll generation for July 2026');
    console.log('✨ All passwords: Saharsha1@\n');

  } catch (error) {
    console.error('\n❌ Seed error:', error.message);
    throw error;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    await prisma.$disconnect();
    process.exit(1);
  });
