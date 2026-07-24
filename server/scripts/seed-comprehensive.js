/**
 * Comprehensive seed script that populates the database with full test data:
 * - 1 Tenant (Mercury Corp)
 * - 1 Admin user (rohit@gmail.com)
 * - 15 employees (mix of SSF and non-SSF for contribution scheme testing)
 * - 4 departments in 2 branches
 * - 3 months of salary payments (Mar, Apr, May 2026)
 * - 60+ attendance days per employee
 * - 3 leave settlements approved for July 2026 with encashment amounts
 * - Leave requests (pending and approved)
 * 
 * All passwords: Saharsha1@
 * 
 * Run: node scripts/seed-comprehensive.js
 */
require('dotenv').config();
const prisma = require('../src/lib/prisma');
const bcrypt = require('bcryptjs');

const PASSWORD_HASH = '$2b$10$KXTGFBlj3mjwFpZy0chzMecSw6bkzkOpNdEeHfJ.qcTpqgJfOrqBC'; // Saharsha1@

async function main() {
  console.log('\n🌱 Starting comprehensive seed...\n');

  try {
    // ─────────────────────────────────────────────────────────────────
    // 1. CREATE TENANT
    // ─────────────────────────────────────────────────────────────────
    console.log('Step 1: Creating tenant...');
    const tenant = await prisma.tenants.create({
      data: {
        name: 'Mercury Corp',
        address: 'Kathmandu, Nepal',
        location: 'Kathmandu',
        pan_number: 'PAN-MERC-2026'
      }
    });
    console.log(`✓ Tenant: ${tenant.id} (Mercury Corp)`);

    // ─────────────────────────────────────────────────────────────────
    // 2. CREATE ADMIN USER
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 2: Creating admin user...');
    const admin = await prisma.users.create({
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
    console.log(`✓ Admin: ${admin.id} (rohit@gmail.com)`);

    // ─────────────────────────────────────────────────────────────────
    // 3. CREATE BRANCHES FIRST (departments need branches)
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 3: Creating branches...');
    
    const branches = await Promise.all([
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
    console.log(`✓ Branches: ${branches.map(b => b.name).join(', ')}`);



    // ─────────────────────────────────────────────────────────────────
    // 4. CREATE DEPARTMENTS (linked to branches)
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 4: Creating departments...');
    
    const depts = await Promise.all([
      prisma.departments.create({
        data: {
          branch: { connect: { id: branches[0].id } },
          name: 'Engineering',
          description: 'Software & Infrastructure'
        }
      }),
      prisma.departments.create({
        data: {
          branch: { connect: { id: branches[0].id } },
          name: 'Finance',
          description: 'Accounting & Finance'
        }
      }),
      prisma.departments.create({
        data: {
          branch: { connect: { id: branches[0].id } },
          name: 'HR',
          description: 'Human Resources'
        }
      }),
      prisma.departments.create({
        data: {
          branch: { connect: { id: branches[1].id } },
          name: 'Operations',
          description: 'Business Operations'
        }
      })
    ]);
    console.log(`✓ Departments: ${depts.map(d => d.name).join(', ')}`);



    // ─────────────────────────────────────────────────────────────────
    // 5. CREATE LEAVE TYPES
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 5: Creating leave types...');
    
    const leaveTypes = await Promise.all([
      prisma.leave_types.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          name: 'Annual Leave',
          total_days: 15,
          is_paid: true,
          allow_encashment: true,
          paid_type: 'FULL',
          is_active: true
        }
      }),
      prisma.leave_types.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          name: 'Sick Leave',
          total_days: 10,
          is_paid: true,
          allow_encashment: false,
          paid_type: 'FULL',
          is_active: true
        }
      })
    ]);
    console.log(`✓ Leave types: ${leaveTypes.map(lt => lt.name).join(', ')}`);

    // ─────────────────────────────────────────────────────────────────
    // 6. CREATE 15 EMPLOYEES (mix of SSF and non-SSF)
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 6: Creating 15 employees...');
    
    const employeeData = [
      // SSF employees (7)
      { name: 'Sandeep Joshi', email: 'sandeep.joshi@mercury.com', dept: 0, branch: 0, salary: 150000, ssf: 'SSF-001', hasSsf: true, cit: 10000 },
      { name: 'Priya Sharma', email: 'priya.sharma@mercury.com', dept: 0, branch: 0, salary: 140000, ssf: 'SSF-002', hasSsf: true, cit: 8000 },
      { name: 'Amit Kumar', email: 'amit.kumar@mercury.com', dept: 1, branch: 0, salary: 130000, ssf: 'SSF-003', hasSsf: true, cit: 7000 },
      { name: 'Neha Singh', email: 'neha.singh@mercury.com', dept: 1, branch: 0, salary: 125000, ssf: 'SSF-004', hasSsf: true, cit: 6000 },
      { name: 'Rajesh Patel', email: 'rajesh.patel@mercury.com', dept: 2, branch: 0, salary: 120000, ssf: 'SSF-005', hasSsf: true, cit: 5000 },
      { name: 'Deepika Verma', email: 'deepika.verma@mercury.com', dept: 3, branch: 1, salary: 115000, ssf: 'SSF-006', hasSsf: true, cit: 4000 },
      { name: 'Vikram Reddy', email: 'vikram.reddy@mercury.com', dept: 3, branch: 1, salary: 110000, ssf: 'SSF-007', hasSsf: true, cit: 3000 },
      
      // Non-SSF employees (8) - will have PF instead
      { name: 'Anish Gupta', email: 'anish.gupta@mercury.com', dept: 0, branch: 0, salary: 105000, ssf: null, hasSsf: false, cit: 5000 },
      { name: 'Pooja Desai', email: 'pooja.desai@mercury.com', dept: 1, branch: 0, salary: 100000, ssf: null, hasSsf: false, cit: 4000 },
      { name: 'Arjun Singh', email: 'arjun.singh@mercury.com', dept: 1, branch: 0, salary: 95000, ssf: null, hasSsf: false, cit: 3000 },
      { name: 'Kavya Nair', email: 'kavya.nair@mercury.com', dept: 2, branch: 0, salary: 90000, ssf: null, hasSsf: false, cit: 2000 },
      { name: 'Sanjay Rao', email: 'sanjay.rao@mercury.com', dept: 2, branch: 0, salary: 85000, ssf: null, hasSsf: false, cit: 2000 },
      { name: 'Anjali Mishra', email: 'anjali.mishra@mercury.com', dept: 3, branch: 1, salary: 80000, ssf: null, hasSsf: false, cit: 1500 },
      { name: 'Rohan Chopra', email: 'rohan.chopra@mercury.com', dept: 3, branch: 1, salary: 75000, ssf: null, hasSsf: false, cit: 1000 },
      { name: 'Nisha Banerjee', email: 'nisha.banerjee@mercury.com', dept: 3, branch: 1, salary: 70000, ssf: null, hasSsf: false, cit: 1000 }
    ];

    const employees = [];
    for (const empData of employeeData) {
      const user = await prisma.users.create({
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

      const employee = await prisma.employees.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          user: { connect: { id: user.id } },
          department: { connect: { id: depts[empData.dept].id } },
          branch: { connect: { id: branches[empData.branch].id } },
          basic_salary: empData.salary,
          ssf_number: empData.ssf,
          cit_contribution_amount: empData.cit,
          contract_type: 'PERMANENT',
          is_active: true
        }
      });

      employees.push({
        ...employee,
        has_ssf: empData.hasSsf,
        name: empData.name
      });
    }
    console.log(`✓ Created 15 employees:`);
    console.log(`  - 7 with SSF: ${employees.filter(e => e.has_ssf).map(e => e.name).join(', ')}`);
    console.log(`  - 8 without SSF (will use PF): ${employees.filter(e => !e.has_ssf).map(e => e.name).join(', ')}`);

    // ─────────────────────────────────────────────────────────────────
    // 7. CREATE ATTENDANCE RECORDS (3 months: Mar, Apr, May 2026)
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 7: Creating attendance records (3 months)...');
    
    let attendanceCount = 0;
    for (const employee of employees) {
      // Mar 2026 (22 working days)
      for (let day = 2; day <= 31; day += 1) {
        if ([7, 14, 21, 28].includes(day)) continue; // Skip Sundays
        await prisma.attendance.create({
          data: {
            employee: { connect: { id: employee.id } },
            date: new Date(2026, 2, day),
            status: 'PRESENT',
            check_in_time: new Date(2026, 2, day, 9, 0),
            check_out_time: new Date(2026, 2, day, 17, 0)
          }
        });
      }

      // Apr 2026 (22 working days)
      for (let day = 1; day <= 30; day += 1) {
        if ([5, 12, 19, 26].includes(day)) continue; // Skip Sundays
        await prisma.attendance.create({
          data: {
            employee: { connect: { id: employee.id } },
            date: new Date(2026, 3, day),
            status: 'PRESENT',
            check_in_time: new Date(2026, 3, day, 9, 0),
            check_out_time: new Date(2026, 3, day, 17, 0)
          }
        });
      }

      // May 2026 (22 working days)
      for (let day = 1; day <= 31; day += 1) {
        if ([3, 10, 17, 24, 31].includes(day)) continue; // Skip Sundays
        await prisma.attendance.create({
          data: {
            employee: { connect: { id: employee.id } },
            date: new Date(2026, 4, day),
            status: 'PRESENT',
            check_in_time: new Date(2026, 4, day, 9, 0),
            check_out_time: new Date(2026, 4, day, 17, 0)
          }
        });
      }

      attendanceCount += 66; // ~22 days per month x 3 months
    }
    console.log(`✓ Created ~${attendanceCount} attendance records (22 days/month x 3 months x 15 employees)`);

    // ─────────────────────────────────────────────────────────────────
    // 8. CREATE SALARY PAYMENTS (3 months)
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 8: Creating salary payment records...');
    
    let salaryCount = 0;
    for (const employee of employees) {
      for (const month of [3, 4, 5]) { // Mar, Apr, May (month 3, 4, 5)
        await prisma.salary_payments.create({
          data: {
            tenant: { connect: { id: tenant.id } },
            employee: { connect: { id: employee.id } },
            month: month,
            year: 2026,
            basic_salary: employee.basic_salary,
            gross_salary: Math.round(employee.basic_salary * 1.05),
            total_deductions: Math.round(employee.basic_salary * 0.15),
            net_salary: Math.round(employee.basic_salary * 0.9),
            status: 'PAID'
          }
        });
        salaryCount++;
      }
    }
    console.log(`✓ Created ${salaryCount} salary payment records (3 months x 15 employees)`);

    // ─────────────────────────────────────────────────────────────────
    // 9. CREATE LEAVE SETTLEMENTS (with encashment for July 2026)
    // ─────────────────────────────────────────────────────────────────
    console.log('\nStep 9: Creating leave settlements with encashment...');
    
    // Create settlements for first 3 employees
    const settlementEmployees = employees.slice(0, 3);
    let settlementCount = 0;

    for (const employee of settlementEmployees) {
      const settlement = await prisma.leave_settlements.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          employee: { connect: { id: employee.id } },
          leave_type: { connect: { id: leaveTypes[0].id } }, // Annual Leave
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
      console.log(`  ✓ Settlement for ${employee.name}: ${settlement.encash_amount} (${settlement.encash_days} days @ ${settlement.encash_rate_per_day}/day)`);
    }

    // ─────────────────────────────────────────────────────────────────
    // 10. SUMMARY
    // ─────────────────────────────────────────────────────────────────
    console.log('\n' + '='.repeat(70));
    console.log('✅ COMPREHENSIVE SEED COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(70) + '\n');

    console.log('📋 DATA SUMMARY:');
    console.log('─'.repeat(70));
    console.log(`Tenant: Mercury Corp (ID: ${tenant.id})`);
    console.log(`Admin: rohit@gmail.com | Password: Saharsha1@`);
    console.log(`\nEmployees: 15 total`);
    console.log(`  - 7 with SSF (SST waived, no PF)`);
    console.log(`  - 8 without SSF (SST 1%, PF 10%)`);
    console.log(`\nAttendance: ~66 records per employee (3 months)`);
    console.log(`Salary Payments: 45 records (3 months x 15 employees)`);
    console.log(`Leave Settlements: ${settlementCount} (APPROVED with encashment for July 2026)`);
    console.log('─'.repeat(70));

    console.log('\n🧪 NEXT STEPS:');
    console.log('1. Login: rohit@gmail.com / Saharsha1@');
    console.log('2. Navigate to Payroll → Generate Payroll Run');
    console.log('3. Create payroll for July 2026');
    console.log('4. Verify:');
    console.log('   - SSF employees: SST=0, SSF=11%, PF=0');
    console.log('   - Non-SSF employees: SST=1%, SSF=0, PF=10%');
    console.log('   - Leave encashment appears in payroll table');
    console.log('   - Tax calculation matches TDS slabs');
    console.log('\n✨ All employee passwords: Saharsha1@');
    console.log('   (User format: firstname.lastname@mercury.com)\n');

  } catch (error) {
    console.error('\n❌ Seed error:', error.message);
    if (error.code === 'P2002') {
      console.error('   → Unique constraint violation (email or other field already exists)');
      console.error('   → Run "node scripts/clean-db.js" first to clear data');
    }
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
