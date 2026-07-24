const AppError = require('./AppError');

class ForbiddenError extends AppError {
  constructor(message = 'Forbidden: Access is denied') {
    super(message, 403);
  }
}

module.exports = ForbiddenError;
