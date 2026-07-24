const { AsyncLocalStorage } = require('async_hooks');
const crypto = require('crypto');

const correlationContext = new AsyncLocalStorage();

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const correlationMiddleware = (req, res, next) => {
  const incomingId = req.headers['x-correlation-id'];
  const correlationId = (incomingId && UUID_V4_REGEX.test(incomingId))
    ? incomingId
    : crypto.randomUUID();

  res.setHeader('x-correlation-id', correlationId);
  correlationContext.run({ correlationId }, () => {
    next();
  });
};

module.exports = {
  correlationMiddleware,
  correlationContext,
};
