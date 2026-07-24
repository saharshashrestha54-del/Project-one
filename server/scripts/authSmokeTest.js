require('dotenv').config();
const jwt = require('jsonwebtoken');
const prisma = require('../src/lib/prisma');

const BASE = `${process.env.API_SERVER_URL || 'http://localhost:5000'}/api`;
const PROTECTED = `${BASE}/leaves/types`; // requireAuth-protected GET

async function call(token) {
  const res = await fetch(PROTECTED, { headers: { Cookie: `token=${token}` } });
  return res.status;
}

async function run() {
  const admin = await prisma.users.findFirst({
    where: { role: 'ADMIN' },
    select: { id: true, email: true, role: true, tenant_id: true, token_version: true, is_active: true }
  });
  if (!admin) { console.log('No admin user found'); return; }
  console.log(`Admin: ${admin.email}  token_version=${admin.token_version}  is_active=${admin.is_active}`);

  const sign = (claims) => jwt.sign(claims, process.env.JWT_SECRET, { expiresIn: '7d' });

  // 1. Valid token with matching tv → 200
  const validToken = sign({ id: admin.id, email: admin.email, role: admin.role, tenant_id: admin.tenant_id, tv: admin.token_version });
  console.log(`1. Valid token (tv=${admin.token_version})        → ${await call(validToken)} (expect 200)`);

  // 2. Legacy token without tv claim → still accepted (200)
  const legacyToken = sign({ id: admin.id, email: admin.email, role: admin.role, tenant_id: admin.tenant_id });
  console.log(`2. Legacy token (no tv claim)        → ${await call(legacyToken)} (expect 200)`);

  // 3. Stale token with old tv after a version bump → 401
  await prisma.users.update({ where: { id: admin.id }, data: { token_version: { increment: 1 } } });
  console.log(`3. Stale token after tv bump         → ${await call(validToken)} (expect 401)`);

  // 4. Freshly signed token with new tv → 200
  const fresh = await prisma.users.findUnique({ where: { id: admin.id }, select: { token_version: true } });
  const freshToken = sign({ id: admin.id, email: admin.email, role: admin.role, tenant_id: admin.tenant_id, tv: fresh.token_version });
  console.log(`4. Fresh token (tv=${fresh.token_version})            → ${await call(freshToken)} (expect 200)`);

  // 5. Disabled account → 403 even with a valid token
  await prisma.users.update({ where: { id: admin.id }, data: { is_active: false } });
  console.log(`5. Valid token but account disabled  → ${await call(freshToken)} (expect 403)`);

  // 6. Garbage token → 401
  console.log(`6. Garbage token                     → ${await call('not.a.real.token')} (expect 401)`);

  // restore original state
  await prisma.users.update({
    where: { id: admin.id },
    data: { token_version: admin.token_version, is_active: admin.is_active ?? true }
  });
  console.log('Restored admin token_version and is_active.');

  await prisma.$disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
