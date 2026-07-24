const jwt = require('jsonwebtoken')
const userModel = require('../models/userModel')
const logger = require('../utils/logger')
const ApiResponse = require('../utils/apiResponse')
const authService = require('../services/impl/auth.serviceImpl')

const requireAuth = async (req, res, next) => {
  let token = null

const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const parts = authHeader.split(' ')
    if (parts.length === 2) {
      token = parts[1]
      logger.debug(`Auth: Token found in Authorization header`)
    }
  } 
  
  else if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;)\s*token\s*=\s*([^;]*)/)
    if (match) {
      token = match[1]
      logger.debug(`Auth: Token found in cookie`)
    }
  }

  if (!token) {
    logger.warn(`Auth: No token found in Authorization header or cookies for ${req.method} ${req.path}`)
    logger.debug(`Headers: authorization=${authHeader ? 'present' : 'missing'}, cookie=${req.headers.cookie ? 'present' : 'missing'}`)
    return res.status(401).json(ApiResponse.error('Unauthorized'))
  }

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
    logger.debug(`Auth: JWT verified successfully. User ID: ${decoded.id}`)
  } catch (err) {
    logger.warn(`Auth: JWT verification failed: ${err.message}`)
    return res.status(401).json(ApiResponse.error('Invalid token'))
  }

if (decoded.fp !== undefined) {
    const { generateFingerprint } = require('../utils/fingerprint')
    const currentFp = generateFingerprint(req.headers['user-agent'], req.ip)
    if (decoded.fp !== currentFp) {
      logger.warn(`Auth: Session hijack attempt detected. Fingerprint mismatch for user_id=${decoded.id}. Token fp=${decoded.fp}, calculated fp=${currentFp}`)
      return res.status(401).json(ApiResponse.error('Session invalid. Please log in again.'))
    }
  }

try {
    logger.debug(`Auth: Looking up auth state for user ID: ${decoded.id}`)
    const authState = await userModel.findAuthState(decoded.id)

    if (!authState) {
      logger.warn(`Auth: User not found in DB for token user_id=${decoded.id}`)
      return res.status(401).json(ApiResponse.error('Session invalid. Please log in again.'))
    }
    if (authState.is_active === false) {
      logger.warn(`Auth: User account is disabled for user_id=${decoded.id}`)
      return res.status(403).json(ApiResponse.error('Account is disabled'))
    }
    if (authState.password_expires_at && authState.password_expires_at < new Date()) {
      logger.warn(`Auth: Password expired for user_id=${decoded.id}`)
      return res.status(401).json(ApiResponse.error('Password has expired. Please reset your password.'))
    }

if (decoded.tv !== undefined && decoded.tv !== authState.token_version) {
      logger.warn(`Auth: Token version mismatch for user_id=${decoded.id}. Token tv=${decoded.tv}, DB tv=${authState.token_version}`)
      return res.status(401).json(ApiResponse.error('Session expired. Please log in again.'))
    }

    logger.debug(`Auth: User authenticated successfully: user_id=${decoded.id}, role=${decoded.role}`)
    req.user = decoded
    next()
  } catch (err) {
    
    logger.error(`Auth state validation failed: ${err.message}`, { stack: err.stack, userId: decoded.id })
    return res.status(500).json(ApiResponse.error('Internal server error during auth validation'))
  }
}

const requireRole = (roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json(ApiResponse.error('Unauthorized'))
  if (!roles.includes(req.user.role)) {
    return res.status(403).json(ApiResponse.error('Forbidden'))
  }
  next()
}

const requireBranchRole = (roles) => async (req, res, next) => {
  if (!req.user) return res.status(401).json(ApiResponse.error('Unauthorized'))
  
  if (req.user.role === 'SUPER_ADMIN') {
    return next()
  }

  const branchId = req.params.branchId || req.body.branchId || req.query.branchId
  if (!branchId) {
    return res.status(400).json(ApiResponse.error('Branch ID is required for this action'))
  }

  try {
    const userRole = await authService.getUserBranchRole(req.user.id, branchId)

    if (!userRole || !roles.includes(userRole.role)) {
      return res.status(403).json(ApiResponse.error('Forbidden: Insufficient branch permissions'))
    }

    next()
  } catch (err) {
    logger.error(`requireBranchRole lookup failed: ${err.message}`)
    next(err)
  }
}

module.exports = { requireAuth, requireRole, requireBranchRole }
