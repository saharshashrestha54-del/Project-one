const { z } = require('zod');

const createAllowanceTypeDto = z.object({
  name: z.string().min(1, 'Allowance name is required').max(100),
  description: z.string().optional().nullable().or(z.literal('')),
  is_taxable: z.boolean().optional().default(true),
  is_percentage: z.boolean().optional().default(false),
});

const updateAllowanceTypeDto = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional().nullable().or(z.literal('')),
  is_taxable: z.boolean().optional(),
  is_percentage: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

module.exports = { createAllowanceTypeDto, updateAllowanceTypeDto };
