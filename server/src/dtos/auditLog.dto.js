const auditLogResponseDto = (log) => ({
  id: log.id,
  action: log.action,
  entity: log.entity,
  entity_id: log.entity_id,
  metadata: log.metadata,
  created_at: log.created_at,
  users: log.users
    ? {
        id: log.users.id,
        name: log.users.name,
        email: log.users.email,
        role: log.users.user_branch_roles?.[0]?.role || log.users.role,
      }
    : null,
});

module.exports = {
  auditLogResponseDto
};
