const isDevelopment = import.meta.env.MODE === 'development';

const log = (level, message, data) => {
  if (!isDevelopment && level === 'debug') {
    return;
  }

  const logEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    data: data ? JSON.stringify(data) : null
  };

  const formattedLog = `[${logEntry.timestamp}] ${logEntry.level.toUpperCase()}: ${logEntry.message}`;

  if (level === 'error') {
    console.error(formattedLog, data || '');
  } else if (level === 'warn') {
    console.warn(formattedLog, data || '');
  } else if (level === 'info') {
    console.log(formattedLog, data || '');
  } else {
    console.debug(formattedLog, data || '');
  }
};

const logger = {
  debug: (message, data) => log('debug', message, data),
  info: (message, data) => log('info', message, data),
  warn: (message, data) => log('warn', message, data),
  error: (message, data) => log('error', message, data)
};

export default logger;
