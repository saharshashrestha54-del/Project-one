

class AuthService {

async register(input) {
    throw new Error('Not implemented')
  }

async login(input) {
    throw new Error('Not implemented')
  }

async updatePreferences(userId, tenantId, dateFormat) {
    throw new Error('Not implemented')
  }

  async getUserBranchRole(userId, branchId) {
    throw new Error('Not implemented')
  }

  async initiateRegistration(input) {
    throw new Error('Not implemented')
  }

  async verifyRegistration(email, otp, context) {
    throw new Error('Not implemented')
  }

  async verifyEmployeeOtp(email, otp, context) {
    throw new Error('Not implemented')
  }

  async getUserProfile(userId) {
    throw new Error('Not implemented')
  }
}

module.exports = AuthService;