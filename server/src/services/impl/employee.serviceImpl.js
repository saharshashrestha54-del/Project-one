const bcrypt = require('bcryptjs');
const employeeModel = require('../../models/employeeModel');
const userModel = require('../../models/userModel');
const logger = require('../../utils/logger');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const { validatePassword } = require('../../config/passwordUtils');

const EmployeeService = require('../employee.service');

class EmployeeServiceImpl extends EmployeeService {
  async createEmployee(input, requestingUserId = null, requestingUserRole = null) {
    const {
      name, email, password, first_name, last_name, phone,
      position, basic_salary, bank_account, bank_name, join_date, date_of_birth,
      tenant_id, branch_id, department_id,
      contract_type, contract_document,
      qualification_certificate, qualification_document,
      shift_id, role, ssf_number, cit_number, cit_contribution_amount
    } = input;

    const validation = validatePassword(password, email);
    if (!validation.valid) {
      throw new BadRequestError(validation.message);
    }

const requestedRole = role || 'EMPLOYEE';
    const isPrivilegedCreator = ['ADMIN', 'SUPER_ADMIN'].includes(requestingUserRole);
    if (requestedRole !== 'EMPLOYEE' && !isPrivilegedCreator) {
      throw new ForbiddenError('Only administrators can assign elevated roles');
    }

if (requestingUserId && requestingUserRole && !isPrivilegedCreator) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH') {
        if (branch_id && Number(branch_id) !== scope.branchId) {
          throw new ForbiddenError('You can only create employees within your own branch');
        }
      } else if (scope.scope === 'DEPARTMENT') {
        if ((branch_id && Number(branch_id) !== scope.branchId) ||
            (department_id && Number(department_id) !== scope.departmentId)) {
          throw new ForbiddenError('You can only create employees within your own department');
        }
      }
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw new BadRequestError('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const prisma = require('../../lib/prisma');

const result = await prisma.$transaction(async (tx) => {
      const globalRole = role || 'EMPLOYEE';

const user = await tx.users.create({
        data: {
          tenant_id: tenant_id ? Number(tenant_id) : null,
          name,
          email,
          password: hashedPassword,
          role: globalRole,
          is_verified: false, 
          password_history: { set: [hashedPassword] }
        }
      });

      const employee = await tx.employees.create({
        data: {
          user_id: user.id,
          tenant_id: tenant_id ? Number(tenant_id) : null,
          branch_id: branch_id ? Number(branch_id) : null,
          department_id: department_id ? Number(department_id) : null,
          phone: phone || null,
          position,
          basic_salary: Number(basic_salary),
          bank_account: bank_account || null,
          bank_name: bank_name || null,
          join_date: new Date(join_date),
          date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
          contract_type,
          contract_document: contract_document || null,
          qualification_certificate: qualification_certificate || null,
          qualification_document: qualification_document || null,
          shift_id: shift_id ? Number(shift_id) : null,
          ssf_number: ssf_number || null,
          cit_number: cit_number || null,
          cit_contribution_amount: cit_contribution_amount !== undefined ? Number(cit_contribution_amount) : 0
        },
        include: {
          users: {
            select: {
              name: true,
              email: true,
              role: true,
              user_branch_roles: true
            }
          },
          department: true,
          branch: true,
          shift: true
        }
      });

      await tx.salary_history.create({
        data: {
          employee_id: employee.id,
          basic_salary: Number(basic_salary),
          increment_date: new Date(join_date),
          reason: 'Initial Placement',
          notes: 'Employee hired/registered with this initial basic salary.'
        }
      });

      const branchRole = await tx.user_branch_roles.create({
        data: {
          user_id: user.id,
          branch_id: branch_id ? Number(branch_id) : null,
          department_id: role === 'DEPARTMENT_HEAD' && department_id ? Number(department_id) : null,
          role: role || 'EMPLOYEE'
        }
      });

      employee.users.user_branch_roles = [branchRole];

      const empName = employee.users?.name || ''
      return {
        user,
        employee: {
          ...employee,
          first_name: empName.split(' ')[0] || '',
          last_name: empName.split(' ').slice(1).join(' ') || '',
          email: employee.users?.email || '',
          role: branchRole.role,
          department: employee.department?.name || '',
          branch: employee.branch?.name || ''
        }
      };
    });

    return result;
  }

