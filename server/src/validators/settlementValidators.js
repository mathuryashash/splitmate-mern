import { body, param } from 'express-validator';

export const settlementParams = [
  param('id').isMongoId().withMessage('Group id must be a valid MongoDB id'),
];

export const createSettlement = [
  body('from').isMongoId().withMessage('Sender must be a valid member id'),
  body('to').isMongoId().withMessage('Receiver must be a valid member id'),
  body('to').custom((to, { req }) => {
    if (to === req.body.from) throw new Error('Settlement sender and receiver must be different');
    return true;
  }),
  body('amountPaise').custom((value) => Number.isSafeInteger(value) && value > 0)
    .withMessage('Amount must be a positive safe integer number of paise'),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO 8601 date'),
];
