const bcrypt = require('bcryptjs')

const COMMON_PASSWORDS = [
  'password', '12345678', 'qwertyuiop', 'admin123', 'admin12345', 
  'password123', 'password12345', 'password@123', 'password@12345',
  'admin@123', 'admin@12345', 'welcome123', 'letmein123', 'mercury123'
];

const validatePassword = (password, email = '') => {
  const minLength = 8
  const maxLength = 100
  const complexityPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,100}$/

  if (password.length < minLength || password.length > maxLength) {
    return { valid: false, message: `Password must be between ${minLength} and ${maxLength} characters.` }
  }
  if (!complexityPattern.test(password)) {
    return { valid: false, message: 'Password must include uppercase, lowercase, number, and special character.' }
  }

const lowerPassword = password.toLowerCase();
  const isCommon = COMMON_PASSWORDS.some(common => lowerPassword.includes(common));
  if (isCommon) {
    return { valid: false, message: 'Password is too common or easy to guess. Please choose a more unique password.' }
  }

if (email && email.includes('@')) {
    const username = email.split('@')[0].toLowerCase();
    if (username.length >= 4 && lowerPassword.includes(username)) {
      return { valid: false, message: 'Password cannot contain parts of your email address.' }
    }
  }

  return { valid: true }
}

const checkPasswordHistory = async (passwordHistory, newPassword) => {
  for (const oldPassword of passwordHistory) {
    const isMatch = await bcrypt.compare(newPassword, oldPassword)
    if (isMatch) return false
  }
  return true
}

const assessPasswordStrength = (password) => {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[@$!%*?&]/.test(password)) score++

  if (score <= 2) return { label: 'Weak', color: '#EF4444' }
  if (score <= 3) return { label: 'Fair', color: '#F97316' }
  if (score <= 4) return { label: 'Good', color: '#F5A623' }
  return { label: 'Strong', color: '#10B981' }
}

const isPasswordExpired = (passwordExpiresAt) => {
  if (!passwordExpiresAt) return false  
  return new Date() > new Date(passwordExpiresAt)
}

module.exports = {
  validatePassword,
  checkPasswordHistory,
  assessPasswordStrength,
  isPasswordExpired
}