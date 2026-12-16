import { body, param } from 'express-validator';

export const groupIdParam = [
  param('id').isMongoId().withMessage('Group id must be a valid MongoDB id'),
];

export const createGroup = [
  body('name').isString().trim().notEmpty().withMessage('Group name is required')
    .isLength({ max: 120 }).withMessage('Group name must be at most 120 characters'),
  body('members').isArray({ min: 2, max: 20 })
    .withMessage('A group must have between 2 and 20 members'),
  body('members').custom((members) => {
    if (!Array.isArray(members)) return true;
    if (members.some((name) => typeof name !== 'string')) {
      throw new Error('Each member must be a name (string)');
    }
    const trimmedNames = members.map((name) => name.trim());
    if (trimmedNames.some((name) => name.length === 0)) {
      throw new Error('Member names must not be empty');
    }
    if (trimmedNames.some((name) => name.length > 80)) {
      throw new Error('Member names must be at most 80 characters');
    }
    const names = trimmedNames.map((name) => name.toLocaleLowerCase());
    if (new Set(names).size !== names.length) throw new Error('Member names must be unique within a group');
    return true;
  }),
];
