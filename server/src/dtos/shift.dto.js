const { z } = require('zod');

const createShiftDto = z.object({
  name: z.string().min(1, 'Shift name is required'),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Start time must be in HH:MM format'),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'End time must be in HH:MM format')
});

const updateShiftDto = z.object({
  name: z.string().min(1, 'Shift name is required').optional(),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Start time must be in HH:MM format').optional(),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'End time must be in HH:MM format').optional()
});

const shiftResponseDto = (shift) => ({
  id: shift.id,
  name: shift.name,
  start_time: shift.start_time,
  end_time: shift.end_time,
  employee_count: shift._count?.employees || 0
});

module.exports = {
  createShiftDto,
  updateShiftDto,
  shiftResponseDto
};
