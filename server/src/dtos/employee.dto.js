const { z } = require('zod');

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_DOC_TYPES   = [...ALLOWED_IMAGE_TYPES, 'application/pdf'];

const MAX_IMAGE_BYTES = 5  * 1024 * 1024; 
const MAX_DOC_BYTES   = 10 * 1024 * 1024; 

const makeBase64Validator = (allowedMime, maxBytes, label) =>
  z.string()
    .optional()
    .nullable()
    .superRefine((val, ctx) => {
      
      if (!val) return;
      
      if (!val.startsWith('data:')) return;

const match = val.match(/^data:([^;]+);base64,(.+)$/s);
      if (!match) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label}: Invalid data URI format. Expected data:<type>;base64,<data>.`
        });
        return;
      }

      const [, mimeType, base64Data] = match;

if (!allowedMime.includes(mimeType.toLowerCase())) {
        const allowed = allowedMime.join(', ');
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label}: File type '${mimeType}' is not allowed. Accepted types: ${allowed}.`
        });
        return;
      }

const estimatedBytes = Math.ceil(base64Data.length * 0.75);
      if (estimatedBytes > maxBytes) {
        const maxMB = (maxBytes / (1024 * 1024)).toFixed(0);
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label}: File size exceeds the ${maxMB} MB limit.`
        });
      }
    });

const base64ImageField = (label) => makeBase64Validator(ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, label);

const base64DocField = (label) => makeBase64Validator(ALLOWED_DOC_TYPES, MAX_DOC_BYTES, label);

const createEmployeeDto = z.object({
  name: z.string().min(1, 'Login name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  department_id: z.number({ required_error: 'Department ID is required' }),
  branch_id: z.number({ required_error: 'Branch ID is required' }),
  tenant_id: z.number().optional().nullable(),
  position: z.string().min(1, 'Position is required'),
  basic_salary: z.number().min(0, 'Basic salary must be a positive number'),
  bank_account: z.string().optional().nullable(),
  bank_name: z.string().optional().nullable(),
  join_date: z.string().min(1, 'Join date is required'),
  date_of_birth: z.string().optional().nullable().or(z.literal('')),
  contract_type: z.string().min(1, 'Contract type is required'),
  contract_document: z.string().optional().nullable(),
  qualification_document: z.string().optional().nullable(),
  shift_id: z.number().optional().nullable(),
  custom_clock_in: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format. Use HH:MM.').optional().nullable().or(z.literal('')),
  custom_clock_out: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format. Use HH:MM.').optional().nullable().or(z.literal('')),
  ssf_number: z.string().optional().nullable().or(z.literal('')),
  voluntary_pf: z.boolean().optional(),
  cit_number: z.string().optional().nullable().or(z.literal('')),
  pan_number: z.string().optional().nullable().or(z.literal('')),
  cit_contribution_amount: z.union([z.number(), z.string().transform(Number)]).optional().default(0),
  role: z.enum(['EMPLOYEE', 'HR', 'DEPARTMENT_HEAD', 'ADMIN']).optional()
});

const updateEmployeeDto = z.object({
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  phone: z.string().optional().nullable(),
  branch_id: z.number().optional().nullable(),
  department_id: z.number().optional().nullable(),
  department: z.string().optional().nullable(),
  position: z.string().optional(),
  basic_salary: z.union([z.number(), z.string().transform(Number)]).optional(),
  bank_account: z.string().optional().nullable(),
  bank_name: z.string().optional().nullable(),
  ssf_number: z.string().optional().nullable().or(z.literal('')),
  voluntary_pf: z.boolean().optional(),
  cit_number: z.string().optional().nullable().or(z.literal('')),
  pan_number: z.string().optional().nullable().or(z.literal('')),
  cit_contribution_amount: z.union([z.number(), z.string().transform(Number)]).optional().nullable(),
  personal_email: z.string().email('Invalid personal email').optional().nullable().or(z.literal('')),
  personal_phone: z.string().optional().nullable(),
  nid_image: base64ImageField('NID Image'),
  nagrikta_image: base64ImageField('Nagarikta Image'),
  pan_image: base64ImageField('PAN Image'),
  driver_license_image: base64ImageField('Driver License Image'),
  passport_image: base64ImageField('Passport Image'),
  profile_picture: base64ImageField('Profile Picture'),
  emergency_contact_name: z.string().optional().nullable(),
  emergency_contact_phone: z.string().optional().nullable(),
  emergency_contact_relation: z.string().optional().nullable(),
  contract_type: z.string().min(1, 'Contract type cannot be empty').optional(),
  contract_document: base64DocField('Contract Document'),
  qualification_certificate: z.string().optional().nullable(),
  qualification_document: base64DocField('Qualification Document'),
  shift_id: z.number().optional().nullable(),
  custom_clock_in: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format. Use HH:MM.').optional().nullable().or(z.literal('')),
  custom_clock_out: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format. Use HH:MM.').optional().nullable().or(z.literal('')),
  date_of_birth: z.string().optional().nullable().or(z.literal('')),
  role: z.enum(['EMPLOYEE', 'HR', 'DEPARTMENT_HEAD', 'ADMIN']).optional(),
  salary_increment_reason: z.string().optional().nullable(),
  salary_increment_notes: z.string().optional().nullable()
});

const updateMyProfileDto = z.object({
  first_name: z.string().min(1, 'First name is required').optional(),
  last_name: z.string().optional().or(z.literal('')),
  phone: z.string().optional(),
  bank_account: z.string().optional(),
  bank_name: z.string().optional(),
  voluntary_pf: z.boolean().optional(),
  personal_email: z.string().email('Invalid personal email').optional().or(z.literal('')),
  personal_phone: z.string().optional(),
  nid_image: base64ImageField('NID Image'),
  nagrikta_image: base64ImageField('Nagarikta Image'),
  pan_image: base64ImageField('PAN Image'),
  driver_license_image: base64ImageField('Driver License Image'),
  passport_image: base64ImageField('Passport Image'),
  profile_picture: base64ImageField('Profile Picture'),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  emergency_contact_relation: z.string().optional(),
  qualification_certificate: z.string().optional(),
  qualification_document: base64DocField('Qualification Document'),
  date_of_birth: z.string().optional().nullable().or(z.literal(''))
});

const terminateEmployeeDto = z.object({
  reason: z.string().optional(),
  termination_date: z.string().optional().nullable().or(z.literal(''))
});

const employeeResponseDto = (employee) => ({
  id: employee.id,
  user_id: employee.user_id,
  first_name: employee.first_name,
  last_name: employee.last_name,
  email: employee.email,
  phone: employee.phone,
  branch_id: employee.branch_id,
  branch: employee.branch,
  department_id: employee.department_id,
  department: employee.department,
  position: employee.position,
  basic_salary: employee.basic_salary,
  is_active: employee.is_active,
  join_date: employee.join_date,
  bank_account: employee.bank_account,
  bank_name: employee.bank_name,
  ssf_number: employee.ssf_number,
  voluntary_pf: Boolean(employee.voluntary_pf),
  cit_number: employee.cit_number,
  pan_number: employee.pan_number,
  cit_contribution_amount: employee.cit_contribution_amount ? Number(employee.cit_contribution_amount) : 0,
  personal_email: employee.personal_email,
  personal_phone: employee.personal_phone,
  nid_image: employee.nid_image,
  nagrikta_image: employee.nagrikta_image,
  pan_image: employee.pan_image,
  driver_license_image: employee.driver_license_image,
  passport_image: employee.passport_image,
  profile_picture: employee.profile_picture,
  emergency_contact_name: employee.emergency_contact_name,
  emergency_contact_phone: employee.emergency_contact_phone,
  emergency_contact_relation: employee.emergency_contact_relation,
  contract_type: employee.contract_type,
  contract_document: employee.contract_document,
  qualification_certificate: employee.qualification_certificate,
  qualification_document: employee.qualification_document,
  shift_id: employee.shift_id,
  custom_clock_in: employee.custom_clock_in,
  custom_clock_out: employee.custom_clock_out,
  date_of_birth: employee.date_of_birth,
  shift: employee.shift ? { id: employee.shift.id, name: employee.shift.name, start_time: employee.shift.start_time, end_time: employee.shift.end_time } : null
});

const assignShiftGroupDto = z.object({
  group_id: z.number({ required_error: 'group_id is required', invalid_type_error: 'group_id must be a number' }),
  shift_id: z.number().nullable().optional(),
  confirm_overwrite: z.boolean().optional().default(false)
});

module.exports = {
  createEmployeeDto,
  updateEmployeeDto,
  updateMyProfileDto,
  terminateEmployeeDto,
  employeeResponseDto,
  assignShiftGroupDto
};
