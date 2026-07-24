const express = require('express');
const router = express.Router();
const {
  getSettings, updateSettings,
  generate, list, getDetails,
  updatePayslip, finalize, markPaid, terminate, deleteDraft, getMyPayslips
} = require('../controllers/payrollRunController');
const { requireAuth, requireRole } = require('../middleware/auth');

const ADMIN = ['ADMIN', 'SUPER_ADMIN'];
const ADMIN_HR = ['ADMIN', 'SUPER_ADMIN', 'HR'];

/**
 * @swagger
 * /api/payroll-runs/my-payslips:
 *   get:
 *     summary: Get current user payslips
 *     tags: [Payroll]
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
 *         description: List of payslips
 *
 * /api/payroll-runs/settings:
 *   get:
 *     summary: Get payroll settings (Admin only)
 *     tags: [Payroll - Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payroll settings
 *   put:
 *     summary: Update payroll settings (Super Admin only)
 *     tags: [Payroll - Settings]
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
 *         description: Payroll settings updated
 *
 * /api/payroll-runs:
 *   get:
 *     summary: List payroll runs (HR/Admin)
 *     tags: [Payroll - Runs]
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
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of payroll runs
 *
 * /api/payroll-runs/generate:
 *   post:
 *     summary: Generate new payroll run
 *     tags: [Payroll - Runs]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               year:
 *                 type: integer
 *               month:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Payroll run generated
 *
 * /api/payroll-runs/{id}:
 *   get:
 *     summary: Get payroll run details
 *     tags: [Payroll - Runs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payroll run details
 *
 * /api/payroll-runs/{id}/finalize:
 *   post:
 *     summary: Finalize payroll run
 *     tags: [Payroll - Runs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payroll run finalized
 *
 * /api/payroll-runs/{id}/mark-paid:
 *   post:
 *     summary: Mark payroll run as paid
 *     tags: [Payroll - Runs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payroll run marked as paid
 *
 * /api/payroll-runs/{id}/draft:
 *   delete:
 *     summary: Delete draft payroll run
 *     tags: [Payroll - Runs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Draft payroll run deleted
 *
 * /api/payroll-runs/{id}/terminate:
 *   post:
 *     summary: Terminate payroll run
 *     tags: [Payroll - Runs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payroll run terminated
 *
 * /api/payroll-runs/payslips/{id}:
 *   patch:
 *     summary: Update payslip in payroll run
 *     tags: [Payroll - Runs]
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
 *     responses:
 *       200:
 *         description: Payslip updated
 */

router.get('/my-payslips',  requireAuth, getMyPayslips);
router.get('/settings',     requireAuth, requireRole(ADMIN), getSettings);
router.put('/settings',     requireAuth, requireRole(ADMIN), updateSettings);
router.get('/',             requireAuth, requireRole(ADMIN_HR), list);
router.post('/generate',    requireAuth, requireRole(ADMIN), generate);
router.get('/:id',          requireAuth, requireRole(ADMIN_HR), getDetails);
router.patch('/payslips/:id', requireAuth, requireRole(ADMIN), updatePayslip);
router.post('/:id/finalize', requireAuth, requireRole(ADMIN), finalize);
router.post('/:id/mark-paid', requireAuth, requireRole(ADMIN), markPaid);
router.delete('/:id/draft', requireAuth, requireRole(ADMIN), deleteDraft);
router.post('/:id/terminate', requireAuth, requireRole(ADMIN), terminate);

module.exports = router;
