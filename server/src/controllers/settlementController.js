import Expense from '../models/Expense.js';
import Settlement from '../models/Settlement.js';
import { computeBalances } from '../services/balance.js';
import { requireGroup, requireGroupMembers } from './helpers.js';

export async function createSettlement(req, res) {
  const group = await requireGroup(req.params.id);
  requireGroupMembers(group, [req.body.from, req.body.to]);

  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: group._id }),
    Settlement.find({ group: group._id }),
  ]);
  const balances = computeBalances(group.members, expenses, settlements);
  const debtor = balances.find(({ member }) => member._id.equals(req.body.from));
  const creditor = balances.find(({ member }) => member._id.equals(req.body.to));
  if (debtor.netPaise >= 0 || creditor.netPaise <= 0
      || req.body.amountPaise > Math.min(-debtor.netPaise, creditor.netPaise)) {
    const error = new Error('Settlement amount exceeds the current debt between these members');
    error.status = 400;
    error.details = [{ field: 'amountPaise', message: error.message }];
    throw error;
  }

  const settlement = await Settlement.create({
    group: group._id,
    from: req.body.from,
    to: req.body.to,
    amountPaise: req.body.amountPaise,
    date: req.body.date,
  });
  res.status(201).json({ settlement });
}
