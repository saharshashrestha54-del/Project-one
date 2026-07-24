const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../generated/prisma');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

max: parseInt(process.env.DB_POOL_MAX, 10) || 10,
  
  min: parseInt(process.env.DB_POOL_MIN, 10) || 0,
  
  idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT, 10) || 30000,
  
  connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT, 10) || 10000
});

pool.on('error', (err) => {
  
  require('../utils/logger').error(`Unexpected database pool error: ${err.message}`);
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

prisma.$pool = pool;

module.exports = prisma;
