

const logger = require('./logger')
const AppError = require('../exceptions/AppError')
const BadRequestError = require('../exceptions/BadRequestError')
const NotFoundError = require('../exceptions/NotFoundError')
const ForbiddenError = require('../exceptions/ForbiddenError')
const UnauthorizedError = require('../exceptions/UnauthorizedError')

async function handleDatabaseOperation(operation, errorMessage = 'Database operation failed') {
  try {
    return await operation()
  } catch (error) {
    logger.error(`Database error: ${errorMessage}`, error)

if (error.code === 'P2002') {
      throw new BadRequestError(`Unique constraint violation: ${error.meta?.target?.join(', ')}`)
    }
    if (error.code === 'P2025') {
      throw new NotFoundError('Record not found')
    }
    if (error.code === 'P2003') {
      throw new BadRequestError('Foreign key constraint violation')
    }
    
    throw new AppError(errorMessage, 500)
  }
}

function validateRequiredFields(data, requiredFields) {
  const missingFields = requiredFields.filter(field => !data[field])
  
  if (missingFields.length > 0) {
    throw new BadRequestError(`Missing required fields: ${missingFields.join(', ')}`)
  }
}

function validateRange(value, min, max, fieldName) {
  if (value < min || value > max) {
    throw new BadRequestError(`${fieldName} must be between ${min} and ${max}`)
  }
}

function validateFutureDate(date, fieldName = 'Date') {
  if (new Date(date) < new Date()) {
    throw new BadRequestError(`${fieldName} cannot be in the past`)
  }
}

function validateDateRange(startDate, endDate) {
  if (new Date(startDate) > new Date(endDate)) {
    throw new BadRequestError('Start date must be before or equal to end date')
  }
}

async function tryCatch(operation, context = 'Operation') {
  try {
    return await operation()
  } catch (error) {
    logger.warn(`${context} failed (non-critical):`, error.message)
    return null
  }
}

function validatePermission(userRole, allowedRoles, action) {
  if (!allowedRoles.includes(userRole)) {
    logger.warn(`Unauthorized attempt: User role ${userRole} tried to ${action}`)
    throw new ForbiddenError(`You do not have permission to ${action}`)
  }
}

function validateTenantIsolation(resourceTenantId, userTenantId, resource = 'Resource') {
  if (Number(resourceTenantId) !== Number(userTenantId)) {
    logger.warn(`Cross-tenant access attempt: User tenant ${userTenantId} tried to access resource from tenant ${resourceTenantId}`)
    throw new ForbiddenError(`You do not have access to this ${resource}`)
  }
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

function logAudit({ action, entity, entityId, userId, metadata, result }) {
  logger.info(`AUDIT: ${action} on ${entity}${entityId ? ` #${entityId}` : ''} by user ${userId}`, {
    action,
    entity,
    entityId,
    userId,
    metadata,
  })
}

module.exports = {
  handleDatabaseOperation,
  validateRequiredFields,
  validateRange,
  validateFutureDate,
  validateDateRange,
  tryCatch,
  validatePermission,
  validateTenantIsolation,
  asyncHandler,
  logAudit,
}
