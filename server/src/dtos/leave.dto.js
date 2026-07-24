const { z } = require('zod');

const applyLeaveDto = z.object({
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  reason: z.string().min(1, 'Reason is required').max(1000),
  leave_type_id: z.number().optional().nullable(),
  handover_to_employee_id: z.number().optional().nullable(),
  handover_notes: z.string().max(500).optional().nullable(),
  duration_type: z.enum(['FULL_DAY', 'HALF_DAY']).optional(),
  half_day_period: z.enum(['FIRST_HALF', 'SECOND_HALF']).optional().nullable()
});

const leaveTypeDto = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(300).optional().nullable(),
  is_paid: z.boolean().optional(),
  paid_type: z.enum(['FULL', 'HALF', 'NONE']).optional()
});

const leaveGroupDto = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(300).optional().nullable(),
  work_days: z.array(z.number()).optional().nullable()
});

const addGroupMembersDto = z.object({
  employee_ids: z.array(z.number()).min(1, 'At least one employee ID required')
});

const allocateBalanceDto = z.object({
  employee_id: z.number(),
  leave_type_id: z.number(),
  year: z.number().int().min(2000).max(2100),
  total_allocated: z.number().int().min(0).max(365)
});

const allocateGroupBalanceDto = z.object({
  group_id: z.number(),
  leave_type_id: z.number(),
  year: z.number().int().min(2000).max(2100),
  total_allocated: z.number().int().min(0).max(365)
});

const publicHolidayDto = z.object({
  name: z.string().min(1).max(150),
  date: z.string().min(1, 'Date is required')
});

const instantEmployeeLeaveDto = z.object({
  employee_id: z.number(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  leave_type_id: z.number(),
  reason: z.string().min(1, 'Reason is required').max(1000),
  duration_type: z.enum(['FULL_DAY', 'HALF_DAY']).optional(),
  half_day_period: z.enum(['FIRST_HALF', 'SECOND_HALF']).optional().nullable()
});

const instantGroupLeaveDto = z.object({
  group_id: z.number(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  leave_type_id: z.number(),
  reason: z.string().min(1, 'Reason is required').max(1000),
  duration_type: z.enum(['FULL_DAY', 'HALF_DAY']).optional(),
  half_day_period: z.enum(['FIRST_HALF', 'SECOND_HALF']).optional().nullable()
});

const reviewLeaveDto = z.object({
  action: z.enum(['approve', 'reject']),
  note: z.string().max(500).optional().nullable()
});

const leaveTypeResponseDto = (t) => ({
  id: t.id,
  name: t.name,
  description: t.description,
  is_paid: t.is_paid,
  paid_type: t.paid_type || 'FULL',
  allow_encashment: t.allow_encashment ?? (t.year_end_policy === 'ENCASH' || (t.max_encash_days || 0) > 0),
  tenant_id: t.tenant_id,
  year_end_policy: t.year_end_policy || 'LAPSE',
  max_carry_forward: t.max_carry_forward || 0,
  max_encash_days: t.max_encash_days || 0,
  encash_min_balance: t.encash_min_balance || 0
});

const leaveGroupResponseDto = (g) => ({
  id: g.id,
  name: g.name,
  description: g.description,
  created_by: g.created_by,
  creator_name: g.creator?.name || null,
  member_count: g.members?.length ?? 0,
  work_days: g.work_days ?? null,
  members: (g.members || []).map(m => ({
    id: m.employee_id,
    name: m.employee?.users?.name || '',
    department: m.employee?.department?.name || '',
    added_at: m.added_at
  }))
});

const leaveBalanceResponseDto = (b) => ({
  id: b.id,
  employee_id: b.employee_id,
  employee_name: b.employee?.users?.name || null,
  department: b.employee?.department?.name || null,
  branch: b.employee?.branch?.name || null,
  leave_type_id: b.leave_type_id,
  leave_type_name: b.leave_type?.name || null,
  year: b.year,
  total_allocated: b.total_allocated,
  used: b.used,
  remaining: Number(b.total_allocated) - Number(b.used)
});

const publicHolidayResponseDto = (h) => ({
  id: h.id,
  name: h.name,
  date: h.date,
  tenant_id: h.tenant_id
});

const leaveRequestResponseDto = (l) => ({
  id: l.id,
  employee_id: l.employee_id,
  employee_name: l.employee?.users?.name || '',
  department: l.employee?.department?.name || '',
  branch: l.employee?.branch?.name || '',
  leave_type_id: l.leave_type_id,
  leave_type_name: l.leave_type?.name || null,
  is_paid: l.leave_type?.is_paid ?? true,
  paid_type: l.leave_type?.paid_type ?? 'FULL',
  start_date: l.start_date,
  end_date: l.end_date,
  duration_type: l.duration_type || 'FULL_DAY',
  half_day_period: l.half_day_period || null,
  days_requested: l.days_requested,
  reason: l.reason,
  is_extra: l.is_extra,
  handover_to: l.handover_employee?.users?.name || null,
  handover_notes: l.handover_notes,
  
  dept_head_status: l.dept_head_status,
  dept_head_name: l.dept_head?.name || null,
  dept_head_reviewed_at: l.dept_head_reviewed_at,
  dept_head_note: l.dept_head_note,
  
  hr_status: l.hr_status,
  hr_reviewer_name: l.hr_reviewer?.name || null,
  hr_reviewed_at: l.hr_reviewed_at,
  hr_note: l.hr_note,
  
  status: l.status,
  applied_at: l.applied_at,
  cancelled_at: l.cancelled_at
});

module.exports = {
  applyLeaveDto,
  leaveTypeDto,
  leaveGroupDto,
  addGroupMembersDto,
  allocateBalanceDto,
  allocateGroupBalanceDto,
  publicHolidayDto,
  reviewLeaveDto,
  instantEmployeeLeaveDto,
  instantGroupLeaveDto,
  leaveTypeResponseDto,
  leaveGroupResponseDto,
  leaveBalanceResponseDto,
  publicHolidayResponseDto,
  leaveRequestResponseDto
};
