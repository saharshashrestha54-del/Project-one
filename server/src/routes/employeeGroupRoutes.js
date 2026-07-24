const express = require('express');
const router = express.Router();
const {
  listGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  addGroupMembers,
  removeGroupMember
} = require('../controllers/employeeGroupController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validateDto = require('../middleware/validateDto');
const { employeeGroupDto, addEmployeeGroupMembersDto } = require('../dtos/employeeGroup.dto');

const ADMIN_HR_DH = ['ADMIN', 'HR', 'DEPARTMENT_HEAD'];

/**
 * @swagger
 * /api/employee-groups:
 *   get:
 *     summary: List employee groups
 *     tags: [Employee Groups]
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
 *         description: List of employee groups
 *   post:
 *     summary: Create employee group
 *     tags: [Employee Groups]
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
 *         description: Employee group created
 *
 * /api/employee-groups/{id}:
 *   put:
 *     summary: Update employee group
 *     tags: [Employee Groups]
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
 *         description: Employee group updated
 *   delete:
 *     summary: Delete employee group
 *     tags: [Employee Groups]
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
 *         description: Employee group deleted
 *
 * /api/employee-groups/{id}/members:
 *   post:
 *     summary: Add members to employee group
 *     tags: [Employee Groups]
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
 * /api/employee-groups/{id}/members/{employeeId}:
 *   delete:
 *     summary: Remove member from employee group
 *     tags: [Employee Groups]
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

router.get('/', requireAuth, requireRole(ADMIN_HR_DH), listGroups);
router.post('/', requireAuth, requireRole(ADMIN_HR_DH), validateDto(employeeGroupDto), createGroup);
router.put('/:id', requireAuth, requireRole(ADMIN_HR_DH), validateDto(employeeGroupDto), updateGroup);
router.delete('/:id', requireAuth, requireRole(ADMIN_HR_DH), deleteGroup);
router.post('/:id/members', requireAuth, requireRole(ADMIN_HR_DH), validateDto(addEmployeeGroupMembersDto), addGroupMembers);
router.delete('/:id/members/:employeeId', requireAuth, requireRole(ADMIN_HR_DH), removeGroupMember);

module.exports = router;
