const AuthServiceImpl = require('../../services/impl/auth.serviceImpl');
const userModel = require('../../models/userModel');
const prisma = require('../../lib/prisma');
const bcrypt = require('bcryptjs');

jest.mock('../../models/userModel');
jest.mock('../../lib/prisma', () => ({
  users: {
    update: jest.fn(),
  },
}));

beforeAll(() => {
  process.env.JWT_SECRET = 'testsecret';
});

describe('Account Lockout Policy', () => {
  let mockUser;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = {
      id: 1,
      email: 'test@example.com',
      password: 'hashedpassword',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      password_expires_at: new Date(Date.now() + 86400000), // 1 day future
    };
    userModel.findByEmail.mockResolvedValue(mockUser);
    jest.spyOn(bcrypt, 'compare').mockImplementation((pass, hashed) => {
      return Promise.resolve(pass === 'correctpassword');
    });
  });

  it('should throw ForbiddenError if the account is already locked', async () => {
    mockUser.locked_until = new Date(Date.now() + 600000); // locked 10 mins

    await expect(
      AuthServiceImpl.login({ email: 'test@example.com', password: 'correctpassword' })
    ).rejects.toThrow(/Account is temporarily locked/);
  });

  it('should increment failed_login_attempts on password mismatch', async () => {
    await expect(
      AuthServiceImpl.login({ email: 'test@example.com', password: 'wrongpassword' })
    ).rejects.toThrow('Invalid credentials');

    expect(prisma.users.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { failed_login_attempts: 1 },
    });
  });

  it('should lock the account when failed_login_attempts reaches 5', async () => {
    mockUser.failed_login_attempts = 4; // next failed will be 5

    await expect(
      AuthServiceImpl.login({ email: 'test@example.com', password: 'wrongpassword' })
    ).rejects.toThrow(/Account is temporarily locked/);

    expect(prisma.users.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        failed_login_attempts: 0,
        locked_until: expect.any(Date),
      },
    });
  });

  it('should reset failed_login_attempts on successful login', async () => {
    mockUser.failed_login_attempts = 3;

    const result = await AuthServiceImpl.login({ email: 'test@example.com', password: 'correctpassword' });

    expect(result.user).toBeDefined();
    expect(prisma.users.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { failed_login_attempts: 0, locked_until: null },
    });
  });
});
