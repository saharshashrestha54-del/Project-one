require('dotenv').config();
const prisma = require('../src/lib/prisma');

async function main() {
  const slip = await prisma.payslips.findFirst({
    where: { payroll_run_id: 2 }
  });
  console.log('Payslip Fields:');
  console.log(JSON.stringify(slip, null, 2));
  await prisma.$disconnect();
}

main();
