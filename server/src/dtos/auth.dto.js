const { z } = require('zod');

const loginDto = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

const registerDto = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  company_name: z.string().min(1, 'Company Name is required'),
  pan_number: z.string().regex(/^\d{9}$/, 'PAN Number must be exactly 9 digits'),
  address: z.string().min(1, 'Address is required'),
  location: z.string().min(1, 'Location is required'),
  ward_registration_number: z.string().min(1, 'Ward Registration Number is required'),
  branches: z.array(
    z.object({
      name: z.string().min(1, 'Branch Name is required'),
      ward_registration_number: z.string().min(1, 'Branch Ward Registration Number is required'),
      departments: z.array(z.string().min(1, 'Department Name cannot be empty'))
    })
  ).optional()
});

const authResponseDto = (user, resolvedRole = null) => ({
  user: {
    id: user.id,
    name: user.name,
    email: user.email,
    role: resolvedRole || user.user_branch_roles?.[0]?.role || user.role,
    date_format: user.date_format || 'AD'
  }
});

const mfaVerifyDto = z.object({
  code: z.string().length(6, 'Verification code must be exactly 6 digits')
});

const mfaDisableDto = z.object({
  code: z.string().length(6, 'Verification code must be exactly 6 digits').optional(),
  password: z.string().min(1, 'Password is required')
});

const loginMfaDto = z.object({
  temp_token: z.string().min(1, 'Temporary token is required'),
  code: z.string().length(6, 'Verification code must be exactly 6 digits')
});

const verifyOtpDto = z.object({
  email: z.string().email('Invalid email address'),
  otp: z.string().length(6, 'Verification code must be exactly 6 digits')
});

module.exports = {
  loginDto,
  registerDto,
  authResponseDto,
  mfaVerifyDto,
  mfaDisableDto,
  loginMfaDto,
  verifyOtpDto
};
