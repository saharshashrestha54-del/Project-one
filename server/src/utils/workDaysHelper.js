const prisma = require('../lib/prisma');
const systemSettingsModel = require('../models/systemSettingsModel');

async function getEmployeeWorkDays(employeeId, tenantId) {
  if (!employeeId) {
    return await systemSettingsModel.getSetting(`${tenantId || 'default'}_work_days`) || [0, 1, 2, 3, 4, 5];
  }

if (!prisma || !prisma.employee_group_members) {
    return await systemSettingsModel.getSetting(`${tenantId || 'default'}_work_days`) || [0, 1, 2, 3, 4, 5];
  }

const memberships = await prisma.employee_group_members.findMany({
    where: { employee_id: Number(employeeId) },
    select: { group_id: true }
  });
  
  if (memberships.length > 0) {
    for (const m of memberships) {
      const groupWorkDays = await systemSettingsModel.getSetting(`group_${m.group_id}_work_days`);
      if (groupWorkDays && Array.isArray(groupWorkDays)) {
        return groupWorkDays;
      }
    }
  }
  
  return await systemSettingsModel.getSetting(`${tenantId || 'default'}_work_days`) || [0, 1, 2, 3, 4, 5];
}

module.exports = {
  getEmployeeWorkDays
};
