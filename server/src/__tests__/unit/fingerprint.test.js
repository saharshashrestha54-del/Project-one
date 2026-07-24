const { generateFingerprint } = require('../../utils/fingerprint');

describe('Fingerprint Utility', () => {
  it('should generate identical hashes for the same User-Agent', () => {
    const ua = 'Mozilla/5.0';
    const fp1 = generateFingerprint(ua);
    const fp2 = generateFingerprint(ua);
    expect(fp1).toBe(fp2);
    expect(typeof fp1).toBe('string');
  });

  it('should generate different hashes for different User-Agents', () => {
    const fp1 = generateFingerprint('Mozilla/5.0');
    const fp2 = generateFingerprint('Chrome/110.0');
    expect(fp1).not.toBe(fp2);
  });

  it('should not change hash when IP varies (compatibility behind cloud load balancers)', () => {
    const ua = 'Mozilla/5.0';
    const fp1 = generateFingerprint(ua, '192.168.1.50');
    const fp2 = generateFingerprint(ua, '10.0.0.12');
    expect(fp1).toBe(fp2);
  });
});
