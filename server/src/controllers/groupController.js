import Group from '../models/Group.js';

export async function createGroup(req, res) {
  const group = await Group.create({
    name: req.body.name,
    members: req.body.members.map((name) => ({ name })),
  });
  res.status(201).json({ group });
}

export async function getGroup(req, res) {
  const group = await Group.findById(req.params.id);
  if (!group) {
    const error = new Error('Group not found');
    error.status = 404;
    throw error;
  }
  res.json({ group });
}
