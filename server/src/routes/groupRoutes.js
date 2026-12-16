import { Router } from 'express';
import { validateRequest } from '../middleware/validateRequest.js';
import { groupIdParam, createGroup as validateCreateGroup } from '../validators/groupValidators.js';
import { expenseParams, createExpense as validateExpense } from '../validators/expenseValidators.js';
import { settlementParams, createSettlement as validateSettlement } from '../validators/settlementValidators.js';
import * as groups from '../controllers/groupController.js';
import * as expenses from '../controllers/expenseController.js';
import * as balances from '../controllers/balanceController.js';
import * as settlements from '../controllers/settlementController.js';
import * as activity from '../controllers/activityController.js';

const router = Router();

router.post('/', validateCreateGroup, validateRequest, groups.createGroup);
router.get('/:id', groupIdParam, validateRequest, groups.getGroup);
router.get('/:id/expenses', groupIdParam, validateRequest, expenses.listExpenses);
router.post('/:id/expenses', expenseParams, validateExpense, validateRequest, expenses.createExpense);
router.put('/:id/expenses/:expenseId', expenseParams, validateExpense, validateRequest, expenses.updateExpense);
router.delete('/:id/expenses/:expenseId', expenseParams, validateRequest, expenses.deleteExpense);
router.get('/:id/balances', groupIdParam, validateRequest, balances.getBalances);
router.post('/:id/settlements', settlementParams, validateSettlement, validateRequest, settlements.createSettlement);
router.get('/:id/activity', groupIdParam, validateRequest, activity.getActivity);

export default router;
