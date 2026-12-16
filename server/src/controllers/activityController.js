import Expense from '../models/Expense.js';
import Settlement from '../models/Settlement.js';
import { requireGroup } from './helpers.js';

export async function getActivity(req, res) {
  const group = await requireGroup(req.params.id);
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: group._id }).lean(),
    Settlement.find({ group: group._id }).lean(),
  ]);
  const activity = [
    ...expenses.map((item) => ({ ...item, type: 'expense' })),
    ...settlements.map((item) => ({ ...item, type: 'settlement' })),
  ].sort((a, b) => b.date - a.date || b._id.toString().localeCompare(a._id.toString()));
  res.json({ activity });
}
