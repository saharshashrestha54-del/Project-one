const ForbiddenError = require('./ForbiddenError');

class ScopeForbiddenError extends ForbiddenError {
  constructor(message = 'Access Denied: You do not have permission to manage records outside your assigned branch or department') {
    super(message);
  }
}

module.exports = ScopeForbiddenError;