  async listEmployees(tenantId, filters = {}) {
    const { page, limit, ...otherFilters } = filters
    return await employeeModel.list(tenantId, { ...otherFilters, page, limit });
  }

  async updateEmployee(id, input, requestingTenantId, requestingUserId = null, requestingUserRole = null) {
    
    const existing = await employeeModel.findById(id);
    if (!existing) throw new NotFoundError('Employee not found');
    if (requestingTenantId && existing.tenant_id !== Number(requestingTenantId)) {
      throw new ForbiddenError('You do not have permission to modify this employee');
    }

if (requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH' && existing.branch_id !== scope.branchId) {
        throw new ForbiddenError('You do not have permission to modify employees outside your branch');
      }
      if (scope.scope === 'DEPARTMENT' && existing.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to modify employees outside your department');
      }
    }

    const updateInput = { ...input };
    const salaryIncrementReason = updateInput.salary_increment_reason;
    const salaryIncrementNotes = updateInput.salary_increment_notes;
    delete updateInput.salary_increment_reason;
    delete updateInput.salary_increment_notes;

    const updated = await employeeModel.update(id, updateInput);
    if (!updated) throw new NotFoundError('Employee not found');

    if (input.basic_salary !== undefined && Number(input.basic_salary) !== Number(existing.basic_salary)) {
      const prisma = require('../../lib/prisma');
      const historyCount = await prisma.salary_history.count({
        where: { employee_id: Number(id) }
      });

      if (historyCount === 0) {
        await prisma.salary_history.create({
          data: {
            employee_id: Number(id),
            basic_salary: Number(existing.basic_salary),
            increment_date: new Date(existing.join_date),
            reason: 'Initial Placement',
            notes: 'Starting basic salary before first revision.'
          }
        });
      }

      await prisma.salary_history.create({
        data: {
          employee_id: Number(id),
          basic_salary: Number(input.basic_salary),
          increment_date: new Date(),
          reason: salaryIncrementReason || 'Salary Revision',
          notes: salaryIncrementNotes || null
        }
      });

      if (requestingUserId) {
        const auditLogService = require('./auditLog.serviceImpl');
        await auditLogService.logAction(
          requestingUserId,
          'SALARY_INCREMENT',
          'employees',
          Number(id),
          {
            employeeId: Number(id),
            previousSalary: Number(existing.basic_salary),
            newSalary: Number(input.basic_salary),
            reason: salaryIncrementReason || 'Salary Revision',
            branchId: existing.branch_id,
            departmentId: existing.department_id
          }
        );
      }
    }

