const { z } = require('zod');

const updateAttendanceSettingsDto = z.object({
  clockinStartTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid clock-in start time format. Use HH:MM.'
  }).optional(),
  clockoutThresholdTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid clock-out threshold time format. Use HH:MM.'
  }).optional(),
  thresholdTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid threshold time format. Use HH:MM.'
  }).optional(),
  workDays: z.array(z.number().min(0).max(6)).optional()
});

const manualAttendanceDto = z.object({
  employeeId: z.number().int().positive(),
  status: z.enum(['clocked_in', 'clocked_out', 'absent']),
  clockInTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid clock-in time format. Use HH:MM.'
  }).optional().nullable(),
  clockOutTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid clock-out time format. Use HH:MM.'
  }).optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Invalid date format. Use YYYY-MM-DD.'
  }).optional().nullable()
});

const attendanceRecordResponseDto = (record) => ({
  employeeId: record.employeeId,
  name: record.name,
  email: record.email,
  branch: record.branch,
  department: record.department,
  position: record.position,
  profilePicture: record.profilePicture,
  status: record.status,
  clockIn: record.clockIn,
  clockOut: record.clockOut,
  hoursWorked: record.hoursWorked,
  attendanceId: record.attendanceId,
  autoClocked: record.autoClocked || false
});

const attendanceOverviewResponseDto = (data) => ({
  date: data.date,
  present: data.present.map(attendanceRecordResponseDto),
  absent: data.absent.map(attendanceRecordResponseDto),
  summary: {
    total: data.summary.total,
    present: data.summary.present,
    absent: data.summary.absent,
    clockedOut: data.summary.clockedOut,
    stillWorking: data.summary.stillWorking
  }
});

const attendanceHistoryRecordDto = (record) => ({
  id: record.id,
  employeeId: record.employee_id,
  clockIn: record.clock_in,
  clockOut: record.clock_out,
  date: record.date ? record.date.toLocaleDateString('en-CA') : null,
  hoursWorked: record.hours_worked ? parseFloat(record.hours_worked).toFixed(2) : null,
  autoClocked: record.auto_clocked_out || false
});

module.exports = {
  updateAttendanceSettingsDto,
  manualAttendanceDto,
  attendanceRecordResponseDto,
  attendanceOverviewResponseDto,
  attendanceHistoryRecordDto
};
