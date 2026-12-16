import Expense from '../models/Expense.js';
import Settlement from '../models/Settlement.js';
import { computeBalances, suggestSettlements } from '../services/balance.js';
import { requireGroup } from './helpers.js';

export async function getBalances(req, res) {
  const group = await requireGroup(req.params.id);
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: group._id }),
    Settlement.find({ group: group._id }),
  ]);
  const balances = computeBalances(group.members, expenses, settlements);
  res.json({ balances, suggestions: suggestSettlements(balances) });
}
