const express = require('express');
const router = express.Router();
const {
  listAllowanceTypes,
  createAllowanceType,
  updateAllowanceType,
  deleteAllowanceType
} = require('../controllers/allowanceTypeController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validateDto = require('../middleware/validateDto');
const { createAllowanceTypeDto, updateAllowanceTypeDto } = require('../dtos/allowanceType.dto');

const ADMIN = ['ADMIN', 'SUPER_ADMIN'];
const ADMIN_HR = ['ADMIN', 'SUPER_ADMIN', 'HR'];
const MANAGERS = ['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD'];

router.use(requireAuth);

/**
 * @swagger
 * /api/allowance-types:
 *   get:
 *     summary: List all allowance types for the tenant
 *     tags: [Allowance Types]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of allowance types
 *   post:
 *     summary: Create a new allowance type (Admin only)
 *     tags: [Allowance Types]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               is_taxable:
 *                 type: boolean
 *               is_percentage:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Allowance type created
 *
 * /api/allowance-types/{id}:
 *   put:
 *     summary: Update an allowance type (Admin only)
 *     tags: [Allowance Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Allowance type updated
 *   delete:
 *     summary: Soft-delete an allowance type (Admin only)
 *     tags: [Allowance Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Allowance type deleted
 */

router.get('/',    requireRole(MANAGERS), listAllowanceTypes);
router.post('/',   requireRole(ADMIN),    validateDto(createAllowanceTypeDto), createAllowanceType);
router.put('/:id', requireRole(ADMIN),    validateDto(updateAllowanceTypeDto), updateAllowanceType);
router.delete('/:id', requireRole(ADMIN), deleteAllowanceType);

module.exports = router;
