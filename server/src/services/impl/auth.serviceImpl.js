const bcrypt = require('bcryptjs');
const { randomInt } = require('crypto');
const jwt = require('jsonwebtoken');
const userModel = require('../../models/userModel');
const logger = require('../../utils/logger');
const BadRequestError = require('../../exceptions/BadRequestError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const UnauthorizedError = require('../../exceptions/UnauthorizedError');
const {
  validatePassword,
  isPasswordExpired
} = require('../../config/passwordUtils');

const { generateFingerprint } = require('../../utils/fingerprint');

const AuthService = require('../auth.service');
const emailService = require('../emailService');

class AuthServiceImpl extends AuthService {
  async initiateRegistration(input) {
    const { email, password } = input;

    const validation = validatePassword(password, email);
    if (!validation.valid) {
      throw new BadRequestError(validation.message);
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw new BadRequestError('User already exists');
    }

    const prisma = require('../../lib/prisma');

const hashedPassword = await bcrypt.hash(password, 10);
    const securedInput = { ...input, password: hashedPassword };

const otp = randomInt(100000, 1000000).toString();
    
    const hashedOtp = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); 

await prisma.registration_otps.upsert({
      where: { email },
      update: {
        otp: hashedOtp,
        expires_at: expiresAt,
        data: securedInput,
        attempts: 0 
      },
      create: {
        email,
        otp: hashedOtp,
        expires_at: expiresAt,
        data: securedInput,
        attempts: 0
      }
    });

try {
      await emailService.sendOtpEmail(email, otp);
    } catch (err) {
      logger.error(`Error sending registration OTP email to ${email}: ${err.message}`);
      throw new BadRequestError(`Failed to send verification OTP email: ${err.message}`);
    }

    return { success: true, message: 'Verification OTP sent to your email.' };
  }

  async verifyRegistration(email, otp, context = {}) {
    const prisma = require('../../lib/prisma');

const record = await prisma.registration_otps.findUnique({
      where: { email }
    });

    if (!record) {
      throw new BadRequestError('Invalid or expired verification session.');
    }

if (record.attempts >= 5) {
      await prisma.registration_otps.delete({ where: { email } }).catch(() => {});
      throw new BadRequestError('Too many failed verification attempts. Please register again.');
    }

if (record.expires_at < new Date()) {
      await prisma.registration_otps.delete({ where: { email } }).catch(() => {});
      throw new BadRequestError('Verification code has expired. Please register again.');
    }

const isValidOtp = await bcrypt.compare(otp, record.otp);
    if (!isValidOtp) {
      
      await prisma.registration_otps.update({
        where: { email },
        data: { attempts: { increment: 1 } }
      });

      const attemptsLeft = 5 - (record.attempts + 1);
      if (attemptsLeft <= 0) {
        await prisma.registration_otps.delete({ where: { email } }).catch(() => {});
        throw new BadRequestError('Too many failed verification attempts. Please register again.');
      }

      throw new BadRequestError(`Invalid verification code. ${attemptsLeft} attempts remaining.`);
    }

const input = record.data;
    const { name, password: hashedPassword, company_name, pan_number, address, location, ward_registration_number, branches = [] } = input;

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw new BadRequestError('User already exists');
    }

    const result = await prisma.$transaction(async (tx) => {
      
      const tenant = await tx.tenants.create({
        data: { 
          name: company_name,
          pan_number,
          address,
          location,
          ward_registration_number
        }
      });

for (const br of branches) {
        const branch = await tx.branches.create({
          data: {
            tenant_id: tenant.id,
            name: br.name,
            ward_registration_number: br.ward_registration_number
          }
        });

        for (const deptName of br.departments) {
          await tx.departments.create({
            data: {
              branch_id: branch.id,
              name: deptName
            }
          });
        }
      }

const user = await tx.users.create({
        data: {
          tenant_id: tenant.id,
          name,
          email,
          password: hashedPassword,
          role: 'ADMIN',
          password_history: {
            set: [hashedPassword]
          }
        }
      });

      return { user };
    });

    const user = result.user;

await prisma.registration_otps.delete({ where: { email } }).catch(() => {});

emailService.sendWelcomeEmail(user.email, user.name).catch(err => {
      logger.error(`Error sending welcome email in background: ${err.message}`);
    });

    const fp = generateFingerprint(context.userAgent, context.ip);
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, tenant_id: user.tenant_id, tv: user.token_version ?? 0, fp },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, tv: user.token_version ?? 0, rt: true },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return { user, token, refreshToken };
  }

  async register(input, context = {}) {
    const { name, email, password, company_name, pan_number, address, location, ward_registration_number, branches = [] } = input;
    
    const validation = validatePassword(password, email);
    if (!validation.valid) {
      throw new BadRequestError(validation.message);
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw new BadRequestError('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const prisma = require('../../lib/prisma');

    const result = await prisma.$transaction(async (tx) => {
      
      const tenant = await tx.tenants.create({
        data: { 
          name: company_name,
          pan_number,
          address,
          location,
          ward_registration_number
        }
      });

for (const br of branches) {
        const branch = await tx.branches.create({
          data: {
            tenant_id: tenant.id,
            name: br.name,
            ward_registration_number: br.ward_registration_number
          }
        });

        for (const deptName of br.departments) {
          await tx.departments.create({
            data: {
              branch_id: branch.id,
              name: deptName
            }
          });
        }
      }

const user = await tx.users.create({
        data: {
          tenant_id: tenant.id,
          name,
          email,
          password: hashedPassword,
          role: 'ADMIN',
          password_history: {
            set: [hashedPassword]
          }
        }
      });

      return { user };
    });

    const user = result.user;

emailService.sendWelcomeEmail(user.email, user.name).catch(err => {
      logger.error(`Error sending welcome email in background: ${err.message}`);
    });

    const fp = generateFingerprint(context.userAgent, context.ip);
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, tenant_id: user.tenant_id, tv: user.token_version ?? 0, fp },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, tv: user.token_version ?? 0, rt: true },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return { user, token, refreshToken };
  }

  async login(input, context = {}) {
    const { email, password } = input;

    const prisma = require('../../lib/prisma');

    const user = await userModel.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (user.is_active === false) {
      throw new ForbiddenError('Account is disabled');
    }

if (user.locked_until && user.locked_until > new Date()) {
      const minutesLeft = Math.ceil((user.locked_until - new Date()) / 60000);
      throw new ForbiddenError(`Account is temporarily locked due to multiple failed login attempts. Please try again in ${minutesLeft} minutes.`);
    }

const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const newAttempts = user.failed_login_attempts + 1;
      const dataToUpdate = { failed_login_attempts: newAttempts };
      
      if (newAttempts >= 5) {
        dataToUpdate.locked_until = new Date(Date.now() + 15 * 60 * 1000); 
        dataToUpdate.failed_login_attempts = 0; 
        
        await prisma.users.update({
          where: { id: user.id },
          data: dataToUpdate
        });
        
        logger.warn(`Auth: Account locked for user_id=${user.id} due to 5 failed login attempts.`);
        throw new ForbiddenError('Account is temporarily locked due to multiple failed login attempts. Please try again in 15 minutes.');
      } else {
        await prisma.users.update({
          where: { id: user.id },
          data: dataToUpdate
        });
        
        throw new UnauthorizedError('Invalid credentials');
      }
    }

    if (isPasswordExpired(user.password_expires_at)) {
      throw new ForbiddenError('Password expired. Please reset your password.');
    }

