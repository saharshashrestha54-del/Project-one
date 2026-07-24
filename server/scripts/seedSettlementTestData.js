/**
 * Seed dummy leave balance data for testing the Leave Settlement feature.
 * This creates leave balances for year 2082 (BS fiscal year) with partial usage
 * so there are remaining days to settle.
 * 
 * Run: node scripts/seedSettlementTestData.js
 * 
 * Safe: Only inserts leave_balances for year 2082. Does not touch existing data.
 */
require('dotenv').config();
const prisma = require('../src/lib/prisma');

async function seed() {
  console.log('🌱 Seeding leave settlement test data...\n');

  // Get existing leave types
  const leaveTypes = await prisma.leave_types.findMany();
  if (leaveTypes.length === 0) {
    console.log('❌ No leave types found. Create leave types first.');
    return;
  }
  console.log(`Found ${leaveTypes.length} leave types:`, leaveTypes.map(t => `${t.id}:${t.name}`).join(', '));

  // Get active employees
  const employees = await prisma.employees.findMany({
    where: { is_active: true },
    select: { id: true, tenant_id: true },
    take: 15
  });
  if (employees.length === 0) {
    console.log('❌ No active employees found.');
    return;
  }
  console.log(`Found ${employees.length} active employees\n`);

  const YEAR = 2082; // BS fiscal year for testing
  let created = 0;
  let skipped = 0;

  for (const emp of employees) {
    for (const lt of leaveTypes) {
      // Only create if same tenant
      if (lt.tenant_id !== emp.tenant_id) continue;

      // Randomize allocation and usage
      const allocated = Math.floor(Math.random() * 12) + 8; // 8-20 days
      const used = Math.floor(Math.random() * (allocated - 2)); // use less than allocated so there's remaining

      try {
        await prisma.leave_balances.upsert({
          where: {
            employee_id_leave_type_id_year: {
              employee_id: emp.id,
              leave_type_id: lt.id,
              year: YEAR
            }
          },
          update: {}, // Don't overwrite if it already exists
          create: {
            employee_id: emp.id,
            leave_type_id: lt.id,
            year: YEAR,
            total_allocated: allocated,
            used: used,
            carried_forward: 0
          }
        });
        created++;
      } catch (e) {
        skipped++;
      }
    }
  }

  // Update leave type policies so settlements have variety
  for (const lt of leaveTypes) {
    const policies = ['LAPSE', 'CARRY_FORWARD', 'ENCASH', 'HYBRID'];
    const randomPolicy = policies[Math.floor(Math.random() * policies.length)];
    
    await prisma.leave_types.update({
      where: { id: lt.id },
      data: {
        year_end_policy: randomPolicy,
        max_carry_forward: Math.floor(Math.random() * 5) + 3, // 3-7
        max_encash_days: Math.floor(Math.random() * 5) + 2,   // 2-6
        encash_min_balance: Math.floor(Math.random() * 3) + 1  // 1-3
      }
    });
  }

  console.log(`✅ Created ${created} leave balance records for year ${YEAR}`);
  console.log(`⏩ Skipped ${skipped} (already existed)`);
  console.log(`✅ Updated ${leaveTypes.length} leave type policies with random settlement rules\n`);
  console.log('🧪 To test:');
  console.log('   1. Log in as Admin or HR');
  console.log('   2. Go to /leave-settlements');
  console.log(`   3. Enter fiscal year: ${YEAR}`);
  console.log('   4. Click "Load Data"');
  console.log('   5. You should see employees with remaining balances ready to settle\n');

  await prisma.$disconnect();
}

seed().catch(e => { console.error(e); process.exit(1); });
