const { z } = require('zod');

const assignEmployeeAllowanceDto = z.object({
  allowance_type_id: z.number({ required_error: 'Allowance type is required' }),
  amount: z.number({ required_error: 'Amount is required' }).nonnegative('Amount must be non-negative'),
  is_active: z.boolean().optional().default(true),
  is_recurring: z.boolean().optional().default(true),
});

const updateEmployeeAllowanceDto = z.object({
  amount: z.number().nonnegative('Amount must be non-negative').optional(),
  is_active: z.boolean().optional(),
  is_recurring: z.boolean().optional(),
});

module.exports = { assignEmployeeAllowanceDto, updateEmployeeAllowanceDto };
