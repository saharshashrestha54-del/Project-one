const attendanceModel = require('../../models/attendanceModel');
const systemSettingsModel = require('../../models/systemSettingsModel');
const { getEmployeeWorkDays } = require('../../utils/workDaysHelper');
const employeeModel = require('../../models/employeeModel');
const { leaveModel } = require('../../models/leaveModel');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const ScopeForbiddenError = require('../../exceptions/ScopeForbiddenError');
const logger = require('../../utils/logger');
const AttendanceService = require('../attendance.service');
const auditLogService = require('./auditLog.serviceImpl');
const { getUserScope } = require('../../utils/authScope');
const prisma = require('../../lib/prisma');
const { parseTime } = require('../../utils/timeParser');
const getTodayStr = (timezone = 'Asia/Kathmandu') => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
};

class AttendanceServiceImpl extends AttendanceService {
  async getTodayStatus(userId, tenantId) {
    const employee = await employeeModel.findByUserId(userId);
    const workDays = await getEmployeeWorkDays(employee?.id, tenantId);

    let clockinStartTime = '09:00';
    let clockoutThresholdTime = '14:00';

    if (employee && employee.custom_clock_in) {
      clockinStartTime = employee.custom_clock_in;
    } else if (employee && employee.shift) {
      clockinStartTime = employee.shift.start_time;
    } else {
      clockinStartTime = await systemSettingsModel.getSetting(`${tenantId}_clockin_start_time`) || '09:00';
    }

    if (employee && employee.custom_clock_out) {
      clockoutThresholdTime = employee.custom_clock_out;
    } else if (employee && employee.shift) {
      clockoutThresholdTime = employee.shift.end_time;
    } else {
      clockoutThresholdTime = await systemSettingsModel.getSetting(`${tenantId}_clockout_threshold_time`) || '14:00';
    }

    if (!employee) {
      return {
        attendance: null,
        onLeave: false,
        leaveReason: null,
        leaveType: null,
        clockinStartTime,
        clockoutThresholdTime,
        thresholdTime: clockoutThresholdTime,
        workDays
      };
    }

    const todayRecord = await attendanceModel.findTodayRecord(employee.id);

const todayStr = getTodayStr();
    const activeLeave = await leaveModel.isOnLeaveToday(employee.id, todayStr);
    const isHalfDayLeave = activeLeave && activeLeave.duration_type === 'HALF_DAY';

let effectiveClockoutTime = clockoutThresholdTime;
    if (isHalfDayLeave && activeLeave.half_day_period === 'SECOND_HALF') {
      
      const startTime = parseTime(clockinStartTime, { name: 'clockinStartTime' });
      const endTime = parseTime(clockoutThresholdTime, { name: 'clockoutThresholdTime' });
      if (!startTime || !endTime) {
        throw new BadRequestError('Invalid shift timing format');
      }
      const startMinutes = startTime.hours * 60 + startTime.minutes;
      const endMinutes = endTime.hours * 60 + endTime.minutes;
      const midMinutes = Math.floor(startMinutes + (endMinutes - startMinutes) / 2);
      const midH = Math.floor(midMinutes / 60);
      const midM = midMinutes % 60;
      effectiveClockoutTime = `${String(midH).padStart(2, '0')}:${String(midM).padStart(2, '0')}`;
    }

    return {
      attendance: todayRecord,
      onLeave: !!activeLeave && !isHalfDayLeave,
      isHalfDayLeave,
      halfDayPeriod: isHalfDayLeave ? activeLeave.half_day_period : null,
      leaveReason: activeLeave?.reason || null,
      leaveType: activeLeave?.leave_type?.name || null,
      clockinStartTime,
      clockoutThresholdTime: effectiveClockoutTime,
      thresholdTime: effectiveClockoutTime,
      workDays
    };
  }

  async clockIn(userId, tenantId) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) {
      throw new NotFoundError('Employee profile not found');
    }

    const existing = await attendanceModel.findTodayRecord(employee.id);
    if (existing) {
      throw new BadRequestError('Already clocked in today');
    }

