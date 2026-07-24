const cron = require('node-cron');
const attendanceModel = require('../models/attendanceModel');
const systemSettingsModel = require('../models/systemSettingsModel');
const logger = require('../utils/logger');
const { parseTime } = require('../utils/timeParser');

const GRACE_PERIOD_MINUTES = 15;

async function resolveClockoutTime(employee) {
  if (employee.custom_clock_out) {
    return employee.custom_clock_out;
  }
  if (employee.shift?.end_time) {
    return employee.shift.end_time;
  }
  const tenantKey = `${employee.tenant_id || 'default'}_clockout_threshold_time`;
  const setting = await systemSettingsModel.getSetting(tenantKey);
  return setting || '17:00';
}

async function resolveClockinTime(employee) {
  if (employee.custom_clock_in) {
    return employee.custom_clock_in;
  }
  if (employee.shift?.start_time) {
    return employee.shift.start_time;
  }
  const tenantKey = `${employee.tenant_id || 'default'}_clockin_start_time`;
  const setting = await systemSettingsModel.getSetting(tenantKey);
  return setting || '09:00';
}

function dateAtNepal(dateObj, timeStr) {
  const [hour, min] = timeStr.split(':').map(Number);

const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const nepalDateStr = formatter.format(dateObj); 

const isoStr = `${nepalDateStr}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00+05:45`;
  return new Date(isoStr);
}

async function runAutoClockout() {
  try {
    const openRecords = await attendanceModel.findOpenRecords();
    if (openRecords.length === 0) return;

    const now = new Date();

    for (const record of openRecords) {
      try {
        const employee = record.employee;
        if (!employee) continue;

        const clockinTimeStr = await resolveClockinTime(employee);
        const clockoutTimeStr = await resolveClockoutTime(employee);

        const inTime = parseTime(clockinTimeStr, { name: 'clockinTime' });
        const outTime = parseTime(clockoutTimeStr, { name: 'clockoutTime' });
        if (!inTime || !outTime) {
          logger.error(`[AutoClockout] Failed to parse shift times for employee ${employee.id}: clockin=${clockinTimeStr}, clockout=${clockoutTimeStr}`);
          continue;
        }

        const inH = inTime.hours;
        const inM = inTime.minutes;
        const outH = outTime.hours;
        const outM = outTime.minutes;

        const inMinutes = inH * 60 + inM;
        const outMinutes = outH * 60 + outM;

        let deadline = dateAtNepal(new Date(record.date), clockoutTimeStr);

if (outMinutes < inMinutes) {
          deadline.setDate(deadline.getDate() + 1);
        }

deadline.setMinutes(deadline.getMinutes() + GRACE_PERIOD_MINUTES);

        if (now < deadline) continue; 

const diffMs = now - new Date(record.clock_in);
        const hoursWorked = Math.max(0, parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2)));

        await attendanceModel.autoClockOut(record.id, now, hoursWorked);

        logger.info(
          `[AutoClockout] Employee ID ${employee.id} auto-clocked out at ${now.toISOString()} ` +
          `(shift end: ${clockoutTimeStr} + ${GRACE_PERIOD_MINUTES}min grace). ` +
          `Hours worked: ${hoursWorked}`
        );
      } catch (recordErr) {
        logger.error(`[AutoClockout] Failed for attendance record ID ${record.id}: ${recordErr.message}`);
      }
    }
  } catch (err) {
    logger.error(`[AutoClockout] Scheduler error: ${err.message}`);
  }
}

function startAutoClockoutScheduler() {
  
  cron.schedule('* * * * *', runAutoClockout, {
    timezone: process.env.SERVER_TIMEZONE || 'Asia/Kathmandu'
  });

  logger.info(
    `[AutoClockout] Scheduler started — employees will be auto-clocked out ` +
    `${GRACE_PERIOD_MINUTES} minutes after their shift ends if they forget.`
  );
}

module.exports = { startAutoClockoutScheduler };
