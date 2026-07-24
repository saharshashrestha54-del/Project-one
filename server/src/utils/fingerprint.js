const crypto = require('crypto');

const getIpSubnet = (ip) => {
  if (!ip) return '';
  let cleanIp = ip.replace(/^::ffff:/, '');
  if (cleanIp === '::1' || cleanIp === '127.0.0.1') {
    return '127.0.0';
  }
  const parts = cleanIp.split('.');
  if (parts.length === 4) {
    return parts.slice(0, 3).join('.');
  }
  const ipv6Parts = cleanIp.split(':');
  if (ipv6Parts.length >= 3) {
    return ipv6Parts.slice(0, 3).join(':');
  }
  return cleanIp;
};

const generateFingerprint = (userAgent, ip) => {
  const ua = userAgent || '';

return crypto
    .createHash('sha256')
    .update(ua)
    .digest('hex');
};

module.exports = {
  generateFingerprint,
};