let clockinStartTime = '09:00';
    let clockoutThresholdTime = '14:00';
    if (employee.custom_clock_in) {
      clockinStartTime = employee.custom_clock_in;
    } else if (employee.shift) {
      clockinStartTime = employee.shift.start_time;
    } else {
      clockinStartTime = await systemSettingsModel.getSetting(`${tenantId}_clockin_start_time`) || '09:00';
    }
    if (employee.custom_clock_out) {
      clockoutThresholdTime = employee.custom_clock_out;
    } else if (employee.shift) {
      clockoutThresholdTime = employee.shift.end_time;
    } else {
      clockoutThresholdTime = await systemSettingsModel.getSetting(`${tenantId}_clockout_threshold_time`) || '14:00';
    }

const todayStr = getTodayStr();
    const activeLeave = await leaveModel.isOnLeaveToday(employee.id, todayStr);
    if (activeLeave && activeLeave.duration_type !== 'HALF_DAY') {
      throw new BadRequestError(
        `You are currently on approved ${activeLeave.leave_type?.name || 'leave'} — no clock-in required today`
      );
    }

if (activeLeave && activeLeave.duration_type === 'HALF_DAY' && activeLeave.half_day_period === 'FIRST_HALF') {
      const startTime = parseTime(clockinStartTime, { name: 'clockinStartTime' });
      const endTime = parseTime(clockoutThresholdTime, { name: 'clockoutThresholdTime' });
      if (!startTime || !endTime) {
        throw new BadRequestError('Invalid shift timing format');
      }
      const startMinutes = startTime.hours * 60 + startTime.minutes;
      const endMinutes = endTime.hours * 60 + endTime.minutes;
      const midMinutes = Math.floor(startMinutes + (endMinutes - startMinutes) / 2);
      const midH = Math.floor(midMinutes / 60);
      const midM = midMinutes % 60;
      const midpointStr = `${String(midH).padStart(2, '0')}:${String(midM).padStart(2, '0')}`;

      const timeFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kathmandu',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const currentTimeStr = timeFormatter.format(new Date());
      const currentTime = parseTime(currentTimeStr, { name: 'currentTime' });
      if (!currentTime) {
        throw new BadRequestError('Failed to parse current time');
      }
      const currentMinutes = currentTime.hours * 60 + currentTime.minutes;

      if (currentMinutes < midMinutes) {
        throw new BadRequestError(`First-half leave: you can clock in after ${midpointStr} (start of second half)`);
      }
    }

if (!activeLeave || activeLeave.half_day_period !== 'FIRST_HALF') {
      const shiftTime = parseTime(clockinStartTime, { name: 'clockinStartTime' });
      if (!shiftTime) {
        throw new BadRequestError('Invalid shift start time format');
      }
      const timeFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kathmandu',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const currentTimeStr = timeFormatter.format(new Date());
      const currentTime = parseTime(currentTimeStr, { name: 'currentTime' });
      if (!currentTime) {
        throw new BadRequestError('Failed to parse current time');
      }

      if (currentTime.hours < shiftTime.hours || (currentTime.hours === shiftTime.hours && currentTime.minutes < shiftTime.minutes)) {
        throw new BadRequestError(`Cannot clock in before the allowed start time: ${clockinStartTime}`);
      }
    }

    const record = await attendanceModel.clockIn(employee.id);
    logger.info(`Employee ID ${employee.id} clocked in at ${record.clock_in}${activeLeave ? ' (half-day leave: ' + activeLeave.half_day_period + ')' : ''}`);
    return record;
  }

  async clockOut(userId, tenantId) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) {
      throw new NotFoundError('Employee profile not found');
    }

    const todayRecord = await attendanceModel.findTodayRecord(employee.id);
    if (!todayRecord) {
      throw new BadRequestError('Must clock in first before clocking out');
    }

    if (todayRecord.clock_out) {
      throw new BadRequestError('Already clocked out today');
    }

