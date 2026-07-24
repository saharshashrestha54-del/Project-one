const express = require('express');
const {
  createShift,
  listShifts,
  updateShift,
  deleteShift
} = require('../controllers/shiftController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validateDto = require('../middleware/validateDto');
const { createShiftDto, updateShiftDto } = require('../dtos/shift.dto');

const router = express.Router();

const MANAGERS = ['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD'];
const SHIFT_MUTATORS = ['ADMIN', 'SUPER_ADMIN', 'HR'];

router.use(requireAuth);

/**
 * @swagger
 * /api/shifts:
 *   get:
 *     summary: List all shifts
 *     tags: [Shifts]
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
 *         description: List of shifts
 *   post:
 *     summary: Create new shift
 *     tags: [Shifts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               start_time:
 *                 type: string
 *               end_time:
 *                 type: string
 *     responses:
 *       201:
 *         description: Shift created
 *
 * /api/shifts/{id}:
 *   put:
 *     summary: Update shift
 *     tags: [Shifts]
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
 *         description: Shift updated
 *   delete:
 *     summary: Delete shift
 *     tags: [Shifts]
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
 *         description: Shift deleted
 */

router.get('/', requireRole(MANAGERS), listShifts);
router.post('/', requireRole(SHIFT_MUTATORS), validateDto(createShiftDto), createShift);
router.put('/:id', requireRole(SHIFT_MUTATORS), validateDto(updateShiftDto), updateShift);
router.delete('/:id', requireRole(SHIFT_MUTATORS), deleteShift);

module.exports = router;
