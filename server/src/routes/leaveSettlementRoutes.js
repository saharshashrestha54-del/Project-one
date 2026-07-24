const express = require('express');
const router = express.Router();
const {
  getEligibleEmployees,
  createSettlement,
  listSettlements,
  approveSettlement,
  bulkApprove,
  rejectSettlement,
  processSettlements,
  getSettlementSummary,
  updateLeaveTypePolicy,
  resetSettlement
} = require('../controllers/leaveSettlementController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validateDto = require('../middleware/validateDto');
const {
  createSettlementDto,
  processSettlementsDto,
  updateLeaveTypePolicyDto
} = require('../dtos/leaveSettlement.dto');

const ADMIN = ['ADMIN', 'SUPER_ADMIN'];
const ADMIN_HR = ['ADMIN', 'SUPER_ADMIN', 'HR'];

/**
 * @swagger
 * /api/leave-settlements/eligible:
 *   get:
 *     summary: Get eligible employees for leave settlement
 *     tags: [Leave Settlements]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of eligible employees
 *
 * /api/leave-settlements:
 *   get:
 *     summary: List leave settlements
 *     tags: [Leave Settlements]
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
 *     responses:
 *       200:
 *         description: List of leave settlements
 *   post:
 *     summary: Create leave settlement
 *     tags: [Leave Settlements]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       201:
 *         description: Leave settlement created
 *
 * /api/leave-settlements/summary:
 *   get:
 *     summary: Get leave settlement summary
 *     tags: [Leave Settlements]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Settlement summary
 *
 * /api/leave-settlements/process:
 *   post:
 *     summary: Process settlements (Admin only)
 *     tags: [Leave Settlements]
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
 *         description: Settlements processed
 *
 * /api/leave-settlements/bulk-approve:
 *   post:
 *     summary: Bulk approve settlements (Admin only)
 *     tags: [Leave Settlements]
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
 *         description: Settlements approved
 *
 * /api/leave-settlements/{id}/approve:
 *   patch:
 *     summary: Approve settlement
 *     tags: [Leave Settlements]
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
 *         description: Settlement approved
 *
 * /api/leave-settlements/{id}/reject:
 *   patch:
 *     summary: Reject settlement
 *     tags: [Leave Settlements]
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
 *         description: Settlement rejected
 *
 * /api/leave-settlements/{id}/reset:
 *   delete:
 *     summary: Reset settlement
 *     tags: [Leave Settlements]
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
 *         description: Settlement reset
 *
 * /api/leave-settlements/types/{id}/policy:
 *   patch:
 *     summary: Update leave type policy
 *     tags: [Leave Settlements]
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
 *         description: Leave type policy updated
 */

router.get('/eligible',   requireAuth, requireRole(ADMIN_HR), getEligibleEmployees);
router.get('/',           requireAuth, requireRole(ADMIN_HR), listSettlements);
router.get('/summary',    requireAuth, requireRole(ADMIN_HR), getSettlementSummary);
router.post('/',          requireAuth, requireRole(ADMIN_HR), validateDto(createSettlementDto), createSettlement);
router.post('/process',      requireAuth, requireRole(ADMIN), validateDto(processSettlementsDto), processSettlements);
router.post('/bulk-approve', requireAuth, requireRole(ADMIN), bulkApprove);
router.patch('/:id/approve', requireAuth, requireRole(ADMIN), approveSettlement);
router.patch('/:id/reject',  requireAuth, requireRole(ADMIN), rejectSettlement);
router.delete('/:id/reset',  requireAuth, requireRole(ADMIN_HR), resetSettlement);
router.patch('/types/:id/policy', requireAuth, requireRole(ADMIN), validateDto(updateLeaveTypePolicyDto), updateLeaveTypePolicy);

module.exports = router;
