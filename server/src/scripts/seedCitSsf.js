require('dotenv').config();
const prisma = require('../lib/prisma');
const logger = require('../utils/logger');

async function seedCitSsf() {
  logger.info('Seeding CIT and SSF data for existing employees...\n');

  const employees = await prisma.employees.findMany();
  logger.info(`Found ${employees.length} employees to update.`);

  let updatedCount = 0;
  for (const emp of employees) {
    const ssf = Math.random() > 0.3 ? (emp.ssf_number || `100${Math.floor(100000000 + Math.random() * 900000000)}`) : null;
    const cit = emp.cit_number || `900${Math.floor(100000000 + Math.random() * 900000000)}`;
    const contribution = emp.cit_contribution_amount && Number(emp.cit_contribution_amount) > 0
      ? Number(emp.cit_contribution_amount)
      : Math.floor(Math.random() * 3 + 1) * 5000;

    await prisma.employees.update({
      where: { id: emp.id },
      data: {
        ssf_number: ssf,
        cit_number: cit,
        cit_contribution_amount: contribution
      }
    });
    updatedCount++;
  }

  logger.info(`Successfully updated ${updatedCount} employees with CIT/SSF data.`);
  await prisma.$disconnect();
}

seedCitSsf().catch(e => {
  logger.error('Seeding failed: ' + e.message);
  process.exit(1);
});
