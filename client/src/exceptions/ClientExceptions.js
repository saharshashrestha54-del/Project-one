class ClientError extends Error {
  constructor(message, code, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export class ValidationError extends ClientError {
  constructor(message, details = null) {
    super(message || "Validation Error", "VALIDATION_ERROR", details);
  }
}

export class AuthError extends ClientError {
  constructor(message, details = null) {
    super(message || "Authentication Error", "AUTH_ERROR", details);
  }
}

export class NetworkError extends ClientError {
  constructor(message, details = null) {
    super(message || "Network connection failed", "NETWORK_ERROR", details);
  }
}

export class UnexpectedError extends ClientError {
  constructor(message, details = null) {
    super(message || "An unexpected error occurred", "UNEXPECTED_ERROR", details);
  }
}

export default ClientError;