let clockinStartTime = '09:00';
    let clockoutThresholdTime = '14:00';

    if (employee.custom_clock_in) {
      clockinStartTime = employee.custom_clock_in;
    } else if (employee.shift) {
      clockinStartTime = employee.shift.start_time;
    } else {
      clockinStartTime = await systemSettingsModel.getSetting(`${tenantId}_clockin_start_time`) || '09:00';
    }

    if (employee.custom_clock_out) {
      clockoutThresholdTime = employee.custom_clock_out;
    } else if (employee.shift) {
      clockoutThresholdTime = employee.shift.end_time;
    } else {
      clockoutThresholdTime = await systemSettingsModel.getSetting(`${tenantId}_clockout_threshold_time`) || '14:00';
    }

const todayStr = getTodayStr();
    const activeLeave = await leaveModel.isOnLeaveToday(employee.id, todayStr);
    const isHalfDayLeave = activeLeave && activeLeave.duration_type === 'HALF_DAY';

    let effectiveThreshold = clockoutThresholdTime;

    if (isHalfDayLeave && activeLeave.half_day_period === 'SECOND_HALF') {
      
      const startTime = parseTime(clockinStartTime, { name: 'clockinStartTime' });
      const endTime = parseTime(clockoutThresholdTime, { name: 'clockoutThresholdTime' });
      if (!startTime || !endTime) {
        throw new BadRequestError('Invalid shift timing format');
      }
      const startMinutes = startTime.hours * 60 + startTime.minutes;
      const endMinutes = endTime.hours * 60 + endTime.minutes;
      const midMinutes = Math.floor(startMinutes + (endMinutes - startMinutes) / 2);
      const midH = Math.floor(midMinutes / 60);
      const midM = midMinutes % 60;
      effectiveThreshold = `${String(midH).padStart(2, '0')}:${String(midM).padStart(2, '0')}`;
    }

