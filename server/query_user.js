const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.users.findUnique({ where: { email: 'rohit@gmail.com' } })
  .then(u => console.log(JSON.stringify(u, null, 2)))
  .catch(console.error)
  .finally(() => prisma.$disconnect());
