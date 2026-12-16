import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import Expense from '../src/models/Expense.js';
import Group from '../src/models/Group.js';
import Settlement from '../src/models/Settlement.js';
import { validateRequest } from '../src/middleware/validateRequest.js';
import { createGroup } from '../src/validators/groupValidators.js';
import { createExpense } from '../src/validators/expenseValidators.js';
import { createSettlement } from '../src/validators/settlementValidators.js';

const memberId = () => new mongoose.Types.ObjectId();

function validationApp(validators) {
  const app = express();
  app.use(express.json());
  app.post('/validate', validators, validateRequest, (req, res) => res.sendStatus(204));
  return app;
}

test('Group requires 2-20 uniquely named members', async () => {
  const tooFew = new Group({ name: 'Trip', members: [{ name: 'A' }] });
  const duplicate = new Group({ name: 'Trip', members: [{ name: 'Alex' }, { name: ' alex ' }] });

  await assert.rejects(tooFew.validate(), (error) => Boolean(error.errors.members));
  await assert.rejects(duplicate.validate(), (error) => Boolean(error.errors.members));
});

test('Expense stores integer paise and requires shares to sum to its amount', async () => {
  const a = memberId();
  const b = memberId();
  const expense = new Expense({
    group: new mongoose.Types.ObjectId(),
    description: 'Lunch',
    amountPaise: 10000,
    paidBy: a,
    splitType: 'exact',
    shares: [{ member: a, amountPaise: 3334 }, { member: b, amountPaise: 3333 }],
  });

  await assert.rejects(expense.validate(), (error) => Boolean(error.errors.shares));
  expense.shares[1].amountPaise = 6666;
  await expense.validate();
});

test('Settlement requires distinct members and positive integer paise', async () => {
  const member = memberId();
  const settlement = new Settlement({
    group: new mongoose.Types.ObjectId(),
    from: member,
    to: member,
    amountPaise: 1.5,
  });

  await assert.rejects(settlement.validate(), (error) => (
    Boolean(error.errors.to) && Boolean(error.errors.amountPaise)
  ));
});

test('group request validator returns field details for invalid names and member count', async () => {
  const response = await request(validationApp(createGroup))
    .post('/validate')
    .send({ name: ' ', members: ['Solo'] });

  assert.equal(response.status, 400);
  assert.ok(response.body.details.some(({ field }) => field === 'name'));
  assert.ok(response.body.details.some(({ field }) => field === 'members'));
});

test('expense request validator rejects unsafe paise and mismatched exact shares', async () => {
  const response = await request(validationApp(createExpense))
    .post('/validate')
    .send({
      description: 'Dinner',
      amountPaise: Number.MAX_SAFE_INTEGER + 1,
      paidBy: '507f1f77bcf86cd799439011',
      splitType: 'exact',
      shares: [{ member: '507f1f77bcf86cd799439011', amountPaise: 1 }],
    });

  assert.equal(response.status, 400);
  assert.ok(response.body.details.some(({ field }) => field === 'amountPaise'));
});

test('settlement request validator rejects self-payments', async () => {
  const response = await request(validationApp(createSettlement))
    .post('/validate')
    .send({
      from: '507f1f77bcf86cd799439011',
      to: '507f1f77bcf86cd799439011',
      amountPaise: 100,
    });

  assert.equal(response.status, 400);
  assert.ok(response.body.details.some(({ field }) => field === 'to'));
});
