const { validatePassword } = require('../../config/passwordUtils');

describe('Password Hardening Validation', () => {
  it('should accept long, strong passphrases (up to 100 characters)', () => {
    const strongPass = 'ThisIsAVerySecureAndLongPassphrase123@!';
    const result = validatePassword(strongPass);
    expect(result.valid).toBe(true);
  });

  it('should reject passwords that are too short (less than 8 characters)', () => {
    const result = validatePassword('Short1!');
    expect(result.valid).toBe(false);
    expect(result.message).toContain('Password must be between 8 and 100 characters');
  });

  it('should reject passwords that are too long (over 100 characters)', () => {
    const longPass = 'A'.repeat(95) + '1a!';
    const tooLongPass = 'A'.repeat(101) + '1a!';
    
    expect(validatePassword(longPass).valid).toBe(true);
    expect(validatePassword(tooLongPass).valid).toBe(false);
  });

  it('should reject passwords missing complexity factors (e.g. no special chars or numbers)', () => {
    expect(validatePassword('NoSpecialChar1').valid).toBe(false);
    expect(validatePassword('nospecialorupper1!').valid).toBe(false);
  });

  it('should reject common or easily guessable passwords', () => {
    expect(validatePassword('Password@123').valid).toBe(false);
    expect(validatePassword('Admin@12345').valid).toBe(false);
    expect(validatePassword('qwertyuiop@1').valid).toBe(false);
  });

  it('should reject passwords containing user email prefix', () => {
    const email = 'john.doe@company.com';
    expect(validatePassword('John.doe123!', email).valid).toBe(false);
    expect(validatePassword('SomeOtherPass123!', email).valid).toBe(true);
  });
});
