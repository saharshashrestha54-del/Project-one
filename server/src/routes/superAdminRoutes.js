const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const validateDto = require("../middleware/validateDto");
const {
  updateSettingsDto,
  toggleTenantStatusDto,
} = require("../dtos/superAdmin.dto");
const {
  getAnalytics,
  getTenants,
  getEmployees,
  getSettings,
  updateSettings,
  toggleTenantStatus,
  getAuditLogs,
} = require("../controllers/superAdminController");

const router = express.Router();

router.use(requireAuth);
router.use(requireRole(["SUPER_ADMIN"]));

/**
 * @swagger
 * /api/superadmin/analytics:
 *   get:
 *     summary: Get platform analytics (Super Admin only)
 *     tags: [Super Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform analytics
 *
 * /api/superadmin/tenants:
 *   get:
 *     summary: Get all tenants (Super Admin only)
 *     tags: [Super Admin]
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
 *     responses:
 *       200:
 *         description: List of tenants
 *
 * /api/superadmin/employees:
 *   get:
 *     summary: Get all employees across tenants (Super Admin only)
 *     tags: [Super Admin]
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
 *     responses:
 *       200:
 *         description: List of all employees
 *
 * /api/superadmin/settings:
 *   get:
 *     summary: Get platform settings (Super Admin only)
 *     tags: [Super Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform settings
 *   put:
 *     summary: Update platform settings (Super Admin only)
 *     tags: [Super Admin]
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
 * /api/superadmin/tenants/{id}/status:
 *   put:
 *     summary: Toggle tenant active/inactive status
 *     tags: [Super Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Tenant status updated
 *
 * /api/superadmin/audit-logs:
 *   get:
 *     summary: Get all platform audit logs (Super Admin only)
 *     tags: [Super Admin]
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
 *     responses:
 *       200:
 *         description: Platform audit logs
 */

router.get("/analytics", getAnalytics);
router.get("/tenants", getTenants);
router.get("/employees", getEmployees);
router.get("/settings", getSettings);
router.put("/settings", validateDto(updateSettingsDto), updateSettings);
router.put("/tenants/:id/status", validateDto(toggleTenantStatusDto), toggleTenantStatus);
router.get("/audit-logs", getAuditLogs);

module.exports = router;
