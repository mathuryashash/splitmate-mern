import { body, param } from 'express-validator';

export const groupIdParam = [
  param('id').isMongoId().withMessage('Group id must be a valid MongoDB id'),
];

export const createGroup = [
  body('name').isString().trim().notEmpty().withMessage('Group name is required')
    .isLength({ max: 120 }).withMessage('Group name must be at most 120 characters'),
  body('members').isArray({ min: 2, max: 20 })
    .withMessage('A group must have between 2 and 20 members'),
  body('members.*').isString().trim().notEmpty()
    .withMessage('Member names must not be empty')
    .isLength({ max: 80 }).withMessage('Member names must be at most 80 characters'),
  body('members').custom((members) => {
    if (!Array.isArray(members)) return true;
    const names = members.map((name) => typeof name === 'string' ? name.trim().toLocaleLowerCase() : name);
    if (new Set(names).size !== names.length) throw new Error('Member names must be unique within a group');
    return true;
  }),
];
