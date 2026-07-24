const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getEmployeeAllowances,
  assignAllowanceToEmployee,
  updateEmployeeAllowance,
  deleteEmployeeAllowance
} = require('../controllers/employeeAllowanceController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validateDto = require('../middleware/validateDto');
const { assignEmployeeAllowanceDto, updateEmployeeAllowanceDto } = require('../dtos/employeeAllowance.dto');

const ADMIN = ['ADMIN', 'SUPER_ADMIN'];
const ADMIN_HR = ['ADMIN', 'SUPER_ADMIN', 'HR'];
const MANAGERS = ['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD'];

router.use(requireAuth);

router.get('/', requireRole(MANAGERS), getEmployeeAllowances);
router.post('/', requireRole(ADMIN), validateDto(assignEmployeeAllowanceDto), assignAllowanceToEmployee);
router.put('/:id', requireRole(ADMIN), validateDto(updateEmployeeAllowanceDto), updateEmployeeAllowance);
router.delete('/:id', requireRole(ADMIN), deleteEmployeeAllowance);

module.exports = router;