const thresholdTime = parseTime(effectiveThreshold, { name: 'effectiveThreshold' });
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kathmandu',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const currentTimeStr = timeFormatter.format(new Date());
    const currentTime = parseTime(currentTimeStr, { name: 'currentTime' });

    if (!thresholdTime || !currentTime) {
      throw new BadRequestError('Failed to parse time values');
    }

    if (currentTime.hours < thresholdTime.hours || (currentTime.hours === thresholdTime.hours && currentTime.minutes < thresholdTime.minutes)) {
      throw new BadRequestError(
        isHalfDayLeave && activeLeave.half_day_period === 'SECOND_HALF'
          ? `Second-half leave: you can clock out after ${effectiveThreshold} (midpoint of your shift)`
          : `Cannot clock out before threshold limit: ${effectiveThreshold}`
      );
    }

    const clockOutTime = new Date()
    const diffMs = clockOutTime - new Date(todayRecord.clock_in)
    const hoursWorked = Math.max(0, parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2)))

    const updated = await attendanceModel.clockOut(todayRecord.id, clockOutTime, hoursWorked);
    logger.info(`Employee ID ${employee.id} clocked out${isHalfDayLeave ? ' (half-day leave)' : ''}. Hours worked: ${updated.hours_worked}`);
    return updated;
  }

  async updateSettings(tenantId, body) {
    const { clockinStartTime, clockoutThresholdTime, thresholdTime, workDays } = body || {};
    const finalClockin = clockinStartTime || '09:00';
    const finalClockout = clockoutThresholdTime || thresholdTime || '14:00';

    if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(finalClockin)) {
      throw new BadRequestError('Invalid clock-in start time format. Use HH:MM.');
    }
    if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(finalClockout)) {
      throw new BadRequestError('Invalid clock-out threshold time format. Use HH:MM.');
    }

    await systemSettingsModel.setSetting(`${tenantId}_clockin_start_time`, finalClockin);
    await systemSettingsModel.setSetting(`${tenantId}_clockout_threshold_time`, finalClockout);

    let finalWorkDays = [0, 1, 2, 3, 4, 5];
    if (workDays !== undefined) {
      if (!Array.isArray(workDays) || workDays.some(d => typeof d !== 'number' || d < 0 || d > 6)) {
        throw new BadRequestError('Invalid workDays format. Must be an array of numbers between 0 and 6.');
      }
      await systemSettingsModel.setSetting(`${tenantId}_work_days`, workDays);
      finalWorkDays = workDays;
    } else {
      const saved = await systemSettingsModel.getSetting(`${tenantId}_work_days`);
      if (saved) {
        finalWorkDays = saved;
      }
    }

    logger.info(`Clock settings updated by admin (tenant ${tenantId}): clockinStartTime=${finalClockin}, clockoutThresholdTime=${finalClockout}, workDays=${JSON.stringify(finalWorkDays)}`);

    return {
      clockinStartTime: finalClockin,
      clockoutThresholdTime: finalClockout,
      thresholdTime: finalClockout,
      workDays: finalWorkDays
    };
  }

  async getAdminTodayOverview(tenantId, adminUserId = null, adminUserRole = null, date = null) {
    const todayStr = date || getTodayStr();
    let records = await attendanceModel.getTodayRecords(tenantId, todayStr);
    let allEmployees = await attendanceModel.getAllEmployeesForOverview(tenantId);

if (adminUserId && adminUserRole) {
      const userScope = await getUserScope(adminUserId, adminUserRole);
      if (userScope.scope === 'BRANCH') {
        records = records.filter(r => r.employee && r.employee.branch_id === userScope.branchId);
        allEmployees = allEmployees.filter(e => e.branch_id === userScope.branchId);
      } else if (userScope.scope === 'DEPARTMENT') {
        records = records.filter(r => r.employee && r.employee.department_id === userScope.departmentId);
        allEmployees = allEmployees.filter(e => e.department_id === userScope.departmentId);
      }
    }

    const workDays = await systemSettingsModel.getSetting(`${tenantId || 'default'}_work_days`) || [0, 1, 2, 3, 4, 5];

    const clockedInIds = new Set(records.map(r => r.employee_id));

const employeeIds = allEmployees.map(e => e.id);
    const todayLeaves = await leaveModel.getApprovedLeavesInRange(employeeIds, todayStr, todayStr);
    const onLeaveIds = new Set(todayLeaves.map(l => l.employee_id));

    const presentRecords = records
      .filter(r => r.employee)
      .map(r => ({
        employeeId: r.employee.id,
        name: r.employee.users?.name || 'Unknown',
        email: r.employee.users?.email || '',
        branch: r.employee.branch?.name || '',
        department: r.employee.department?.name || '',
        position: r.employee.position || '',
        profilePicture: r.employee.profile_picture || null,
        status: r.clock_out ? 'clocked_out' : 'clocked_in',
        clockIn: r.clock_in,
        clockOut: r.clock_out || null,
        hoursWorked: r.clock_out ? parseFloat(r.hours_worked || 0).toFixed(2) : null,
        attendanceId: r.id,
        autoClocked: r.auto_clocked_out || false
      }));

    const notClockedIn = allEmployees.filter(e => !clockedInIds.has(e.id));

    const onLeaveRecords = notClockedIn
      .filter(e => onLeaveIds.has(e.id))
      .map(e => ({
        employeeId: e.id,
        name: e.users?.name || 'Unknown',
        email: e.users?.email || '',
        branch: e.branch?.name || '',
        department: e.department?.name || '',
        position: e.position || '',
        profilePicture: e.profile_picture || null,
        status: 'on_leave',
        clockIn: null,
        clockOut: null,
        hoursWorked: null,
        attendanceId: null
      }));

    const absentRecords = [];
    for (const e of notClockedIn) {
      if (onLeaveIds.has(e.id)) continue;
      const empWorkDays = await getEmployeeWorkDays(e.id, tenantId);
      const empIsWorkDay = empWorkDays.includes(new Date(todayStr).getDay());
      absentRecords.push({
        employeeId: e.id,
        name: e.users?.name || 'Unknown',
        email: e.users?.email || '',
        branch: e.branch?.name || '',
        department: e.department?.name || '',
        position: e.position || '',
        profilePicture: e.profile_picture || null,
        status: empIsWorkDay ? 'absent' : 'off_day',
        clockIn: null,
        clockOut: null,
        hoursWorked: null,
        attendanceId: null
      });
    }

    const summary = {
      total: allEmployees.length,
      present: presentRecords.length,
      onLeave: onLeaveRecords.length,
      absent: absentRecords.filter(r => r.status === 'absent').length,
      offDay: absentRecords.filter(r => r.status === 'off_day').length,
      clockedOut: presentRecords.filter(r => r.status === 'clocked_out').length,
      stillWorking: presentRecords.filter(r => r.status === 'clocked_in').length
    };

    logger.info(
      `Admin attendance overview (tenant ${tenantId}): ` +
      `${summary.present} present, ${summary.onLeave} on leave, ${summary.absent} absent, ${summary.offDay} off-day`
    );

    return {
      date: todayStr,
      present: presentRecords,
      onLeave: onLeaveRecords,
      absent: absentRecords,
      summary,
      workDays
    };
  }

  async getAttendanceHistory(userId, userRole, tenantId, targetEmployeeId, startDate, endDate, page, limit) {
    let employeeId;
    if (userRole === 'EMPLOYEE') {
      const employee = await employeeModel.findByUserId(userId);
      if (!employee) {
        throw new NotFoundError('Employee profile not found');
      }
      employeeId = employee.id;
    } else {
      if (!targetEmployeeId) {
        throw new BadRequestError('employeeId query parameter is required for admin/HR users');
      }
      const employee = await employeeModel.findById(targetEmployeeId);
      if (!employee) {
        throw new NotFoundError('Employee not found');
      }
      
      if (tenantId && employee.tenant_id !== Number(tenantId)) {
        throw new ForbiddenError('You do not have permission to view this employee\'s attendance history');
      }

const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(userId, userRole);
      if (scope.scope === 'BRANCH' && employee.branch_id !== scope.branchId) {
        throw new ForbiddenError('You do not have permission to view attendance history for employees outside your branch');
      }
      if (scope.scope === 'DEPARTMENT' && employee.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to view attendance history for employees outside your department');
      }

      employeeId = employee.id;
    }

    const p = page ? Math.max(1, Number(page)) : 1;
    const l = limit ? Math.max(1, Number(limit)) : 10;
    const skip = (p - 1) * l;
    const take = l;

    const { records, total } = await attendanceModel.getAttendanceHistory(employeeId, startDate, endDate, skip, take);
    const totalPages = Math.ceil(total / l);

const approvedLeaves = await leaveModel.getApprovedLeavesInRange([employeeId], startDate || '1970-01-01', endDate || '2999-12-31');

    return {
      records,
      total,
      page: p,
      limit: l,
      totalPages,
      leaves: approvedLeaves.map(l => ({
        id: l.id,
        employeeId: l.employee_id,
        startDate: l.start_date ? l.start_date.toLocaleDateString('en-CA') : null,
        endDate: l.end_date ? l.end_date.toLocaleDateString('en-CA') : null,
        reason: l.reason
      }))
    };
  }

  async manualAttendance(tenantId, body, adminUserId = null) {
    const { employeeId, status, clockInTime, clockOutTime, date } = body || {};
    const targetDate = date ? new Date(date) : new Date();
    const targetDateStr = targetDate.toLocaleDateString('en-CA');

    const employee = await employeeModel.findById(employeeId);
    if (!employee) {
      throw new NotFoundError('Employee profile not found');
    }

    if (tenantId && employee.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('You do not have permission to adjust this employee\'s attendance');
    }

if (adminUserId) {
      const userModel = require('../../models/userModel');
      const adminUser = await userModel.findById(adminUserId);
      if (adminUser) {
        const userScope = await getUserScope(adminUserId, adminUser.role);
        if (userScope.scope === 'BRANCH') {
          if (employee.branch_id !== userScope.branchId) {
            throw new ScopeForbiddenError('You do not have permission to adjust attendance for employees outside your branch');
          }
        } else if (userScope.scope === 'DEPARTMENT') {
          if (employee.department_id !== userScope.departmentId) {
            throw new ScopeForbiddenError('You do not have permission to adjust attendance for employees outside your department');
          }
        } else if (userScope.scope === 'EMPLOYEE') {
          throw new ForbiddenError('Employees do not have permission to adjust attendance');
        }
      }
    }

    const targetEmp = await prisma.employees.findUnique({
      where: { id: Number(employeeId) },
      include: { users: { select: { name: true } } }
    });
    const employeeName = targetEmp?.users?.name || `Employee #${employeeId}`;
    const branchId = targetEmp?.branch_id;
    const departmentId = targetEmp?.department_id;

    if (status === 'absent') {
      await attendanceModel.deleteRecord(employeeId, targetDate);
      logger.info(`Admin manual attendance: Employee ID ${employeeId} set to ABSENT on ${targetDateStr} (record deleted)`);
      if (adminUserId) {
        await auditLogService.logAction(
          adminUserId,
          'MANUAL_ATTENDANCE_ABSENT',
          'attendance',
          null,
          { employeeId, employeeName, branchId, departmentId, date: targetDateStr }
        );
      }
      return { status: 'absent' };
    }

    if (status === 'clocked_in') {
      const inTime = clockInTime || '09:00';
      const parsedInTime = parseTime(inTime, { name: 'clockInTime' });
      if (!parsedInTime) {
        throw new BadRequestError('Invalid clock-in time format. Use HH:MM.');
      }
      const isoStr = `${targetDateStr}T${String(parsedInTime.hours).padStart(2, '0')}:${String(parsedInTime.minutes).padStart(2, '0')}:00+05:45`;
      const clockInDateTime = new Date(isoStr);

      const record = await attendanceModel.upsertRecord(employeeId, targetDate, {
        clock_in: clockInDateTime,
        clock_out: null,
        hours_worked: null
      });
      logger.info(`Admin manual attendance: Employee ID ${employeeId} set to CLOCKED_IN on ${targetDateStr} at ${clockInDateTime}`);
      if (adminUserId) {
        await auditLogService.logAction(
          adminUserId,
          'MANUAL_ATTENDANCE_CLOCKED_IN',
          'attendance',
          record.id,
          { employeeId, employeeName, branchId, departmentId, date: targetDateStr, clockInTime: inTime }
        );
      }
      return record;
    }

    if (status === 'clocked_out') {
      const inTime = clockInTime || '09:00';
      const outTime = clockOutTime || '17:00';
      const parsedInTime = parseTime(inTime, { name: 'clockInTime' });
      const parsedOutTime = parseTime(outTime, { name: 'clockOutTime' });
      if (!parsedInTime || !parsedOutTime) {
        throw new BadRequestError('Invalid time format. Use HH:MM.');
      }

      const inIsoStr = `${targetDateStr}T${String(parsedInTime.hours).padStart(2, '0')}:${String(parsedInTime.minutes).padStart(2, '0')}:00+05:45`;
      const clockInDateTime = new Date(inIsoStr);

      const outIsoStr = `${targetDateStr}T${String(parsedOutTime.hours).padStart(2, '0')}:${String(parsedOutTime.minutes).padStart(2, '0')}:00+05:45`;
      const clockOutDateTime = new Date(outIsoStr);

      if (parsedOutTime.hours < parsedInTime.hours || (parsedOutTime.hours === parsedInTime.hours && parsedOutTime.minutes < parsedInTime.minutes)) {
        clockOutDateTime.setDate(clockOutDateTime.getDate() + 1);
      }

      if (clockOutDateTime <= clockInDateTime) {
        throw new BadRequestError('Clock-out time must be after clock-in time');
      }

      const diffMs = clockOutDateTime - clockInDateTime;
      const hoursWorked = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

      const record = await attendanceModel.upsertRecord(employeeId, targetDate, {
        clock_in: clockInDateTime,
        clock_out: clockOutDateTime,
        hours_worked: hoursWorked
      });
      logger.info(`Admin manual attendance: Employee ID ${employeeId} set to CLOCKED_OUT on ${targetDateStr} (Hours: ${hoursWorked})`);
      if (adminUserId) {
        await auditLogService.logAction(
          adminUserId,
          'MANUAL_ATTENDANCE_CLOCKED_OUT',
          'attendance',
          record.id,
          { employeeId, employeeName, branchId, departmentId, date: targetDateStr, clockInTime: inTime, clockOutTime: outTime, hoursWorked }
        );
      }
      return record;
    }

    throw new BadRequestError('Invalid status specified');
  }

  async getAdminMatrix(tenantId, startDate, endDate, adminUserId = null, adminUserRole = null) {
    if (!startDate || !endDate) {
      throw new BadRequestError('startDate and endDate query parameters are required');
    }

    let allEmployees = await attendanceModel.getAllEmployeesForOverview(tenantId);

if (adminUserId && adminUserRole) {
      const userScope = await getUserScope(adminUserId, adminUserRole);
      if (userScope.scope === 'BRANCH') {
        allEmployees = allEmployees.filter(e => e.branch_id === userScope.branchId);
      } else if (userScope.scope === 'DEPARTMENT') {
        allEmployees = allEmployees.filter(e => e.department_id === userScope.departmentId);
      }
    }

    const employeeIds = allEmployees.map(e => e.id);

const attendanceRecords = await attendanceModel.getRecordsInRange(employeeIds, startDate, endDate);

const approvedLeaves = await leaveModel.getApprovedLeavesInRange(employeeIds, startDate, endDate);

const workDays = await systemSettingsModel.getSetting(`${tenantId || 'default'}_work_days`) || [0, 1, 2, 3, 4, 5];

    return {
      employees: await Promise.all(allEmployees.map(async e => ({
        id: e.id,
        name: e.users?.name || 'Unknown',
        email: e.users?.email || '',
        department: e.department?.name || '',
        branch: e.branch?.name || '',
        position: e.position,
        joinDate: e.join_date,
        profilePicture: e.profile_picture || null,
        workDays: await getEmployeeWorkDays(e.id, tenantId)
      }))),
      attendance: attendanceRecords.map(r => ({
        id: r.id,
        employeeId: r.employee_id,
        clockIn: r.clock_in,
        clockOut: r.clock_out,
        date: r.date ? r.date.toISOString().slice(0, 10) : null,
        hoursWorked: r.hours_worked ? parseFloat(r.hours_worked).toFixed(2) : null
      })),
      leaves: approvedLeaves.map(l => ({
        id: l.id,
        employeeId: l.employee_id,
        startDate: l.start_date ? l.start_date.toLocaleDateString('en-CA') : null,
        endDate: l.end_date ? l.end_date.toLocaleDateString('en-CA') : null,
        reason: l.reason
      })),
      workDays
    };
  }

  async getAttendanceSummary(tenantId, filters, adminUserId, adminUserRole) {
    const { start_date, end_date, branch_id, department_id } = filters || {};

    if (!start_date || !end_date) {
      throw new BadRequestError('start_date and end_date are required');
    }

    const todayStr = getTodayStr();
    const startDate = new Date(start_date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(end_date);
    endDate.setHours(23, 59, 59, 999);

let allEmployees = await prisma.employees.findMany({
      where: { tenant_id: Number(tenantId), is_active: true },
      include: {
        users: { select: { name: true, email: true } },
        branch: { select: { name: true } },
        department: { select: { name: true } }
      }
    });

const scope = await getUserScope(adminUserId, adminUserRole);
    if (scope.scope === 'BRANCH') {
      allEmployees = allEmployees.filter(e => e.branch_id === scope.branchId);
    } else if (scope.scope === 'DEPARTMENT') {
      allEmployees = allEmployees.filter(e => e.department_id === scope.departmentId);
    }

if (branch_id) {
      allEmployees = allEmployees.filter(e => e.branch_id === Number(branch_id));
    }
    if (department_id) {
      allEmployees = allEmployees.filter(e => e.department_id === Number(department_id));
    }

    const employeeIds = allEmployees.map(e => e.id);

const attendanceRecords = await prisma.attendance.findMany({
      where: {
        employee_id: { in: employeeIds },
        date: { gte: startDate, lte: endDate }
      }
    });

const attendanceMap = {};
    for (const r of attendanceRecords) {
      const dateStr = r.date ? r.date.toISOString().slice(0, 10) : null;
      if (!dateStr) continue;
      if (!attendanceMap[r.employee_id]) attendanceMap[r.employee_id] = {};
      attendanceMap[r.employee_id][dateStr] = r;
    }

const approvedLeaves = await prisma.leave_requests.findMany({
      where: {
        employee_id: { in: employeeIds },
        status: 'APPROVED',
        start_date: { lte: endDate },
        end_date: { gte: startDate }
      },
      include: {
        leave_type: true
      }
    });

const leavesMap = {};
    for (const l of approvedLeaves) {
      if (!leavesMap[l.employee_id]) leavesMap[l.employee_id] = [];
      leavesMap[l.employee_id].push(l);
    }

const publicHolidays = await prisma.public_holidays.findMany({
      where: {
        tenant_id: Number(tenantId),
        is_deleted: false,
        date: { gte: startDate, lte: endDate }
      }
    });
    const holidayDates = new Set(publicHolidays.map(h => h.date.toISOString().slice(0, 10)));

const workDays = await systemSettingsModel.getSetting(`${tenantId || 'default'}_work_days`) || [0, 1, 2, 3, 4, 5];

const datesInRange = [];
    let current = new Date(startDate);
    while (current <= endDate) {
      datesInRange.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

const report = await Promise.all(allEmployees.map(async emp => {
      let presentDays = 0;
      let absentDays = 0;
      let leaveDays = 0;
      let unpaidLeaveDays = 0;
      const days = {};

      const empAttendance = attendanceMap[emp.id] || {};
      const empLeaves = leavesMap[emp.id] || [];
      const empWorkDays = await getEmployeeWorkDays(emp.id, tenantId);

      const empGroupMemberships = prisma.employee_group_members
        ? await prisma.employee_group_members.findMany({
            where: { employee_id: Number(emp.id) },
            select: { group_id: true }
          })
        : [];
      const empGroupIds = new Set(empGroupMemberships.map(m => m.group_id));
      const empHolidays = publicHolidays.filter(h => h.group_id === null || h.group_id === undefined || empGroupIds.has(h.group_id));
      const empHolidayDates = new Set(empHolidays.map(h => h.date.toISOString().slice(0, 10)));

      for (const d of datesInRange) {
        
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;

        const isSaturday = d.getDay() === 6; 
        const isWeekend = !empWorkDays.includes(d.getDay());
        const isHoliday = empHolidayDates.has(dateStr);

        const hasWorked = !!empAttendance[dateStr];

        if (hasWorked || isSaturday) {
          presentDays += 1;
          days[dateStr] = isSaturday ? 'S' : 'P';
          continue;
        }

        if (isWeekend || isHoliday) {
          days[dateStr] = 'W'; 
          continue;
        }

const activeLeave = empLeaves.find(l => {
          const startStr = l.start_date instanceof Date ? l.start_date.toISOString().slice(0, 10) : String(l.start_date).slice(0, 10);
          const endStr = l.end_date instanceof Date ? l.end_date.toISOString().slice(0, 10) : String(l.end_date).slice(0, 10);
          return dateStr >= startStr && dateStr <= endStr;
        });

        if (activeLeave) {
          const leaveWeight = activeLeave.duration_type === 'HALF_DAY' ? 0.5 : 1.0;
          leaveDays += leaveWeight;
          days[dateStr] = 'L'; 
          if (activeLeave.leave_type) {
            if (activeLeave.leave_type.paid_type === 'NONE' || !activeLeave.leave_type.is_paid) {
              unpaidLeaveDays += leaveWeight;
            } else if (activeLeave.leave_type.paid_type === 'HALF') {
              unpaidLeaveDays += leaveWeight * 0.5;
            }
          }
          if (activeLeave.duration_type === 'HALF_DAY') {
            if (dateStr <= todayStr) {
              absentDays += 0.5;
            }
          }
        } else {
          if (dateStr > todayStr) {
            days[dateStr] = ''; 
          } else {
            absentDays += 1.0;
            days[dateStr] = 'A'; 
          }
        }
      }

      return {
        employeeId: emp.id,
        name: emp.users?.name || 'Unknown',
        email: emp.users?.email || '',
        department: emp.department?.name || '—',
        branch: emp.branch?.name || '—',
        position: emp.position || '—',
        presentDays,
        absentDays,
        leaveDays,
        unpaidLeaveDays,
        days
      };
    }));

const dateStrings = datesInRange.map(d => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    });

    return {
      dates: dateStrings,
      report
    };
  }
}

module.exports = new AttendanceServiceImpl();
