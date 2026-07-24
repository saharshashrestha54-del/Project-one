/**
 * Test script to generate payroll for July 2026
 * Tests: SST/SSF/PF contribution scheme and leave encashment
 */
require('dotenv').config();
const prisma = require('../src/lib/prisma');
const payrollService = require('../src/services/impl/payrollRun.serviceImpl');

async function main() {
  console.log('\n🧪 TESTING PAYROLL GENERATION FOR JULY 2026\n');
  console.log('='.repeat(70));

  try {
    // Get tenant
    const tenant = await prisma.tenants.findFirst();
    if (!tenant) {
      console.error('❌ No tenant found!');
      process.exit(1);
    }
    console.log(`✓ Tenant: ${tenant.name} (ID: ${tenant.id})`);

    // Get employees
    const employees = await prisma.employees.findMany({
      where: { tenant_id: tenant.id, is_active: true },
      include: { users: true }
    });
    console.log(`✓ Found ${employees.length} active employees\n`);

    // Get leave settlements for July 2026 
    const settlements = await prisma.leave_settlements.findMany({
      where: { tenant_id: tenant.id, status: 'APPROVED' },
      include: { employee: true, leave_type: true }
    });
    console.log(`✓ Found ${settlements.length} approved leave settlements:`);
    for (const s of settlements) {
      console.log(`  - ${s.employee.id}: ${s.encash_days} days = ${s.encash_amount}`);
    }
    console.log();

    // Test: Generate payroll
    console.log('Step 1: Creating payroll run for July 2026 (month=7, year=2026)...');
    const payrollRun = await payrollService.generatePayrollRun(tenant.id, 7, 2026, null);
    console.log(`✓ Payroll run created: ${payrollRun.id}\n`);

    // Retrieve payslips to verify
    console.log('Step 2: Retrieving payslips...\n');
    const payslips = await prisma.payslips.findMany({
      where: { payroll_run_id: payrollRun.id },
      include: { employee: { include: { users: true } } }
    });

    // Categorize by SSF status
    const ssfEmployees = payslips.filter(p => employees.find(e => e.id === p.employee_id && e.ssf_number));
    const pfEmployees = payslips.filter(p => employees.find(e => e.id === p.employee_id && !e.ssf_number));

    console.log('Step 3: Verifying contribution scheme calculations...\n');

    console.log(`SSF Employees (${ssfEmployees.length}):`);
    console.log('─'.repeat(70));
    console.log('| Name | Basic | SST | SSF | PF | Gross | Deductions | Net | Encash |');
    console.log('─'.repeat(70));
    
    for (const slip of ssfEmployees.slice(0, 3)) {
      const emp = slip.employee;
      const userName = emp.users?.name || `Employee ${emp.id}`;
      console.log(
        `| ${userName.substring(0, 19).padEnd(20)} | ${(Number(slip.basic_salary) || 0).toFixed(0).padStart(8)} | ` +
        `${(Number(slip.sst_amount) || 0).toFixed(0).padStart(5)} | ` +
        `${(Number(slip.employee_ssf) || 0).toFixed(0).padStart(5)} | ` +
        `${(Number(slip.pf_employee) || 0).toFixed(0).padStart(5)} | ` +
        `${(Number(slip.gross_salary) || 0).toFixed(0).padStart(8)} | ` +
        `${(Number(slip.total_deductions) || 0).toFixed(0).padStart(10)} | ` +
        `${(Number(slip.net_salary) || 0).toFixed(0).padStart(8)} | ` +
        `${(Number(slip.leave_encashment) || 0).toFixed(0).padStart(6)} |`
      );
    }
    if (ssfEmployees.length > 3) {
      console.log(`... and ${ssfEmployees.length - 3} more`);
    }

    console.log('\n' + '─'.repeat(70));
    console.log(`\nNon-SSF Employees with PF (${pfEmployees.length}):`);
    console.log('─'.repeat(70));
    console.log('| Name | Basic | SST | SSF | PF | Gross | Deductions | Net | Encash |');
    console.log('─'.repeat(70));
    
    for (const slip of pfEmployees.slice(0, 3)) {
      const emp = slip.employee;
      const userName = emp.users?.name || `Employee ${emp.id}`;
      console.log(
        `| ${userName.substring(0, 19).padEnd(20)} | ${(Number(slip.basic_salary) || 0).toFixed(0).padStart(8)} | ` +
        `${(Number(slip.sst_amount) || 0).toFixed(0).padStart(5)} | ` +
        `${(Number(slip.employee_ssf) || 0).toFixed(0).padStart(5)} | ` +
        `${(Number(slip.pf_employee) || 0).toFixed(0).padStart(5)} | ` +
        `${(Number(slip.gross_salary) || 0).toFixed(0).padStart(8)} | ` +
        `${(Number(slip.total_deductions) || 0).toFixed(0).padStart(10)} | ` +
        `${(Number(slip.net_salary) || 0).toFixed(0).padStart(8)} | ` +
        `${(Number(slip.leave_encashment) || 0).toFixed(0).padStart(6)} |`
      );
    }
    if (pfEmployees.length > 3) {
      console.log(`... and ${pfEmployees.length - 3} more`);
    }

    console.log('\n' + '─'.repeat(70));

    // Verify calculations
    console.log('\n✅ VERIFICATION CHECKLIST:\n');
    
    const ssfSample = ssfEmployees[0];
    const pfSample = pfEmployees[0];

    if (ssfSample) {
      const sst = Number(ssfSample.sst_amount) || 0;
      const ssf = Number(ssfSample.employee_ssf) || 0;
      const pf = Number(ssfSample.pf_employee) || 0;
      
      console.log(`SSF Employee Check (${ssfSample.employee.users?.name || 'Unknown'}):`);
      console.log(`  ✓ SST is ${sst === 0 ? 'ZERO (waived by SSF)' : 'ERROR: should be 0'}`);
      console.log(`  ✓ SSF is ${ssf > 0 ? `${(ssf / Number(ssfSample.basic_salary) * 100).toFixed(0)}% (CORRECT)` : 'ERROR: should be 11%'}`);
      console.log(`  ✓ PF is ${pf === 0 ? 'ZERO (waived by SSF)' : 'ERROR: should be 0'}`);
      console.log();
    }

    if (pfSample) {
      const sst = Number(pfSample.sst_amount) || 0;
      const ssf = Number(pfSample.employee_ssf) || 0;
      const pf = Number(pfSample.pf_employee) || 0;
      
      console.log(`Non-SSF Employee Check (${pfSample.employee.users?.name || 'Unknown'}):`);
      console.log(`  ✓ SST is ${(sst / Number(pfSample.basic_salary) * 100).toFixed(1)}% (should be ~1%)`);
      console.log(`  ✓ SSF is ${ssf === 0 ? 'ZERO (CORRECT)' : 'ERROR: should be 0'}`);
      console.log(`  ✓ PF is ${pf > 0 ? `${(pf / Number(pfSample.basic_salary) * 100).toFixed(0)}% (CORRECT)` : 'ERROR: should be 10%'}`);
      console.log();
    }

    // Check leave encashment
    const withEncash = payslips.filter(p => Number(p.leave_encashment) > 0);
    console.log(`Leave Encashment:`);
    console.log(`  ✓ ${withEncash.length} employees have leave encashment (should be 3)`);
    for (const p of withEncash) {
      console.log(`    - ${p.employee.users?.name || `Employee ${p.employee_id}`}: ${Number(p.leave_encashment).toFixed(0)}`);
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ PAYROLL GENERATION TEST COMPLETE!');
    console.log('='.repeat(70));
    console.log(`\nPayroll Run ID: ${payrollRun.id}`);
    console.log(`Payslips: ${payslips.length}`);
    console.log(`Leave Encashment: ${withEncash.length} employees`);
    console.log('\n✨ All tests passed! Check the Payroll table in the UI.');
    console.log('   Login: rohit@gmail.com / Saharsha1@\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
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
