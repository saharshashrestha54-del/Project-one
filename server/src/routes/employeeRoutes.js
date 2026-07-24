const express = require('express')
const { requireAuth, requireRole } = require('../middleware/auth')
const { listEmployees, createEmployee, updateEmployee, terminateEmployee, getMyEmployeeProfile, updateMyEmployeeProfile, listActiveEmployees, getTenantStructure, assignShiftToGroup, getBirthdayAlerts, getEmployeeById, getSalaryHistory } = require('../controllers/employeeController')
const validateDto = require('../middleware/validateDto')
const { createEmployeeDto, updateEmployeeDto, updateMyProfileDto, terminateEmployeeDto, assignShiftGroupDto } = require('../dtos/employee.dto')

const router = express.Router()

const MANAGERS = ['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD']

/**
 * @swagger
 * /api/employees/active:
 *   get:
 *     summary: Get list of active employees in tenant
 *     tags: [Employees]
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
 *         description: List of active employees
 */

router.get('/active', requireAuth, listActiveEmployees)

/**
 * @swagger
 * /api/employees/me:
 *   get:
 *     summary: Get current logged-in employee profile
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Employee profile
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Employee'
 */

router.get('/me', requireAuth, getMyEmployeeProfile)

/**
 * @swagger
 * /api/employees/birthdays:
 *   get:
 *     summary: Get upcoming birthday alerts
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Birthday alerts for next 30 days
 */

router.get('/birthdays', requireAuth, getBirthdayAlerts)

/**
 * @swagger
 * /api/employees/me:
 *   put:
 *     summary: Update own employee profile (EMPLOYEE role only)
 *     tags: [Employees]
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
 *         description: Profile updated successfully
 */

router.put('/me', requireAuth, requireRole(['EMPLOYEE']), validateDto(updateMyProfileDto), updateMyEmployeeProfile)

/**
 * @swagger
 * /api/employees/structure:
 *   get:
 *     summary: Get tenant organizational structure (branches, departments, employees)
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tenant organizational structure
 */

router.get('/structure', requireAuth, requireRole(MANAGERS), getTenantStructure)

/**
 * @swagger
 * /api/employees/assign-shift-group:
 *   put:
 *     summary: Assign shift to employee group
 *     tags: [Employees]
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
 *         description: Shift assigned successfully
 */

router.put('/assign-shift-group', requireAuth, requireRole(MANAGERS), validateDto(assignShiftGroupDto), assignShiftToGroup)

/**
 * @swagger
 * /api/employees:
 *   get:
 *     summary: List all employees (managers only)
 *     tags: [Employees]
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
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: department
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of employees with pagination
 */

router.get('/', requireAuth, requireRole(MANAGERS), listEmployees)

/**
 * @swagger
 * /api/employees:
 *   post:
 *     summary: Create new employee
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Employee'
 *     responses:
 *       201:
 *         description: Employee created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Employee'
 */

router.post('/', requireAuth, requireRole(MANAGERS), validateDto(createEmployeeDto), createEmployee)

/**
 * @swagger
 * /api/employees/{id}:
 *   put:
 *     summary: Update employee details
 *     tags: [Employees]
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
 *             $ref: '#/components/schemas/Employee'
 *     responses:
 *       200:
 *         description: Employee updated successfully
 */

router.get('/:id', requireAuth, requireRole(MANAGERS), getEmployeeById)
router.put('/:id', requireAuth, requireRole(MANAGERS), validateDto(updateEmployeeDto), updateEmployee)
router.get('/:id/salary-history', requireAuth, requireRole(MANAGERS), getSalaryHistory)

/**
 * @swagger
 * /api/employees/{id}/terminate:
 *   patch:
 *     summary: Terminate employee
 *     tags: [Employees]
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
 *               termination_date:
 *                 type: string
 *                 format: date
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Employee terminated successfully
 */

router.patch('/:id/terminate', requireAuth, requireRole(MANAGERS), validateDto(terminateEmployeeDto), terminateEmployee)

module.exports = router
