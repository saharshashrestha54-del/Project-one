const AuthServiceImpl = require('../../services/impl/auth.serviceImpl');
const userModel = require('../../models/userModel');
const prisma = require('../../lib/prisma');
const jwt = require('jsonwebtoken');

// Mock otplib and qrcode to prevent ESM parse issues during Jest test runs
jest.mock('otplib', () => ({
  authenticator: {
    generateSecret: () => 'mockedsecret12345',
    keyuri: () => 'otpauth://totp/Mercury%20Payroll:test@example.com?secret=mockedsecret12345&issuer=Mercury%20Payroll',
    verify: jest.fn()
  }
}));

jest.mock('qrcode', () => ({
  toDataURL: () => Promise.resolve('data:image/png;base64,mockedqrcode')
}));

jest.mock('../../models/userModel');
jest.mock('../../lib/prisma', () => ({
  users: {
    update: jest.fn(),
  },
}));

beforeAll(() => {
  process.env.JWT_SECRET = 'testsecret';
});

describe('Multi-Factor Authentication (MFA)', () => {
  let mockUser;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = {
      id: 1,
      email: 'test@example.com',
      password: 'hashedpassword',
      is_active: true,
      mfa_enabled: false,
      mfa_secret: null,
      password_expires_at: new Date(Date.now() + 86400000),
    };
    userModel.findById.mockResolvedValue(mockUser);
  });

  it('should generate MFA setup with a secret and QR code URI', async () => {
    const setup = await AuthServiceImpl.generateMfaSetup(1);
    expect(setup.secret).toBe('mockedsecret12345');
    expect(setup.qrCodeDataUri).toContain('data:image/png;base64');
    expect(prisma.users.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { mfa_secret: 'mockedsecret12345' },
    });
  });

  it('should verify and enable MFA if code is valid', async () => {
    const { authenticator } = require('otplib');
    authenticator.verify.mockReturnValue(true);
    mockUser.mfa_secret = 'mockedsecret12345';

    const result = await AuthServiceImpl.verifyAndEnableMfa(1, '123456');
    expect(result).toBe(true);
    expect(prisma.users.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { mfa_enabled: true },
    });
  });

  it('should reject invalid MFA code during enable verification', async () => {
    const { authenticator } = require('otplib');
    authenticator.verify.mockReturnValue(false);
    mockUser.mfa_secret = 'mockedsecret12345';
    
    await expect(
      AuthServiceImpl.verifyAndEnableMfa(1, '000000')
    ).rejects.toThrow('Invalid verification code');
  });

  it('should complete MFA login successfully when code is valid', async () => {
    const { authenticator } = require('otplib');
    authenticator.verify.mockReturnValue(true);
    mockUser.mfa_secret = 'mockedsecret12345';
    mockUser.mfa_enabled = true;

    const tempToken = jwt.sign(
      { id: 1, mfa_pending: true },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );

    const context = { userAgent: 'Mozilla/5.0', ip: '127.0.0.1' };
    const loginResult = await AuthServiceImpl.loginMfa(tempToken, '123456', context);

    expect(loginResult.token).toBeDefined();
    expect(loginResult.refreshToken).toBeDefined();
    expect(loginResult.user.id).toBe(1);
  });
});
