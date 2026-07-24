const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../src/generated/prisma');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/payroll_db';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  try {
    console.log('Checking database users...\n');

    // Get first tenant
    const tenant = await prisma.tenants.findFirst();
    if (!tenant) {
      console.log('❌ No tenant found! Seeding database first...');
      process.exit(1);
    }

    console.log('✓ Tenant found:', tenant.id, '-', tenant.name);

    // Check existing users
    const users = await prisma.users.findMany({
      where: { tenant_id: tenant.id },
      select: { id, email, role, is_verified }
    });

    console.log('\nExisting users:');
    if (users.length === 0) {
      console.log('  No users found');
    } else {
      users.forEach(u => {
        console.log(`  [${u.id}] ${u.email} (${u.role}) - Verified: ${u.is_verified}`);
      });
    }

    // Now generate proper hash
    const password = 'Saharsha1@';
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('\n✓ Generated hash for "Saharsha1@":');
    console.log(`  ${hashedPassword}`);

    // Update or create admin
    console.log('\nUpdating/Creating admin user...');
    const admin = await prisma.users.upsert({
      where: { email: 'rohit@gmail.com' },
      update: {
        password: hashedPassword,
        name: 'Rohit Admin',
        role: 'ADMIN',
        is_verified: true,
        is_active: true,
        tenant_id: tenant.id
      },
      create: {
        tenant_id: tenant.id,
        name: 'Rohit Admin',
        email: 'rohit@gmail.com',
        phone: '9801234567',
        password: hashedPassword,
        role: 'ADMIN',
        is_verified: true,
        is_active: true
      }
    });

    console.log('✓ Admin user:', admin.id, admin.email);

    // Update or create employees
    console.log('\nUpdating/Creating employee users...');
    const emp1 = await prisma.users.upsert({
      where: { email: 'john@test.com' },
      update: {
        password: hashedPassword,
        name: 'John Doe',
        role: 'EMPLOYEE',
        is_verified: true,
        is_active: true,
        tenant_id: tenant.id
      },
      create: {
        tenant_id: tenant.id,
        name: 'John Doe',
        email: 'john@test.com',
        phone: '9802234567',
        password: hashedPassword,
        role: 'EMPLOYEE',
        is_verified: true,
        is_active: true
      }
    });

    console.log('✓ Employee 1:', emp1.id, emp1.email);

    const emp2 = await prisma.users.upsert({
      where: { email: 'jane@test.com' },
      update: {
        password: hashedPassword,
        name: 'Jane Smith',
        role: 'EMPLOYEE',
        is_verified: true,
        is_active: true,
        tenant_id: tenant.id
      },
      create: {
        tenant_id: tenant.id,
        name: 'Jane Smith',
        email: 'jane@test.com',
        phone: '9803234567',
        password: hashedPassword,
        role: 'EMPLOYEE',
        is_verified: true,
        is_active: true
      }
    });

    console.log('✓ Employee 2:', emp2.id, emp2.email);

    console.log('\n✅ All users updated successfully!');
    console.log('\nLogin credentials:');
    console.log('  Email: rohit@gmail.com');
    console.log('  Password: Saharsha1@');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
