import { body, param } from 'express-validator';

const safePositivePaise = (value) => Number.isSafeInteger(value) && value > 0;

export const expenseParams = [
  param('id').isMongoId().withMessage('Group id must be a valid MongoDB id'),
  param('expenseId').optional().isMongoId().withMessage('Expense id must be a valid MongoDB id'),
];

export const createExpense = [
  body('description').isString().trim().notEmpty().withMessage('Description is required')
    .isLength({ max: 240 }).withMessage('Description must be at most 240 characters'),
  body('amountPaise').custom(safePositivePaise)
    .withMessage('Amount must be a positive safe integer number of paise'),
  body('paidBy').isMongoId().withMessage('Payer must be a valid member id'),
  body('splitType').customSanitizer((value) => value === undefined ? 'equal' : value)
    .isIn(['equal', 'exact']).withMessage('Split type must be equal or exact'),
  body('memberIds').if(body('splitType').equals('equal'))
    .optional().isArray({ min: 1 }).withMessage('Equal split members must be a non-empty array')
    .bail().custom((members) => {
      if (new Set(members.map((member) => String(member).toLowerCase())).size !== members.length) {
        throw new Error('Equal split members must be unique');
      }
      return true;
    }),
  body('memberIds.*').if(body('splitType').equals('equal'))
    .isMongoId().withMessage('Each split member must be a valid member id'),
  body('shares').if(body('splitType').equals('exact'))
    .isArray({ min: 1 }).withMessage('Exact shares must be a non-empty array'),
  body('shares.*.member').if(body('splitType').equals('exact'))
    .isMongoId().withMessage('Each share member must be a valid member id'),
  body('shares.*.amountPaise').if(body('splitType').equals('exact'))
    .custom(safePositivePaise).withMessage('Each share must be a positive safe integer number of paise'),
  body('shares').if(body('splitType').equals('exact')).custom((shares, { req }) => {
    if (!Array.isArray(shares)) return true;
    const members = shares.map(({ member }) => String(member).toLowerCase());
    if (new Set(members).size !== members.length) throw new Error('Share members must be unique');
    const total = shares.reduce((sum, { amountPaise }) => sum + amountPaise, 0);
    if (!Number.isSafeInteger(total) || total !== req.body.amountPaise) {
      throw new Error('Share amounts must sum to the expense amount');
    }
    return true;
  }),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO 8601 date'),
];
