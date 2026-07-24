const logger = require('../utils/logger');
const AppError = require('../exceptions/AppError');
const ApiResponse = require('../utils/apiResponse');

const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    logger.warn(`Operational Error: ${err.message}`);
    return res.status(err.statusCode).json(ApiResponse.error(err.message));
  }

  if (err.code === '23505') {
    logger.warn(`Database Error: Duplicate key - ${err.detail}`);
    return res.status(400).json(ApiResponse.error('A record with this information already exists.'));
  }

  if (err.type === 'entity.too.large' || err.status === 413) {
    logger.warn(`Payload too large: ${err.message}`);
    return res.status(413).json(ApiResponse.error('Payload too large. The uploaded documents exceed the size limit.'));
  }

const errorInfo = {
    message: err.message,
    stack: err.stack,
    code: err.code,
    path: req.path,
    method: req.method,
    userId: req.user?.id || 'anonymous'
  };
  logger.error(`Unexpected Error: ${err.message}`, errorInfo);
  
  res.status(500).json(ApiResponse.error('Internal Server Error'));
};

module.exports = errorHandler;
