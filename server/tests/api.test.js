import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Expense from '../src/models/Expense.js';
import Group from '../src/models/Group.js';
import Settlement from '../src/models/Settlement.js';
import { useTestDatabase } from './helpers/testDatabase.js';

useTestDatabase();

beforeEach(async () => {
  await Promise.all([
    Expense.deleteMany({}),
    Group.deleteMany({}),
    Settlement.deleteMany({}),
  ]);
});

test('group expense balances and settlement flow uses exact paise', async () => {
  const createdGroup = await request(app)
    .post('/api/groups')
    .send({ name: 'Weekend trip', members: ['Ari', 'Bo'] });
  assert.equal(createdGroup.status, 201);
  const group = createdGroup.body.group;
  const [ari, bo] = group.members;
  const fetchedGroup = await request(app).get(`/api/groups/${group._id}`);
  assert.equal(fetchedGroup.status, 200);
  assert.equal(fetchedGroup.body.group._id, group._id);

  const addedExpense = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .send({
      description: 'Lunch',
      amountPaise: 10000,
      paidBy: ari._id,
      splitType: 'equal',
    });
  assert.equal(addedExpense.status, 201);
  assert.deepEqual(addedExpense.body.expense.shares.map((share) => share.amountPaise), [5000, 5000]);

  const beforeSettlement = await request(app).get(`/api/groups/${group._id}/balances`);
  assert.equal(beforeSettlement.status, 200);
  assert.deepEqual(beforeSettlement.body.balances.map(({ netPaise }) => netPaise), [5000, -5000]);
  assert.deepEqual(beforeSettlement.body.suggestions, [
    { from: bo._id, to: ari._id, amountPaise: 5000 },
  ]);

  const payment = await request(app)
    .post(`/api/groups/${group._id}/settlements`)
    .send({ from: bo._id, to: ari._id, amountPaise: 5000 });
  assert.equal(payment.status, 201);

  const afterSettlement = await request(app).get(`/api/groups/${group._id}/balances`);
  assert.deepEqual(afterSettlement.body.balances.map(({ netPaise }) => netPaise), [0, 0]);
  assert.deepEqual(afterSettlement.body.suggestions, []);

  const activity = await request(app).get(`/api/groups/${group._id}/activity`);
  assert.equal(activity.status, 200);
  assert.deepEqual(new Set(activity.body.activity.map(({ type }) => type)), new Set(['expense', 'settlement']));
  assert.equal(activity.body.activity[0].type, 'settlement');
});

test('expense defaults to equal shares across all group members when splitType is omitted', async () => {
  const groupResponse = await request(app)
    .post('/api/groups')
    .send({ name: 'Hotel trip', members: ['Asha', 'Ravi', 'Mina'] });
  assert.equal(groupResponse.status, 201);
  const group = groupResponse.body.group;

  const expenseResponse = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .send({
      description: 'Hotel',
      amountPaise: 900000,
      paidBy: group.members[0]._id,
    });

  assert.equal(expenseResponse.status, 201);
  assert.equal(expenseResponse.body.expense.splitType, 'equal');
  assert.deepEqual(expenseResponse.body.expense.shares.map(({ amountPaise }) => amountPaise), [
    300000,
    300000,
    300000,
  ]);
});

test('group rejects object members with one clear type error and no uniqueness error', async () => {
  const response = await request(app)
    .post('/api/groups')
    .send({ name: 'Weekend trip', members: [{ name: 'Asha' }, { name: 'Ravi' }] });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body.details, [{
    field: 'members',
    message: 'Each member must be a name (string)',
  }]);
});

test('expense CRUD, share validation, membership checks, and unknown IDs', async () => {
  const groupResponse = await request(app)
    .post('/api/groups')
    .send({ name: 'House', members: ['Mina', 'Niko'] });
  const group = groupResponse.body.group;
  const [mina, niko] = group.members;

  const invalid = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .send({
      description: 'Groceries',
      amountPaise: 1000,
      paidBy: mina._id,
      splitType: 'exact',
      shares: [{ member: mina._id, amountPaise: 500 }],
    });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.body.details.some(({ field }) => field === 'shares'));

  const outsiderId = new mongoose.Types.ObjectId().toString();
  const outsideGroup = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .send({
      description: 'Groceries',
      amountPaise: 1000,
      paidBy: mina._id,
      splitType: 'equal',
      memberIds: [mina._id, outsiderId],
    });
  assert.equal(outsideGroup.status, 400);

  const expenseResponse = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .send({
      description: 'Groceries',
      amountPaise: 1000,
      paidBy: mina._id,
      splitType: 'exact',
      shares: [
        { member: mina._id, amountPaise: 400 },
        { member: niko._id, amountPaise: 600 },
      ],
    });
  assert.equal(expenseResponse.status, 201);
  const expenseId = expenseResponse.body.expense._id;

  const edited = await request(app)
    .put(`/api/groups/${group._id}/expenses/${expenseId}`)
    .send({
      description: 'Updated groceries',
      amountPaise: 1000,
      paidBy: niko._id,
      splitType: 'exact',
      shares: [
        { member: mina._id, amountPaise: 600 },
        { member: niko._id, amountPaise: 400 },
      ],
    });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.expense.description, 'Updated groceries');

  const list = await request(app).get(`/api/groups/${group._id}/expenses`);
  assert.equal(list.status, 200);
  assert.equal(list.body.expenses.length, 1);

  const deleted = await request(app).delete(`/api/groups/${group._id}/expenses/${expenseId}`);
  assert.equal(deleted.status, 200);
  assert.deepEqual(deleted.body, { deleted: true });

  const missingGroup = await request(app).get(`/api/groups/${new mongoose.Types.ObjectId()}`);
  assert.equal(missingGroup.status, 404);
  const malformedId = await request(app).get('/api/groups/not-an-id');
  assert.equal(malformedId.status, 400);
  const malformedExpenseId = await request(app)
    .delete(`/api/groups/${group._id}/expenses/not-an-id`);
  assert.equal(malformedExpenseId.status, 400);
});

test('settlement validation rejects overpayment and missing resources', async () => {
  const groupResponse = await request(app)
    .post('/api/groups')
    .send({ name: 'Flatmates', members: ['Omi', 'Pia'] });
  const group = groupResponse.body.group;
  const [omi, pia] = group.members;
  const response = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .send({
      description: 'Utilities',
      amountPaise: 1000,
      paidBy: omi._id,
      splitType: 'equal',
    });
  assert.equal(response.status, 201);

  const excessivePayment = await request(app)
    .post(`/api/groups/${group._id}/settlements`)
    .send({ from: pia._id, to: omi._id, amountPaise: 501 });
  assert.equal(excessivePayment.status, 400);

  const missingExpense = await request(app)
    .delete(`/api/groups/${group._id}/expenses/${new mongoose.Types.ObjectId()}`);
  assert.equal(missingExpense.status, 404);

  const missingGroup = await request(app)
    .post(`/api/groups/${new mongoose.Types.ObjectId()}/settlements`)
    .send({ from: pia._id, to: omi._id, amountPaise: 1 });
  assert.equal(missingGroup.status, 404);
});
