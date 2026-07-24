const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const compression = require('compression')
const rateLimit = require('express-rate-limit')
const morgan = require('morgan')
const swaggerUi = require('swagger-ui-express')
require('dotenv').config()
const swaggerSpec = require('./config/swagger.config')
const authRoutes = require('./routes/authRoutes')
const prisma = require('./lib/prisma')
const logger = require('./utils/logger')
const employeeRoutes = require('./routes/employeeRoutes')
const leaveRoutes = require('./routes/leaveRoutes')
const leaveSettlementRoutes = require('./routes/leaveSettlementRoutes')
const salaryRoutes = require('./routes/salaryRoutes')
const payrollRunRoutes = require('./routes/payrollRunRoutes')
const superAdminRoutes = require('./routes/superAdminRoutes')
const attendanceRoutes = require('./routes/attendanceRoutes')
const shiftRoutes = require('./routes/shiftRoutes')
const auditLogRoutes = require('./routes/auditLogRoutes')
const employeeGroupRoutes = require('./routes/employeeGroupRoutes')
const allowanceTypeRoutes = require('./routes/allowanceTypeRoutes')
const employeeAllowanceRoutes = require('./routes/employeeAllowanceRoutes')
const errorHandler = require('./middleware/errorHandler')
const { startAutoClockoutScheduler } = require('./scripts/autoClockout')
const { correlationMiddleware } = require('./middleware/correlation')

const app = express()
app.use(correlationMiddleware)

const PORT = process.env.PORT || 5000

if (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1)
}

if (!process.env.JWT_SECRET) {
  logger.error('FATAL: JWT_SECRET environment variable is not set. Server cannot start safely.')
  process.exit(1)
}
if (process.env.JWT_SECRET === 'change_me_to_a_long_random_secret') {
  logger.error('FATAL: JWT_SECRET is still the default placeholder value. Set a strong secret in your .env file.')
  process.exit(1)
}
if (process.env.JWT_SECRET.length < 32) {
  logger.error('FATAL: JWT_SECRET is too short. Use at least 32 characters.')
  process.exit(1)
}

if (process.env.NODE_ENV === 'production' || process.env.COOKIE_SAME_SITE === 'none') {
  const allowedOriginsEnv = process.env.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGIN
  if (!allowedOriginsEnv || allowedOriginsEnv === 'http://localhost:5173') {
    logger.warn('WARNING: ALLOWED_ORIGINS is not configured for cross-origin. Set it to your frontend URL.')
    logger.warn('Current value: ' + (allowedOriginsEnv || 'undefined'))
  }
}

app.use(helmet())

app.use(compression())

const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev'
app.use(morgan(morganFormat, {
  skip: (req) => req.url === '/health' || req.url === '/health/ready',
  stream: { write: (message) => logger.info(message.trim()) }
}))

const rawOrigins = process.env.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGIN || 'http://localhost:5173'
const allowedOrigins = rawOrigins.split(',').map(o => o.trim()).filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    
    if (!origin) return callback(null, true)
    if (allowedOrigins.includes(origin)) return callback(null, true)
    callback(new Error(`CORS: origin '${origin}' not allowed`))
  },
  credentials: true
}))

app.use(express.json({ limit: '15mb' }))
app.use(express.urlencoded({ limit: '15mb', extended: true }))

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 300,                  
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV !== 'production',
  message: { success: false, message: 'Too many requests from this IP. Please try again later.' }
})

app.use('/api', apiLimiter)

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 15,                   
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV !== 'production',
  message: { success: false, message: 'Too many requests. Please try again later.' }
})

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/employees', employeeRoutes)
app.use('/api/employees/:employeeId/allowances', employeeAllowanceRoutes)
app.use('/api/employee-groups', employeeGroupRoutes)
app.use('/api/leaves', leaveRoutes)
app.use('/api/leave-settlements', leaveSettlementRoutes)
app.use('/api/salaries', salaryRoutes)
app.use('/api/payroll-runs', payrollRunRoutes)
app.use('/api/superadmin', superAdminRoutes)
app.use('/api/attendance', attendanceRoutes)
app.use('/api/shifts', shiftRoutes)
app.use('/api/audit-logs', auditLogRoutes)
app.use('/api/allowance-types', allowanceTypeRoutes)

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { 
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true
  }
}))

app.get('/', (req, res) => {
  res.json({ message: 'Mercury Payroll API is running' })
})

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() })
})

app.get('/health/ready', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: 'ready', database: 'connected', timestamp: new Date().toISOString() })
  } catch (err) {
    logger.error(`Readiness probe failed: ${err.message}`)
    res.status(503).json({ status: 'not_ready', database: 'disconnected', timestamp: new Date().toISOString() })
  }
})

const ApiResponse = require('./utils/apiResponse')
app.use((req, res) => {
  res.status(404).json(ApiResponse.error(`Route not found: ${req.method} ${req.originalUrl}`))
})

app.use(errorHandler)

let server

if (process.env.NODE_ENV === 'production') {
  try {
    logger.info('Running database migrations via prisma migrate deploy...')
    const { execSync } = require('child_process')
    execSync('npx prisma migrate deploy', { stdio: 'inherit' })
    logger.info('Database migrations applied successfully')
  } catch (err) {
    logger.error('Failed to run database migrations: ' + err.message)
    process.exit(1)
  }
}

prisma.$connect()
  .then(() => {
    logger.info('Database connected successfully via Prisma')
    server = app.listen(PORT, () => {
      logger.info(`Server running on http://localhost:${PORT}`)
      
      startAutoClockoutScheduler()
    })
  })
  .catch((error) => {
    logger.error('Database connection failed: ' + error.message)
    process.exit(1)
  })

const shutdown = async (signal) => {
  logger.info(`${signal} received — shutting down gracefully`)
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
      logger.info('HTTP server closed')
    }
    await prisma.$disconnect()
    logger.info('Database connections closed')
    process.exit(0)
  } catch (err) {
    logger.error(`Error during shutdown: ${err.message}`)
    process.exit(1)
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled Promise Rejection: ${reason instanceof Error ? reason.stack : reason}`)
})
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.stack}`)

shutdown('uncaughtException')
})
