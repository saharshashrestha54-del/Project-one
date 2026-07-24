jest.mock('nodemailer', () => {
  const mockSendMail = jest.fn().mockResolvedValue({ messageId: '<test-id@example.com>' });
  return {
    createTransport: jest.fn().mockReturnValue({ sendMail: mockSendMail }),
    _mockSendMail: mockSendMail,
  };
});

describe('EmailService', () => {
  let emailService;
  let mockSendMail;

  beforeEach(() => {
    jest.resetModules();
    process.env.SMTP_USER = 'test@gmail.com';
    process.env.SMTP_PASS = 'test_app_password';
    process.env.SMTP_FROM = 'Mercury Payroll <test@gmail.com>';

    const nodemailer = require('nodemailer');
    mockSendMail = nodemailer._mockSendMail;
    mockSendMail.mockReset();
    mockSendMail.mockResolvedValue({ messageId: '<test-id@example.com>' });

    const EmailServiceClass = require('../../services/emailService');
    emailService = EmailServiceClass;
  });

  afterEach(() => {
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_FROM;
  });

  it('should compile and send welcome email successfully', async () => {
    const result = await emailService.sendWelcomeEmail('john@example.com', 'John Doe');
    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const mailOptions = mockSendMail.mock.calls[0][0];
    expect(mailOptions.to).toBe('john@example.com');
    expect(mailOptions.subject).toContain('Welcome');
    expect(mailOptions.html).toContain('John Doe');
  });

  it('should compile and send MFA setup QR Code email successfully with inline attachment', async () => {
    const fakeQrCodeUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWIr';
    const result = await emailService.sendMfaSetupEmail('john@example.com', 'John Doe', fakeQrCodeUri);

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const mailOptions = mockSendMail.mock.calls[0][0];
    expect(mailOptions.to).toBe('john@example.com');
    expect(mailOptions.subject).toContain('MFA');
    expect(mailOptions.html).toContain('cid:mfa-qr-code');
    expect(mailOptions.attachments).toHaveLength(1);
    expect(mailOptions.attachments[0].cid).toBe('mfa-qr-code');
    expect(mailOptions.attachments[0].filename).toBe('mfa-qr.png');
  });
});
