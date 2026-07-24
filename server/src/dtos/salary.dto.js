const { z } = require('zod');

const createSalaryDto = z.object({
  employee_id: z.number({ required_error: 'Employee ID is required' }),
  month: z.number().min(1).max(12),
  year: z.number().min(2000),
  amount: z.number().min(0),
  tax_amount: z.number().min(0).optional().default(0),
  deductions_amount: z.number().min(0).optional().default(0),
  net_amount: z.number().min(0).optional(),
  notes: z.string().optional(),
  status: z.enum(['PENDING', 'PAID']).default('PENDING')
});

const updateSalaryDto = z.object({
  month: z.number().min(1).max(12).optional(),
  year: z.number().min(2000).optional(),
  amount: z.number().min(0).optional(),
  tax_amount: z.number().min(0).optional(),
  deductions_amount: z.number().min(0).optional(),
  net_amount: z.number().min(0).optional(),
  notes: z.string().optional()
});

const updateSalaryStatusDto = z.object({
  status: z.enum(['PENDING', 'PAID'])
});

const salaryResponseDto = (salary) => ({
  id: salary.id,
  employee_id: salary.employee_id,
  month: salary.month,
  year: salary.year,
  amount: salary.amount,
  tax_amount: salary.tax_amount,
  deductions_amount: salary.deductions_amount,
  net_amount: salary.net_amount,
  status: salary.status,
  payment_date: salary.payment_date,
  notes: salary.notes,

first_name: salary.first_name,
  last_name: salary.last_name,
  department: salary.department,
  position: salary.position
});

module.exports = {
  createSalaryDto,
  updateSalaryDto,
  updateSalaryStatusDto,
  salaryResponseDto
};
