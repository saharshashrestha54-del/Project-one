const BadRequestError = require('../exceptions/BadRequestError');
const logger = require('../utils/logger');

const formatZodError = (error) => {
  const issues = error?.issues || error?.errors;
  if (Array.isArray(issues) && issues.length > 0) {
    return issues.map((e) => `${(e.path || []).join('.')}: ${e.message}`).join(', ');
  }
  return error?.message || 'Validation failed';
};

const validateDto = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    logger.debug(`Body validation failed: ${formatZodError(error)}`);
    next(new BadRequestError(formatZodError(error)));
  }
};

const validateParams = (schema) => (req, res, next) => {
  try {
    req.validatedParams = schema.parse(req.params);
    next();
  } catch (error) {
    logger.debug(`Param validation failed: ${formatZodError(error)}`);
    next(new BadRequestError(formatZodError(error)));
  }
};

const validateQuery = (schema) => (req, res, next) => {
  try {
    req.validatedQuery = schema.parse(req.query);
    next();
  } catch (error) {
    logger.debug(`Query validation failed: ${formatZodError(error)}`);
    next(new BadRequestError(formatZodError(error)));
  }
};

module.exports = validateDto;
module.exports.validateDto = validateDto;
module.exports.validateParams = validateParams;
module.exports.validateQuery = validateQuery;
