

const logger = require('./logger');

function parseTime(timeStr, options = {}) {
  const { name = 'time' } = options;

  if (!timeStr || typeof timeStr !== 'string') {
    logger.warn(`Invalid ${name}: not a string`, { timeStr, name });
    return null;
  }

  const parts = timeStr.trim().split(':');
  
  if (parts.length !== 2) {
    logger.warn(`Invalid ${name} format: expected HH:MM`, { timeStr, name });
    return null;
  }

  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);

if (isNaN(hours) || isNaN(minutes)) {
    logger.warn(`Invalid ${name}: non-numeric parts`, { timeStr, name });
    return null;
  }

  if (hours < 0 || hours > 23) {
    logger.warn(`Invalid ${name}: hours out of range`, { timeStr, hours, name });
    return null;
  }

  if (minutes < 0 || minutes > 59) {
    logger.warn(`Invalid ${name}: minutes out of range`, { timeStr, minutes, name });
    return null;
  }

  return {
    hours,
    minutes,
    string: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  };
}

function parseTimeSafe(timeStr, fallback = '00:00', fieldName = 'time') {
  const parsed = parseTime(timeStr, { name: fieldName });
  return parsed ? parsed.string : fallback;
}

function getMinutesDifference(startTime, endTime) {
  const start = parseTime(startTime, { name: 'startTime' });
  const end = parseTime(endTime, { name: 'endTime' });

  if (!start || !end) {
    return null;
  }

  const startMinutes = start.hours * 60 + start.minutes;
  const endMinutes = end.hours * 60 + end.minutes;

  let diff = endMinutes - startMinutes;

if (diff < 0) {
    diff += 24 * 60; 
  }

  return diff;
}

function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return {
    hours: hours % 24, 
    minutes,
    string: `${String(hours % 24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  };
}

function isTimeWithinHours(timeStr, startTime, endTime) {
  const time = parseTime(timeStr, { name: 'timeStr' });
  const start = parseTime(startTime, { name: 'startTime' });
  const end = parseTime(endTime, { name: 'endTime' });

  if (!time || !start || !end) {
    return false;
  }

  const timeMinutes = time.hours * 60 + time.minutes;
  const startMinutes = start.hours * 60 + start.minutes;
  const endMinutes = end.hours * 60 + end.minutes;

if (endMinutes > startMinutes) {
    return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
  } else {
    
    return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
  }
}

module.exports = {
  parseTime,
  parseTimeSafe,
  getMinutesDifference,
  minutesToTime,
  isTimeWithinHours
};
