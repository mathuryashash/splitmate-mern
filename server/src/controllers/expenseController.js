import Expense from '../models/Expense.js';
import { splitEqually } from '../services/balance.js';
import { requireGroup, requireGroupMembers } from './helpers.js';

function expenseFields(body, group, existingDate) {
  const splitType = body.splitType ?? 'equal';
  const memberIds = splitType === 'equal'
    ? body.memberIds || group.members.map((member) => member._id.toString())
    : body.shares.map((share) => share.member);
  requireGroupMembers(group, [body.paidBy, ...memberIds]);

  const shares = splitType === 'equal'
    ? splitEqually(body.amountPaise, memberIds)
    : body.shares;
  return {
    group: group._id,
    description: body.description,
    amountPaise: body.amountPaise,
    paidBy: body.paidBy,
    splitType,
    shares,
    date: body.date || existingDate || new Date(),
  };
}

export async function listExpenses(req, res) {
  const group = await requireGroup(req.params.id);
  const expenses = await Expense.find({ group: group._id }).sort({ date: -1, _id: -1 });
  res.json({ expenses });
}

export async function createExpense(req, res) {
  const group = await requireGroup(req.params.id);
  const expense = await Expense.create(expenseFields(req.body, group));
  res.status(201).json({ expense });
}

export async function updateExpense(req, res) {
  const group = await requireGroup(req.params.id);
  const expense = await Expense.findOne({ _id: req.params.expenseId, group: group._id });
  if (!expense) {
    const error = new Error('Expense not found');
    error.status = 404;
    throw error;
  }
  expense.set(expenseFields(req.body, group, expense.date));
  await expense.save();
  res.json({ expense });
}

export async function deleteExpense(req, res) {
  const group = await requireGroup(req.params.id);
  const expense = await Expense.findOneAndDelete({ _id: req.params.expenseId, group: group._id });
  if (!expense) {
    const error = new Error('Expense not found');
    error.status = 404;
    throw error;
  }
  res.json({ deleted: true });
}