if (user.failed_login_attempts > 0 || user.locked_until) {
      await prisma.users.update({
        where: { id: user.id },
        data: { failed_login_attempts: 0, locked_until: null }
      });
    }

if (user.is_verified === false) {
      
      const otp = randomInt(100000, 1000000).toString();
      const hashedOtp = await bcrypt.hash(otp, 10);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); 

      await prisma.registration_otps.upsert({
        where: { email: user.email },
        update: {
          otp: hashedOtp,
          expires_at: expiresAt,
          data: { email: user.email, first_login: true },
          attempts: 0
        },
        create: {
          email: user.email,
          otp: hashedOtp,
          expires_at: expiresAt,
          data: { email: user.email, first_login: true },
          attempts: 0
        }
      });

emailService.sendEmployeeWelcomeOtpEmail(user.email, user.name, otp).catch(err => {
        logger.error(`Error resending welcome OTP email to ${user.email} during login: ${err.message}`);
      });

      return { otp_required: true, email: user.email, expired: false };
    }

    if (user.mfa_enabled) {
      const tempToken = jwt.sign(
        { id: user.id, mfa_pending: true },
        process.env.JWT_SECRET,
        { expiresIn: '5m' }
      );
      return { mfa_required: true, temp_token: tempToken, expired: false };
    }

    const fp = generateFingerprint(context.userAgent, context.ip);
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, tenant_id: user.tenant_id, tv: user.token_version ?? 0, fp },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, tv: user.token_version ?? 0, rt: true },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return { user, token, refreshToken, expired: false };
  }

  async verifyEmployeeOtp(email, otp, context = {}) {
    const prisma = require('../../lib/prisma');

const record = await prisma.registration_otps.findUnique({
      where: { email }
    });

    if (!record) {
      throw new BadRequestError('Invalid or expired verification session.');
    }

if (record.attempts >= 5) {
      await prisma.registration_otps.delete({ where: { email } }).catch(() => {});
      throw new BadRequestError('Too many failed verification attempts. Please trigger login again to request a new code.');
    }

if (record.expires_at < new Date()) {
      await prisma.registration_otps.delete({ where: { email } }).catch(() => {});
      throw new BadRequestError('Verification code has expired. Please log in again to receive a new code.');
    }

const isValidOtp = await bcrypt.compare(otp, record.otp);
    if (!isValidOtp) {
      
      await prisma.registration_otps.update({
        where: { email },
        data: { attempts: { increment: 1 } }
      });

      const attemptsLeft = 5 - (record.attempts + 1);
      if (attemptsLeft <= 0) {
        await prisma.registration_otps.delete({ where: { email } }).catch(() => {});
        throw new BadRequestError('Too many failed verification attempts. Please log in again to receive a new code.');
      }

      throw new BadRequestError(`Invalid verification code. ${attemptsLeft} attempts remaining.`);
    }

const user = await prisma.users.update({
      where: { email },
      data: { is_verified: true },
      include: {
        user_branch_roles: true
      }
    });

await prisma.registration_otps.delete({ where: { email } }).catch(() => {});

const fp = generateFingerprint(context.userAgent, context.ip);
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, tenant_id: user.tenant_id, tv: user.token_version ?? 0, fp },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, tv: user.token_version ?? 0, rt: true },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return { user, token, refreshToken };
  }

  async generateMfaSetup(userId) {
    const prisma = require('../../lib/prisma');
    const { authenticator } = require('otplib');
    const qrcode = require('qrcode');

    const user = await userModel.findById(userId);
    if (!user) throw new BadRequestError('User not found');

    const secret = authenticator.generateSecret();

await prisma.users.update({
      where: { id: userId },
      data: { mfa_secret: secret }
    });

    const otpauth = authenticator.keyuri(user.email, 'Mercury Payroll', secret);
    const qrCodeDataUri = await qrcode.toDataURL(otpauth);

emailService.sendMfaSetupEmail(user.email, user.name, qrCodeDataUri).catch(err => {
      logger.error(`Error sending MFA setup email in background: ${err.message}`);
    });

    return { secret, qrCodeDataUri };
  }

  async verifyAndEnableMfa(userId, code) {
    const prisma = require('../../lib/prisma');
    const { authenticator } = require('otplib');

    const user = await userModel.findById(userId);
    if (!user || !user.mfa_secret) {
      throw new BadRequestError('MFA setup has not been initiated.');
    }

    const isValid = authenticator.verify({ token: code, secret: user.mfa_secret });
    if (!isValid) {
      throw new BadRequestError('Invalid verification code. Please try again.');
    }

    await prisma.users.update({
      where: { id: userId },
      data: { mfa_enabled: true }
    });

    return true;
  }

  async disableMfa(userId, code, password) {
    const prisma = require('../../lib/prisma');
    const { authenticator } = require('otplib');

    const user = await userModel.findById(userId);
    if (!user) throw new BadRequestError('User not found');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new BadRequestError('Invalid password');

    if (user.mfa_enabled && user.mfa_secret) {
      const isValid = authenticator.verify({ token: code, secret: user.mfa_secret });
      if (!isValid) throw new BadRequestError('Invalid verification code');
    }

    await prisma.users.update({
      where: { id: userId },
      data: { mfa_enabled: false, mfa_secret: null }
    });

    return true;
  }

  async loginMfa(tempToken, code, context = {}) {
    const prisma = require('../../lib/prisma');
    const { authenticator } = require('otplib');

    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
      if (!decoded.mfa_pending) {
        throw new Error('Invalid token claim');
      }
    } catch (err) {
      throw new UnauthorizedError('Verification session expired or invalid. Please login again.');
    }

    const user = await userModel.findById(decoded.id);
    if (!user || !user.mfa_enabled || !user.mfa_secret) {
      throw new UnauthorizedError('MFA is not active for this account.');
    }

    const isValid = authenticator.verify({ token: code, secret: user.mfa_secret });
    if (!isValid) {
      throw new UnauthorizedError('Invalid verification code.');
    }

    const fp = generateFingerprint(context.userAgent, context.ip);
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, tenant_id: user.tenant_id, tv: user.token_version ?? 0, fp },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, tv: user.token_version ?? 0, rt: true },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return { user, token, refreshToken };
  }

  async updatePreferences(userId, tenantId, dateFormat) {
    const prisma = require('../../lib/prisma');

await prisma.users.updateMany({
      where: { tenant_id: Number(tenantId) },
      data: { date_format: dateFormat }
    });
    logger.info(`Date format updated to '${dateFormat}' for all users in tenant ${tenantId}`);
    return await userModel.findById(userId);
  }

  async getUserBranchRole(userId, branchId) {
    const prisma = require('../../lib/prisma');
    return await prisma.user_branch_roles.findFirst({
      where: {
        user_id: Number(userId),
        branch_id: Number(branchId)
      }
    });
  }

  async logout(token) {
    if (!token) return;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded?.id) {
        await userModel.bumpTokenVersion(decoded.id);
      }
    } catch {
      
    }
  }

  async refresh(refreshToken, context = {}) {
    if (!refreshToken) {
      throw new UnauthorizedError('No refresh token provided.');
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
      if (!decoded.rt) {
        throw new Error('Invalid token type');
      }
    } catch (err) {
      throw new UnauthorizedError('Invalid refresh token.');
    }

const user = await userModel.findById(decoded.id);
    if (!user) {
      throw new UnauthorizedError('User not found.');
    }

    if (user.is_active === false) {
      throw new ForbiddenError('Account is disabled');
    }

    if (decoded.tv !== undefined && decoded.tv !== user.token_version) {
      throw new UnauthorizedError('Session has been revoked.');
    }

    const fp = generateFingerprint(context.userAgent, context.ip);
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role, 
        tenant_id: user.tenant_id, 
        tv: user.token_version ?? 0,
        fp 
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return { token };
  }

  async getUserProfile(userId) {
    const NotFoundError = require('../../exceptions/NotFoundError');
    const user = await userModel.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return user;
  }
}

module.exports = new AuthServiceImpl();