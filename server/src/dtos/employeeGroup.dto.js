const { z } = require('zod');

const employeeGroupResponseDto = (g) => ({
  id: g.id,
  name: g.name,
  description: g.description,
  created_by: g.created_by,
  creator_name: g.creator?.name || null,
  member_count: g.members?.length ?? 0,
  shift_id: g.shift_id || null,
  shift: g.shift ? { id: g.shift.id, name: g.shift.name, start_time: g.shift.start_time, end_time: g.shift.end_time } : null,
  members: (g.members || []).map(m => ({
    id: m.employee_id,
    name: `${m.employee?.first_name || ''} ${m.employee?.last_name || ''}`.trim() || m.employee?.users?.name || '',
    department: m.employee?.department?.name || '',
    added_at: m.added_at
  }))
});

const employeeGroupDto = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable()
});

const addEmployeeGroupMembersDto = z.object({
  employee_ids: z.array(z.number())
});

module.exports = {
  employeeGroupResponseDto,
  employeeGroupDto,
  addEmployeeGroupMembersDto
};
