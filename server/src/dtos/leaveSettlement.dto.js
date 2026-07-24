const { z } = require('zod');

const createSettlementDto = z.object({
  employee_id: z.number().int(),
  leave_type_id: z.number().int(),
  fiscal_year: z.string().min(4, 'Fiscal year is required (e.g. "2082/83" or "2025")'),
  month: z.string().optional().default('YEARLY'),
  action: z.enum(['LAPSE', 'CARRY_FORWARD', 'ENCASH']),
  encash_days: z.number().min(0).optional(),
  carry_forward_days: z.number().min(0).optional()
});

const processSettlementsDto = z.object({
  fiscal_year: z.string().min(4, 'Fiscal year is required'),
  month: z.string().optional()
});

const updateLeaveTypePolicyDto = z.object({
  year_end_policy: z.enum(['LAPSE', 'CARRY_FORWARD', 'ENCASH']),
  allow_encashment: z.boolean().optional(),
  max_carry_forward: z.number().int().min(0).max(365).optional(),
  max_encash_days: z.number().int().min(0).max(365).optional(),
  encash_min_balance: z.number().int().min(0).max(365).optional()
});

const settlementResponseDto = (s) => ({
  id: s.id,
  tenant_id: s.tenant_id,
  employee_id: s.employee_id,
  employee_name: s.employee?.users?.name || null,
  department: s.employee?.department?.name || null,
  branch: s.employee?.branch?.name || null,
  leave_type_id: s.leave_type_id,
  leave_type_name: s.leave_type?.name || null,
  fiscal_year: s.fiscal_year,
  month: s.month,
  total_allocated: Number(s.total_allocated),
  total_used: Number(s.total_used),
  remaining_balance: Number(s.remaining_balance),
  action: s.action,
  encash_days: Number(s.encash_days || 0),
  carry_forward_days: Number(s.carry_forward_days || 0),
  lapsed_days: Number(s.lapsed_days || 0),
  encash_amount: Number(s.encash_amount || 0),
  encash_rate_per_day: Number(s.encash_rate_per_day || 0),
  status: s.status,
  submitted_by: s.submitted_by,
  submitter_name: s.submitter?.name || null,
  approved_by: s.approved_by,
  approver_name: s.approver?.name || null,
  admin_note: s.admin_note,
  submitted_at: s.submitted_at,
  processed_at: s.processed_at,
  created_at: s.created_at
});

module.exports = {
  createSettlementDto,
  processSettlementsDto,
  updateLeaveTypePolicyDto,
  settlementResponseDto
};
