const express = require('express')
const {
  createSalaryPayment,
  listSalaryPayments,
  updateSalaryPayment,
  setSalaryStatus,
  listMySalaryPayments
} = require('../controllers/salaryController')
const { requireAuth, requireRole } = require('../middleware/auth')
const validateDto = require('../middleware/validateDto')
const {
  createSalaryDto,
  updateSalaryDto,
  updateSalaryStatusDto
} = require('../dtos/salary.dto')

const router = express.Router()

const SALARY_MANAGERS = ['ADMIN', 'SUPER_ADMIN', 'HR']

/**
 * @swagger
 * /api/salaries/me:
 *   get:
 *     summary: Get current user salary payments
 *     tags: [Salaries]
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
 *         description: List of salary payments
 *
 * /api/salaries:
 *   get:
 *     summary: List all salary payments (HR/Admin)
 *     tags: [Salaries]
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
 *         name: employee_id
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of salary payments
 *   post:
 *     summary: Create salary payment
 *     tags: [Salaries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Salary'
 *     responses:
 *       201:
 *         description: Salary payment created
 *
 * /api/salaries/{id}:
 *   put:
 *     summary: Update salary payment
 *     tags: [Salaries]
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
 *             $ref: '#/components/schemas/Salary'
 *     responses:
 *       200:
 *         description: Salary payment updated
 *
 * /api/salaries/{id}/status:
 *   patch:
 *     summary: Update salary payment status
 *     tags: [Salaries]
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
 *               status:
 *                 type: string
 *     responses:
 *       200:
 *         description: Salary status updated
 */

router.get('/me',        requireAuth, requireRole(['EMPLOYEE', 'HR', 'DEPARTMENT_HEAD', 'ADMIN']), listMySalaryPayments)
router.get('/',          requireAuth, requireRole(SALARY_MANAGERS), listSalaryPayments)
router.post('/',         requireAuth, requireRole(SALARY_MANAGERS), validateDto(createSalaryDto), createSalaryPayment)
router.put('/:id',       requireAuth, requireRole(SALARY_MANAGERS), validateDto(updateSalaryDto), updateSalaryPayment)
router.patch('/:id/status', requireAuth, requireRole(SALARY_MANAGERS), validateDto(updateSalaryStatusDto), setSalaryStatus)

module.exports = router
