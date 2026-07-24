const express = require('express');
const { getScopedAuditLogs } = require('../controllers/auditLogController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/audit-logs:
 *   get:
 *     summary: Get audit logs (Admins and Department Heads)
 *     tags: [Audit Logs]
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
 *         name: action
 *         schema:
 *           type: string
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
 *         description: List of audit logs
 *       403:
 *         description: Insufficient permissions
 */

router.get('/', requireAuth, requireRole(['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD']), getScopedAuditLogs);

module.exports = router;
