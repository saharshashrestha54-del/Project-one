require('dotenv').config();
const prisma = require('../src/lib/prisma');

async function main() {
  try {
    console.log('DATABASE_URL:', process.env.DATABASE_URL);
    console.log('Testing database connection...');
    
    // Try a simple query first
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✓ Database connection successful:', result);
    
    // Try to count tenants
    const tenantCount = await prisma.tenants.count();
    console.log('✓ Current tenant count:', tenantCount);
    
    // Try to count users
    const userCount = await prisma.users.count();
    console.log('✓ Current user count:', userCount);
    
  } catch (error) {
    console.error('✗ Error:', error.message);
    console.error('Full error:', error);
  }
}

main().then(() => {
  prisma.$disconnect();
  process.exit(0);
}).catch(error => {
  console.error('Fatal error:', error);
  prisma.$disconnect();
  process.exit(1);
});
