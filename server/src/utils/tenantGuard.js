const ForbiddenError = require('../exceptions/ForbiddenError');
const NotFoundError = require('../exceptions/NotFoundError');

const isSuperAdmin = (role) => role === 'SUPER_ADMIN';

const resolveRecordTenantId = (record) => {
  if (record == null) return null;
  if (record.tenant_id != null) return Number(record.tenant_id);
  if (record.employee && record.employee.tenant_id != null) {
    return Number(record.employee.tenant_id);
  }
  return null;
};

const assertTenantOwnership = (record, tenantId, opts = {}) => {
  const { role = null, entity = 'record', action = 'access' } = opts;

  if (!record) {
    throw new NotFoundError(`${capitalize(entity)} not found`);
  }

if (isSuperAdmin(role) || tenantId == null) {
    return record;
  }

  const recordTenantId = resolveRecordTenantId(record);

if (recordTenantId == null || recordTenantId !== Number(tenantId)) {
    throw new ForbiddenError(`You do not have permission to ${action} this ${entity}`);
  }

  return record;
};

const capitalize = (s) => (s && s.length ? s[0].toUpperCase() + s.slice(1) : s);

module.exports = { assertTenantOwnership, resolveRecordTenantId };
