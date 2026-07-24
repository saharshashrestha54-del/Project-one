const prisma = require('../lib/prisma')

const getUserScope = async (userId, userRole) => {

if (['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
    return { scope: 'GLOBAL' }
  }

const roleRecords = await prisma.user_branch_roles.findMany({
    where: { user_id: Number(userId) }
  })

  if (roleRecords.length > 0) {
    
    const hrRecord = roleRecords.find(r => r.role === 'HR')
    if (hrRecord) {
      return {
        scope: 'BRANCH',
        branchId: hrRecord.branch_id
      }
    }

    const dhRecord = roleRecords.find(r => r.role === 'DEPARTMENT_HEAD')
    if (dhRecord) {
      return {
        scope: 'DEPARTMENT',
        branchId: dhRecord.branch_id,
        departmentId: dhRecord.department_id
      }
    }
  }

if (userRole === 'HR') {
    return { scope: 'GLOBAL' }
  }

  return { scope: 'EMPLOYEE' }
}

module.exports = { getUserScope }
