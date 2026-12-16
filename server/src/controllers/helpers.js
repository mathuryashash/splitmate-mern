import Group from '../models/Group.js';

export async function requireGroup(groupId) {
  const group = await Group.findById(groupId);
  if (!group) {
    const error = new Error('Group not found');
    error.status = 404;
    throw error;
  }
  return group;
}

export function requireGroupMembers(group, memberIds) {
  const allowed = new Set(group.members.map((member) => member._id.toString()));
  const outside = memberIds.find((id) => !allowed.has(id.toString()));
  if (outside) {
    const error = new Error('All referenced members must belong to this group');
    error.status = 400;
    error.details = [{ field: 'members', message: error.message }];
    throw error;
  }
}