    return updated;
  }

  async getSalaryHistory(employeeId, requestingTenantId) {
    const existing = await employeeModel.findById(employeeId);
    if (!existing) throw new NotFoundError('Employee not found');
    if (requestingTenantId && existing.tenant_id !== Number(requestingTenantId)) {
      throw new ForbiddenError('Access denied');
    }

    const prisma = require('../../lib/prisma');
    return await prisma.salary_history.findMany({
      where: { employee_id: Number(employeeId) },
      orderBy: { increment_date: 'desc' }
    });
  }

  async terminateEmployee(id, reason, termination_date, requestingTenantId, requestingUserId = null, requestingUserRole = null) {
    
    const existing = await employeeModel.findById(id);
    if (!existing) throw new NotFoundError('Employee not found');
    if (requestingTenantId && existing.tenant_id !== Number(requestingTenantId)) {
      throw new ForbiddenError('You do not have permission to terminate this employee');
    }

if (requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH' && existing.branch_id !== scope.branchId) {
        throw new ForbiddenError('You do not have permission to terminate employees outside your branch');
      }
      if (scope.scope === 'DEPARTMENT' && existing.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to terminate employees outside your department');
      }
    }

    const prisma = require('../../lib/prisma');
    return await prisma.$transaction(async (tx) => {
      const employee = await employeeModel.terminate(id, reason, termination_date, tx);
      if (!employee) throw new NotFoundError('Employee not found');

      if (employee.user_id) {
        await userModel.deactivate(employee.user_id, tx);
      }

      return employee;
    });
  }

  async getMyEmployeeProfile(userId) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) throw new NotFoundError('Employee profile not found');
    return employee;
  }

  async updateMyEmployeeProfile(userId, input) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) throw new NotFoundError('Employee profile not found');

    const updated = await employeeModel.update(employee.id, input);
    if (!updated) throw new NotFoundError('Employee not found during update');

    return updated;
  }

  async listActiveEmployees(tenantId, filters = {}) {
    const { page, limit, ...otherFilters } = filters
    return await employeeModel.listActive(tenantId, { ...otherFilters, page, limit });
  }

  async getTenantStructure(tenantId) {
    return await employeeModel.getStructureByTenant(tenantId);
  }

  async getTodayBirthdays(userId, tenantId, userRole = 'EMPLOYEE', filters = {}) {
    const prisma = require('../../lib/prisma');

    const today = new Date();
    const daysRange = [];
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kathmandu',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });

    const todayStr = formatter.format(today); 
    const [todayYear, todayMonth, todayDay] = todayStr.split('-').map(Number);
    const todayMmDd = `${String(todayMonth).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`;

    for (let i = 0; i <= 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const formatted = formatter.format(d);
      const [_, m, day] = formatted.split('-');
      daysRange.push(`${m}-${day}`);
    }

    let whereClause = `e.tenant_id = $1 AND e.is_active = true AND e.date_of_birth IS NOT NULL`;
    const params = [Number(tenantId)];

    if (filters.branchId && filters.departmentId) {
      whereClause += ` AND e.branch_id = $2 AND e.department_id = $3`;
      params.push(Number(filters.branchId), Number(filters.departmentId));
    } else if (filters.branchId) {
      whereClause += ` AND e.branch_id = $2`;
      params.push(Number(filters.branchId));
    } else if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN' || userRole === 'HR') {
      
    } else {
      
      const employee = await prisma.employees.findFirst({
        where: { user_id: Number(userId) },
        select: { branch_id: true }
      });
      if (employee && employee.branch_id) {
        whereClause += ` AND e.branch_id = $2`;
        params.push(Number(employee.branch_id));
      } else {
        return { birthdays: [], upcoming: [] };
      }
    }

    const sqlQuery = `
      SELECT e.id, e.position, e.date_of_birth, e.profile_picture, u.name
      FROM employees e
      JOIN users u ON e.user_id = u.id
      WHERE ${whereClause}
        AND to_char(e.date_of_birth, 'MM-DD') = ANY($${params.length + 1})
    `;
    params.push(daysRange);

    const employeesList = await prisma.$queryRawUnsafe(sqlQuery, ...params);
    if (!Array.isArray(employeesList) || employeesList.length === 0) return { birthdays: [], upcoming: [] };

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const birthdayEmployees = [];
    const upcomingEmployees = [];

    for (const emp of employeesList) {
      const dob = new Date(emp.date_of_birth);
      const dobFormatted = formatter.format(dob); 
      const [_, dobMonthStr, dobDayStr] = dobFormatted.split('-');
      const dobMonth = Number(dobMonthStr) - 1;
      const dobDay = Number(dobDayStr);

      const empMmDd = `${dobMonthStr}-${dobDayStr}`;
      const isToday = empMmDd === todayMmDd;

      if (isToday) {
        birthdayEmployees.push(emp);
      } else {
        upcomingEmployees.push({
          ...emp,
          dateStr: `${monthNames[dobMonth]} ${dobDay}`
        });
      }
    }

    return {
      birthdays: birthdayEmployees.map(emp => ({
        id: emp.id,
        name: emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`.trim(),
        position: emp.position,
        profile_picture: emp.profile_picture
      })),
      upcoming: upcomingEmployees.map(emp => ({
        id: emp.id,
        name: emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`.trim(),
        position: emp.position,
        profile_picture: emp.profile_picture,
        dateStr: emp.dateStr,
        date_of_birth: emp.date_of_birth
      }))
    };
  }

  async getEmployeeByUserId(userId) {
    return await employeeModel.findByUserId(userId);
  }

  async getEmployeeById(id, requestingTenantId) {
    const employee = await employeeModel.findById(id);
    if (!employee) throw new NotFoundError('Employee not found');
    if (requestingTenantId && employee.tenant_id !== Number(requestingTenantId)) {
      throw new ForbiddenError('You do not have permission to view this employee');
    }
    return employee;
  }
}

module.exports = new EmployeeServiceImpl();