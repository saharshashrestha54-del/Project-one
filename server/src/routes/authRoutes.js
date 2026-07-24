const express = require('express')
const router = express.Router()
const { register, verifyOtp, verifyEmployeeOtp, login, logout, updatePreferences, refresh, mfaSetup, mfaVerify, mfaDisable, loginMfa, getMe } = require('../controllers/authController')
const { requireAuth } = require('../middleware/auth')
const validateDto = require('../middleware/validateDto')
const { loginDto, registerDto, mfaVerifyDto, mfaDisableDto, loginMfaDto, verifyOtpDto } = require('../dtos/auth.dto')

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new tenant/company
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: Registration successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Invalid input
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

router.post('/register', validateDto(registerDto), register)
router.post('/register/verify', validateDto(verifyOtpDto), verifyOtp)
router.post('/login/verify', validateDto(verifyOtpDto), verifyEmployeeOtp)

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       403:
 *         description: Account expired or invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       400:
 *         description: Invalid input
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

router.post('/login', validateDto(loginDto), login)

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout and invalidate token
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Logout successful
 */

router.post('/logout', logout)

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh the access token using the HTTP-Only refresh cookie
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Refresh successful
 *       401:
 *         description: Invalid or missing refresh token
 */

router.post('/refresh', refresh)

/**
 * @swagger
 * /api/auth/mfa/setup:
 *   post:
 *     summary: Initiate MFA setup by generating a TOTP secret and QR code URI
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Setup initialized successfully
 */

router.post('/mfa/setup', requireAuth, mfaSetup)

/**
 * @swagger
 * /api/auth/mfa/verify:
 *   post:
 *     summary: Verify dynamic code and enable MFA on the account
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: MFA enabled successfully
 */

router.post('/mfa/verify', requireAuth, validateDto(mfaVerifyDto), mfaVerify)

/**
 * @swagger
 * /api/auth/mfa/disable:
 *   post:
 *     summary: Disable MFA on the account
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: MFA disabled successfully
 */

router.post('/mfa/disable', requireAuth, validateDto(mfaDisableDto), mfaDisable)

/**
 * @swagger
 * /api/auth/login/mfa:
 *   post:
 *     summary: Complete login using 2FA token code
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Login successful
 */

router.post('/login/mfa', validateDto(loginMfaDto), loginMfa)

/**
 * @swagger
 * /api/auth/preferences:
 *   put:
 *     summary: Update user date format preferences (AD/BS)
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               date_format:
 *                 type: string
 *                 enum: [AD, BS]
 *             required: [date_format]
 *     responses:
 *       200:
 *         description: Preferences updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       403:
 *         description: Insufficient permissions
 *       400:
 *         description: Invalid date format
 */

router.put('/preferences', requireAuth, updatePreferences)
router.get('/me', requireAuth, getMe)

module.exports = router