const winston = require('winston');
require('winston-daily-rotate-file');
const path = require('path');

const { correlationContext } = require('../middleware/correlation');

const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    const store = correlationContext ? correlationContext.getStore() : null;
    const cidStr = store && store.correlationId ? ` [CID: ${store.correlationId}]` : '';
    return `[${timestamp}]${cidStr} ${level.toUpperCase()}: ${stack || message}`;
  })
);

const logsDir = path.join(__dirname, '../../logs');

const errorTransport = new winston.transports.DailyRotateFile({
  filename: path.join(logsDir, 'error-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  level: 'error',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d'
});

const combinedTransport = new winston.transports.DailyRotateFile({
  filename: path.join(logsDir, 'combined-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d'
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: logFormat,
  transports: [errorTransport, combinedTransport]
});

logger.add(new winston.transports.Console({
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.printf(({ level, message }) => {
      const store = correlationContext ? correlationContext.getStore() : null;
      const cidStr = store && store.correlationId ? ` [CID: ${store.correlationId}]` : '';
      return `${level}:${cidStr} ${message}`;
    })
  )
}));

module.exports = logger;
