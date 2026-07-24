const express = require('express')
const {
  getTodayStatus,
  clockIn,
  clockOut,
  updateSettings,
  getAdminOverview,
  getAttendanceHistory,
  getAdminMatrix,
  manualAttendance,
  getAttendanceSummary
} = require('../controllers/attendanceController')
const { requireAuth, requireRole } = require('../middleware/auth')
const validateDto = require('../middleware/validateDto')
const { updateAttendanceSettingsDto, manualAttendanceDto } = require('../dtos/attendance.dto')

const router = express.Router()

const ALL_ROLES    = ['EMPLOYEE', 'ADMIN', 'HR', 'SUPER_ADMIN', 'DEPARTMENT_HEAD']
const ADMIN_ROLES  = ['ADMIN', 'HR', 'SUPER_ADMIN', 'DEPARTMENT_HEAD']

/**
 * @swagger
 * /api/attendance/today:
 *   get:
 *     summary: Get today's attendance status for current user
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Today's attendance status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Attendance'
 *
 * /api/attendance/history:
 *   get:
 *     summary: Get attendance history for current user
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Attendance history
 *
 * /api/attendance/clock-in:
 *   post:
 *     summary: Clock in for work
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *               location_name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Successfully clocked in
 *
 * /api/attendance/clock-out:
 *   post:
 *     summary: Clock out from work
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Successfully clocked out
 *
 * /api/attendance/settings:
 *   put:
 *     summary: Update attendance settings (Admin only)
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Settings updated
 *
 * /api/attendance/admin/overview:
 *   get:
 *     summary: Get admin attendance overview
 *     tags: [Attendance - Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Attendance overview
 *
 * /api/attendance/admin/matrix:
 *   get:
 *     summary: Get attendance matrix (calendar view)
 *     tags: [Attendance - Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *       - in: query
 *         name: employee_id
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Attendance matrix
 *
 * /api/attendance/admin/manual:
 *   post:
 *     summary: Record manual attendance (Admin only)
 *     tags: [Attendance - Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               employee_id:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [PRESENT, ABSENT, ON_LEAVE, HOLIDAY]
 *               clock_in:
 *                 type: string
 *                 format: time
 *               clock_out:
 *                 type: string
 *                 format: time
 *     responses:
 *       201:
 *         description: Manual attendance recorded
 */

router.get('/today',         requireAuth, requireRole(ALL_ROLES),   getTodayStatus)
router.get('/history',       requireAuth, requireRole(ALL_ROLES),   getAttendanceHistory)
router.post('/clock-in',     requireAuth, requireRole(['EMPLOYEE', 'HR', 'DEPARTMENT_HEAD', 'ADMIN']), clockIn)
router.post('/clock-out',    requireAuth, requireRole(['EMPLOYEE', 'HR', 'DEPARTMENT_HEAD', 'ADMIN']), clockOut)
router.put('/settings',      requireAuth, requireRole(ADMIN_ROLES), validateDto(updateAttendanceSettingsDto), updateSettings)
router.get('/admin/overview',requireAuth, requireRole(ADMIN_ROLES), getAdminOverview)
router.get('/admin/matrix',  requireAuth, requireRole(ADMIN_ROLES), getAdminMatrix)
router.get('/admin/summary', requireAuth, requireRole(ADMIN_ROLES), getAttendanceSummary)
router.post('/admin/manual', requireAuth, requireRole(ADMIN_ROLES), validateDto(manualAttendanceDto), manualAttendance)

module.exports = router
