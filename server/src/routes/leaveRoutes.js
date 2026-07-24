const express = require('express');
const router = express.Router();
const {
  listTypes, createType, deleteType,
  listGroups, createGroup, updateGroup, deleteGroup, addGroupMembers, removeGroupMember,
  getAllBalances, getMyBalance, allocateToEmployee, allocateToGroup,
  listHolidays, createHoliday, deleteHoliday,
  applyLeave, listMyLeaves, cancelLeave,
  listPendingLeaves, listAllLeaves, deptHeadApprove, hrApprove,
  grantInstantEmployeeLeave, grantInstantGroupLeave
} = require('../controllers/leaveController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validateDto = require('../middleware/validateDto');
const {
  applyLeaveDto,
  leaveTypeDto,
  leaveGroupDto,
  addGroupMembersDto,
  allocateBalanceDto,
  allocateGroupBalanceDto,
  publicHolidayDto,
  reviewLeaveDto,
  instantEmployeeLeaveDto,
  instantGroupLeaveDto
} = require('../dtos/leave.dto');

const ADMIN      = ['ADMIN', 'SUPER_ADMIN'];
const ADMIN_HR   = ['ADMIN', 'HR', 'SUPER_ADMIN'];
const ADMIN_HR_DH = ['ADMIN', 'HR', 'DEPARTMENT_HEAD', 'SUPER_ADMIN'];
const REVIEWERS  = ['ADMIN', 'HR', 'DEPARTMENT_HEAD', 'SUPER_ADMIN'];

/**
 * @swagger
 * /api/leaves/types:
 *   get:
 *     summary: List all leave types
 *     tags: [Leaves - Types]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of leave types
 *   post:
 *     summary: Create new leave type (Admin only)
 *     tags: [Leaves - Types]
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
 *               max_days:
 *                 type: integer
 *               is_paid:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Leave type created
 *
 * /api/leaves/types/{id}:
 *   delete:
 *     summary: Delete leave type
 *     tags: [Leaves - Types]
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
 *         description: Leave type deleted
 */

router.get('/types', requireAuth, listTypes);
router.post('/types', requireAuth, requireRole(ADMIN), validateDto(leaveTypeDto), createType);
router.delete('/types/:id', requireAuth, requireRole(ADMIN), deleteType);

/**
 * @swagger
 * /api/leaves/groups:
 *   get:
 *     summary: List leave groups
 *     tags: [Leaves - Groups]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of leave groups
 *   post:
 *     summary: Create leave group
 *     tags: [Leaves - Groups]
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
 *         description: Leave group created
 *
 * /api/leaves/groups/{id}:
 *   put:
 *     summary: Update leave group
 *     tags: [Leaves - Groups]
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
 *         description: Leave group updated
 *   delete:
 *     summary: Delete leave group
 *     tags: [Leaves - Groups]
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
 *         description: Leave group deleted
 *
 * /api/leaves/groups/{id}/members:
 *   post:
 *     summary: Add employees to leave group
 *     tags: [Leaves - Groups]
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
 *         description: Members added to group
 *
 * /api/leaves/groups/{id}/members/{employeeId}:
 *   delete:
 *     summary: Remove employee from leave group
 *     tags: [Leaves - Groups]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: employeeId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Member removed from group
 */

router.get('/groups', requireAuth, requireRole(ADMIN_HR_DH), listGroups);
router.post('/groups', requireAuth, requireRole(ADMIN_HR_DH), validateDto(leaveGroupDto), createGroup);
router.put('/groups/:id', requireAuth, requireRole(ADMIN_HR_DH), validateDto(leaveGroupDto), updateGroup);
router.delete('/groups/:id', requireAuth, requireRole(ADMIN_HR_DH), deleteGroup);
router.post('/groups/:id/members', requireAuth, requireRole(ADMIN_HR_DH), validateDto(addGroupMembersDto), addGroupMembers);
router.delete('/groups/:id/members/:employeeId', requireAuth, requireRole(ADMIN_HR_DH), removeGroupMember);

/**
 * @swagger
 * /api/leaves/balances:
 *   get:
 *     summary: Get all leave balances (HR/Admin)
 *     tags: [Leaves - Balances]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of leave balances
 *
 * /api/leaves/my-balance:
 *   get:
 *     summary: Get current user leave balance
 *     tags: [Leaves - Balances]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user leave balance
 *
 * /api/leaves/balances/allocate:
 *   post:
 *     summary: Allocate leave to single employee
 *     tags: [Leaves - Balances]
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
 *         description: Leave allocated
 *
 * /api/leaves/balances/allocate-group:
 *   post:
 *     summary: Allocate leave to group of employees
 *     tags: [Leaves - Balances]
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
 *         description: Leave allocated to group
 */

router.get('/balances', requireAuth, requireRole(ADMIN_HR), getAllBalances);
router.get('/my-balance', requireAuth, getMyBalance);
router.post('/balances/allocate', requireAuth, requireRole(ADMIN), validateDto(allocateBalanceDto), allocateToEmployee);
router.post('/balances/allocate-group', requireAuth, requireRole(ADMIN_HR_DH), validateDto(allocateGroupBalanceDto), allocateToGroup);

/**
 * @swagger
 * /api/leaves/public-holidays:
 *   get:
 *     summary: List public holidays
 *     tags: [Leaves - Holidays]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of public holidays
 *   post:
 *     summary: Create public holiday
 *     tags: [Leaves - Holidays]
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
 *         description: Public holiday created
 *
 * /api/leaves/public-holidays/{id}:
 *   delete:
 *     summary: Delete public holiday
 *     tags: [Leaves - Holidays]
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
 *         description: Public holiday deleted
 */

router.get('/public-holidays', requireAuth, listHolidays);
router.post('/public-holidays', requireAuth, requireRole(ADMIN), validateDto(publicHolidayDto), createHoliday);
router.delete('/public-holidays/:id', requireAuth, requireRole(ADMIN), deleteHoliday);

/**
 * @swagger
 * /api/leaves/apply:
 *   post:
 *     summary: Apply for leave
 *     tags: [Leaves - Application]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Leave'
 *     responses:
 *       201:
 *         description: Leave application submitted
 *
 * /api/leaves/me:
 *   get:
 *     summary: Get my leave applications
 *     tags: [Leaves - Application]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of my leave applications
 *
 * /api/leaves/{id}/cancel:
 *   patch:
 *     summary: Cancel leave application
 *     tags: [Leaves - Application]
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
 *         description: Leave cancelled
 */

router.post('/apply', requireAuth, validateDto(applyLeaveDto), applyLeave);
router.get('/me', requireAuth, listMyLeaves);
router.patch('/:id/cancel', requireAuth, requireRole(['EMPLOYEE', 'ADMIN', 'SUPER_ADMIN', 'HR']), cancelLeave);

/**
 * @swagger
 * /api/leaves/pending:
 *   get:
 *     summary: Get pending leaves for review
 *     tags: [Leaves - Review]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of pending leaves
 *
 * /api/leaves/all:
 *   get:
 *     summary: Get all leaves in tenant
 *     tags: [Leaves - Review]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all leaves
 *
 * /api/leaves/{id}/dept-review:
 *   patch:
 *     summary: Department head review of leave
 *     tags: [Leaves - Review]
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
 *                 enum: [APPROVED, REJECTED]
 *               comments:
 *                 type: string
 *     responses:
 *       200:
 *         description: Leave reviewed by department head
 *
 * /api/leaves/{id}/hr-review:
 *   patch:
 *     summary: HR review of leave
 *     tags: [Leaves - Review]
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
 *                 enum: [APPROVED, REJECTED]
 *               comments:
 *                 type: string
 *     responses:
 *       200:
 *         description: Leave reviewed by HR
 */

router.get('/pending', requireAuth, requireRole(REVIEWERS), listPendingLeaves);
router.get('/all', requireAuth, requireRole(ADMIN_HR), listAllLeaves);
router.patch('/:id/dept-review', requireAuth, requireRole(['ADMIN', 'DEPARTMENT_HEAD']), validateDto(reviewLeaveDto), deptHeadApprove);
router.patch('/:id/hr-review',   requireAuth, requireRole(['ADMIN', 'HR']),              validateDto(reviewLeaveDto), hrApprove);

/**
 * @swagger
 * /api/leaves/instant-employee:
 *   post:
 *     summary: Grant instant leave to employee
 *     tags: [Leaves - Instant]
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
 *         description: Instant leave granted
 *
 * /api/leaves/instant-group:
 *   post:
 *     summary: Grant instant leave to group
 *     tags: [Leaves - Instant]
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
 *         description: Instant leave granted to group
 */

router.post('/instant-employee', requireAuth, requireRole(ADMIN_HR_DH), validateDto(instantEmployeeLeaveDto), grantInstantEmployeeLeave);
router.post('/instant-group', requireAuth, requireRole(ADMIN_HR_DH), validateDto(instantGroupLeaveDto), grantInstantGroupLeave);

module.exports = router;
