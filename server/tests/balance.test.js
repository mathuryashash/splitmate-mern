import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBalances, splitEqually, suggestSettlements } from '../src/services/balance.js';

test('splitEqually allocates leftover paise in selected member order', () => {
  assert.deepEqual(splitEqually(10000, ['first', 'second', 'third']), [
    { member: 'first', amountPaise: 3334 },
    { member: 'second', amountPaise: 3333 },
    { member: 'third', amountPaise: 3333 },
  ]);
});

test('splitEqually preserves total even when some equal shares are zero paise', () => {
  assert.deepEqual(splitEqually(1, ['first', 'second', 'third']), [
    { member: 'first', amountPaise: 1 },
    { member: 'second', amountPaise: 0 },
    { member: 'third', amountPaise: 0 },
  ]);
});

test('computeBalances nets payer, owed shares, and recorded settlements to zero', () => {
  const members = [{ _id: 'a', name: 'A' }, { _id: 'b', name: 'B' }];
  const expenses = [{
    amountPaise: 10000,
    paidBy: 'a',
    shares: [
      { member: 'a', amountPaise: 5000 },
      { member: 'b', amountPaise: 5000 },
    ],
  }];
  const settlements = [{ from: 'b', to: 'a', amountPaise: 5000 }];

  assert.deepEqual(computeBalances(members, expenses, settlements), [
    { member: members[0], netPaise: 0 },
    { member: members[1], netPaise: 0 },
  ]);
});

test('suggestSettlements produces a zero-sum greedy solution in at most n-1 payments', () => {
  const balances = [
    { member: 'a', netPaise: 800 },
    { member: 'b', netPaise: 200 },
    { member: 'c', netPaise: -300 },
    { member: 'd', netPaise: -700 },
  ];
  const suggestions = suggestSettlements(balances);

  assert.deepEqual(suggestions, [
    { from: 'd', to: 'a', amountPaise: 700 },
    { from: 'c', to: 'a', amountPaise: 100 },
    { from: 'c', to: 'b', amountPaise: 200 },
  ]);
  assert.ok(suggestions.length <= balances.length - 1);
  assert.equal(suggestions.reduce((sum, item) => sum + item.amountPaise, 0), 1000);
});

test('suggestSettlements rejects balances that do not net to zero', () => {
  assert.throws(
    () => suggestSettlements([{ member: 'a', netPaise: 1 }]),
    /Balances must sum to zero/,
  );
});
