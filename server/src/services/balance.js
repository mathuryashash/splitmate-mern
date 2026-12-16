function memberId(member) {
  const id = member && typeof member === 'object'
    ? member._id ?? member.id ?? member.member
    : member;
  if (id === undefined || id === null || String(id).length === 0) {
    throw new TypeError('Every ledger entry must reference a member');
  }
  return String(id);
}

function requirePaise(value, field) {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`${field} must be a safe integer number of paise`);
  }
  return value;
}

function addPaise(current, amount, field) {
  const total = current + amount;
  return requirePaise(total, field);
}

export function splitEqually(amountPaise, selectedMembers) {
  requirePaise(amountPaise, 'amountPaise');
  if (amountPaise <= 0) throw new RangeError('amountPaise must be greater than zero');
  if (!Array.isArray(selectedMembers) || selectedMembers.length === 0) {
    throw new TypeError('selectedMembers must be a non-empty array');
  }

  const ids = selectedMembers.map(memberId);
  if (new Set(ids).size !== ids.length) {
    throw new TypeError('selectedMembers must not contain duplicate members');
  }

  const basePaise = Math.floor(amountPaise / ids.length);
  const remainderPaise = amountPaise % ids.length;
  return ids.map((member, index) => ({
    member,
    amountPaise: basePaise + (index < remainderPaise ? 1 : 0),
  }));
}

export function computeBalances(members, expenses, settlements) {
  if (!Array.isArray(members) || !Array.isArray(expenses) || !Array.isArray(settlements)) {
    throw new TypeError('members, expenses, and settlements must be arrays');
  }

  const balances = new Map();
  for (const member of members) {
    const id = memberId(member);
    if (balances.has(id)) throw new TypeError(`Duplicate member in group: ${id}`);
    balances.set(id, 0);
  }

  const apply = (member, amount, field) => {
    const id = memberId(member);
    if (!balances.has(id)) throw new TypeError(`${field} references a member outside the group`);
    balances.set(id, addPaise(balances.get(id), amount, field));
  };

  for (const expense of expenses) {
    const amount = requirePaise(expense.amountPaise, 'expense.amountPaise');
    if (amount <= 0) throw new RangeError('expense.amountPaise must be greater than zero');
    apply(expense.paidBy, amount, 'expense.paidBy');
    if (!Array.isArray(expense.shares)) throw new TypeError('expense.shares must be an array');
    let sharedTotal = 0;
    for (const share of expense.shares) {
      const shareAmount = requirePaise(share.amountPaise, 'expense.share.amountPaise');
      if (shareAmount < 0) throw new RangeError('expense share cannot be negative');
      sharedTotal = addPaise(sharedTotal, shareAmount, 'expense.shares total');
      apply(share.member, -shareAmount, 'expense.share.member');
    }
    if (sharedTotal !== amount) {
      throw new RangeError('expense shares must sum to expense.amountPaise');
    }
  }

  for (const settlement of settlements) {
    const amount = requirePaise(settlement.amountPaise, 'settlement.amountPaise');
    if (amount <= 0) throw new RangeError('settlement.amountPaise must be greater than zero');
    if (memberId(settlement.from) === memberId(settlement.to)) {
      throw new TypeError('Settlement sender and receiver must be different members');
    }
    apply(settlement.from, amount, 'settlement.from');
    apply(settlement.to, -amount, 'settlement.to');
  }

  return members.map((member) => ({
    member,
    netPaise: balances.get(memberId(member)),
  }));
}

export function suggestSettlements(balances) {
  if (!Array.isArray(balances)) throw new TypeError('balances must be an array');

  let total = 0;
  const debtors = [];
  const creditors = [];
  for (const balance of balances) {
    const amount = requirePaise(balance.netPaise, 'balance.netPaise');
    total = addPaise(total, amount, 'balances total');
    if (amount < 0) debtors.push({ id: memberId(balance.member), remaining: -amount });
    if (amount > 0) creditors.push({ id: memberId(balance.member), remaining: amount });
  }
  if (total !== 0) throw new RangeError('Balances must sum to zero');

  debtors.sort((a, b) => b.remaining - a.remaining);
  creditors.sort((a, b) => b.remaining - a.remaining);

  const suggestions = [];
  let debtorIndex = 0;
  let creditorIndex = 0;
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amountPaise = Math.min(debtor.remaining, creditor.remaining);
    suggestions.push({ from: debtor.id, to: creditor.id, amountPaise });
    debtor.remaining -= amountPaise;
    creditor.remaining -= amountPaise;
    if (debtor.remaining === 0) debtorIndex += 1;
    if (creditor.remaining === 0) creditorIndex += 1;
  }
  return suggestions;
}
