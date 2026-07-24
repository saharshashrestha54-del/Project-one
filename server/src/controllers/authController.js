const logger = require("../utils/logger")
const { authResponseDto } = require("../dtos/auth.dto")
const authService = require("../services/impl/auth.serviceImpl")
const ApiResponse = require("../utils/apiResponse")
const { asyncHandler } = require("../utils/errorHandler")

const getCookieOptions = (maxAge) => {
  const sameSite = process.env.COOKIE_SAME_SITE || "strict"
  const secure = sameSite === "none" ? true : (process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true")
  const options = {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",  
  }
  if (maxAge !== undefined) {
    options.maxAge = maxAge
  }
  return options
}

const register = asyncHandler(async (req, res) => {
  logger.info(`Register initiate attempt: ${req.body.email}`)
  const result = await authService.initiateRegistration(req.body)
  res.status(200).json(
    ApiResponse.success("Verification OTP sent successfully", result)
  )
})

const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body
  logger.info(`Register verification attempt: ${email}`)
  const context = { ip: req.ip, userAgent: req.headers['user-agent'] }
  const { user, token, refreshToken } = await authService.verifyRegistration(email, otp, context)
  res.cookie("token", token, getCookieOptions(15 * 60 * 1000))
  res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000))
  res.status(201).json(
    ApiResponse.success("Registration completed successfully", { ...authResponseDto(user), token })
  )
})

const verifyEmployeeOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body
  logger.info(`Employee verification attempt: ${email}`)
  const context = { ip: req.ip, userAgent: req.headers['user-agent'] }
  const { user, token, refreshToken } = await authService.verifyEmployeeOtp(email, otp, context)
  res.cookie("token", token, getCookieOptions(15 * 60 * 1000))
  res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000))
  res.status(200).json(
    ApiResponse.success("Employee activation completed successfully", { ...authResponseDto(user), token })
  )
})

const login = asyncHandler(async (req, res) => {
  logger.info(`Login attempt: ${req.body.email}`)
  const context = { ip: req.ip, userAgent: req.headers['user-agent'] }
  const result = await authService.login(req.body, context)

if (result.otp_required) {
    return res.json(
      ApiResponse.success("Employee account verification required", { otp_required: true, email: result.email })
    )
  }

if (result.mfa_required) {
    return res.json(
      ApiResponse.success("MFA authentication required", { mfa_required: true, temp_token: result.temp_token })
    )
  }

  res.cookie("token", result.token, getCookieOptions(15 * 60 * 1000))
  res.cookie("refreshToken", result.refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000))
  res.json(
    ApiResponse.success("Login successful", { ...authResponseDto(result.user), token: result.token })
  )
})

const logout = asyncHandler(async (req, res) => {
  logger.info("Logout request received")
  
  let token = null
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1]
  } else if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;)\s*token\s*=\s*([^;]*)/)
    if (match) token = match[1]
  }

  await authService.logout(token)

  res.clearCookie("token", getCookieOptions())
  res.clearCookie("refreshToken", getCookieOptions())
  res.json(ApiResponse.success("Logged out successfully"))
})

const updatePreferences = asyncHandler(async (req, res) => {
  logger.info(`Updating preferences for user ID: ${req.user.id}`)
  const { date_format } = req.body
  if (!['AD', 'BS'].includes(date_format)) {
    return res.status(400).json(ApiResponse.error("Invalid date format. Choose 'AD' or 'BS'."))
  }
  if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json(ApiResponse.error("Only administrators are allowed to change the date style."))
  }
  const updated = await authService.updatePreferences(req.user.id, req.user.tenant_id, date_format)
  res.json(ApiResponse.success("User preferences updated successfully", updated))
})

const refresh = asyncHandler(async (req, res) => {
  logger.info("Token refresh request received")
  let refreshToken = null

  if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;)\s*refreshToken\s*=\s*([^;]*)/)
    if (match) {
      refreshToken = match[1]
    }
  }

  const context = { ip: req.ip, userAgent: req.headers['user-agent'] }
  const result = await authService.refresh(refreshToken, context)

  res.cookie("token", result.token, getCookieOptions(15 * 60 * 1000))
  res.json(ApiResponse.success("Token refreshed successfully", { token: result.token }))
})

const mfaSetup = asyncHandler(async (req, res) => {
  logger.info(`MFA Setup requested for user ID: ${req.user.id}`)
  const setupData = await authService.generateMfaSetup(req.user.id)
  res.json(ApiResponse.success("MFA setup initiated successfully", setupData))
})

const mfaVerify = asyncHandler(async (req, res) => {
  logger.info(`MFA Verify and Enable requested for user ID: ${req.user.id}`)
  const { code } = req.body
  await authService.verifyAndEnableMfa(req.user.id, code)
  res.json(ApiResponse.success("Multi-Factor Authentication enabled successfully"))
})

const mfaDisable = asyncHandler(async (req, res) => {
  logger.info(`MFA Disable requested for user ID: ${req.user.id}`)
  const { code, password } = req.body
  await authService.disableMfa(req.user.id, code, password)
  res.json(ApiResponse.success("Multi-Factor Authentication disabled successfully"))
})

const loginMfa = asyncHandler(async (req, res) => {
  logger.info("MFA Login code verification requested")
  const { temp_token, code } = req.body

  const context = { ip: req.ip, userAgent: req.headers['user-agent'] }
  const result = await authService.loginMfa(temp_token, code, context)

  res.cookie("token", result.token, getCookieOptions(15 * 60 * 1000))
  res.cookie("refreshToken", result.refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000))
  res.json(
    ApiResponse.success("MFA Login successful", { ...authResponseDto(result.user), token: result.token })
  )
})

const getMe = asyncHandler(async (req, res) => {
  logger.info(`Fetching current user profile: user_id=${req.user.id}`)
  const user = await authService.getUserProfile(req.user.id)
  res.json(ApiResponse.success("User profile fetched successfully", authResponseDto(user)))
})

module.exports = { register, verifyOtp, verifyEmployeeOtp, login, logout, updatePreferences, refresh, mfaSetup, mfaVerify, mfaDisable, loginMfa, getMe }
