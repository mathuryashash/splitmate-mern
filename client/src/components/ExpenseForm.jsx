import { useEffect, useState } from 'react';
import { paiseToRupees, rupeesToPaise } from '../utils/money.js';

function getMemberId(member) {
  return typeof member === 'string' ? member : member._id;
}

function getShareAmount(expense, memberId) {
  return expense?.shares?.find((share) => getMemberId(share.member) === memberId)?.amountPaise;
}

function fieldErrors(errors, field) {
  return errors.filter(({ field: name }) => name === field || name.startsWith(`${field}.`));
}

export default function ExpenseForm({ members, expense, onSave, onCancel, busy, errors, message }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState('equal');
  const [selected, setSelected] = useState([]);
  const [shareAmounts, setShareAmounts] = useState({});
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const allIds = members.map(({ _id }) => _id);
    setDescription(expense?.description || '');
    setAmount(expense ? paiseToRupees(expense.amountPaise) : '');
    setPaidBy(expense ? getMemberId(expense.paidBy) : allIds[0] || '');
    setSplitType(expense?.splitType || 'equal');
    setSelected(expense?.splitType === 'equal' && expense.shares
      ? expense.shares.map((share) => getMemberId(share.member))
      : allIds);
    setShareAmounts(Object.fromEntries(allIds.map((id) => {
      const paise = getShareAmount(expense, id);
      return [id, paise === undefined ? '' : paiseToRupees(paise)];
    })));
    setLocalError('');
  }, [expense, members]);

  function toggleMember(id) {
    setSelected((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  }

  async function submit(event) {
    event.preventDefault();
    setLocalError('');
    try {
      const amountPaise = rupeesToPaise(amount);
      if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Amount must be greater than zero.');
      const payload = {
        description: description.trim(),
        amountPaise,
        paidBy,
        splitType,
      };
      if (splitType === 'equal') {
        if (selected.length === 0) throw new Error('Select at least one member to split this expense.');
        payload.memberIds = selected;
      } else {
        payload.shares = members.map(({ _id }) => {
          if (!shareAmounts[_id]) throw new Error('Enter a share for every group member.');
          return { member: _id, amountPaise: rupeesToPaise(shareAmounts[_id]) };
        });
        const sum = payload.shares.reduce((total, share) => total + share.amountPaise, 0);
        if (sum !== amountPaise) throw new Error('Exact shares must add up to the expense total.');
      }
      await onSave(payload);
    } catch (error) {
      setLocalError(error.message);
    }
  }

  return (
    <form className="expense-form" onSubmit={submit} noValidate>
      <div className="form-section-title">
        <div><p className="eyebrow">{expense ? 'UPDATE LEDGER' : 'NEW ENTRY'}</p><h3>{expense ? 'Edit expense' : 'Add an expense'}</h3></div>
        {expense && <button className="text-button" type="button" onClick={onCancel}>Cancel edit</button>}
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Description</span>
          <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Dinner, groceries…" maxLength="240" required />
          {fieldErrors(errors, 'description').map((error, index) => <small className="field-error" key={index}>{error.message}</small>)}
        </label>
        <label className="field">
          <span>Amount (₹)</span>
          <div className="input-prefix"><span>₹</span><input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required /></div>
          {fieldErrors(errors, 'amountPaise').map((error, index) => <small className="field-error" key={index}>{error.message}</small>)}
        </label>
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Paid by</span>
          <select value={paidBy} onChange={(event) => setPaidBy(event.target.value)} required>
            {members.map((member) => <option value={member._id} key={member._id}>{member.name}</option>)}
          </select>
          {fieldErrors(errors, 'paidBy').map((error, index) => <small className="field-error" key={index}>{error.message}</small>)}
        </label>
        <fieldset className="field split-choice">
          <legend>Split method</legend>
          <label><input type="radio" name="splitType" value="equal" checked={splitType === 'equal'} onChange={() => setSplitType('equal')} /> Equally</label>
          <label><input type="radio" name="splitType" value="exact" checked={splitType === 'exact'} onChange={() => setSplitType('exact')} /> Exact amounts</label>
        </fieldset>
      </div>
      {splitType === 'equal' ? (
        <fieldset className="member-picker">
          <legend>Split among</legend>
          <div className="member-checks">
            {members.map((member) => (
              <label className="check-pill" key={member._id}>
                <input type="checkbox" checked={selected.includes(member._id)} onChange={() => toggleMember(member._id)} />
                <span>{member.name}</span>
              </label>
            ))}
          </div>
          {fieldErrors(errors, 'members').map((error, index) => <small className="field-error" key={index}>{error.message}</small>)}
        </fieldset>
      ) : (
        <fieldset className="member-picker">
          <legend>Exact share per member (₹)</legend>
          <div className="exact-share-grid">
            {members.map((member) => (
              <label className="field" key={member._id}>
                <span>{member.name}</span>
                <div className="input-prefix"><span>₹</span><input inputMode="decimal" value={shareAmounts[member._id] || ''} onChange={(event) => setShareAmounts((current) => ({ ...current, [member._id]: event.target.value }))} placeholder="0.00" /></div>
              </label>
            ))}
          </div>
          {fieldErrors(errors, 'shares').map((error, index) => <small className="field-error" key={index}>{error.message}</small>)}
        </fieldset>
      )}
      {(localError || message) && <p className="form-message" role="alert">{localError || message}</p>}
      {errors.filter(({ field }) => !['description', 'amountPaise', 'paidBy', 'members', 'shares'].includes(field)).map((error, index) => (
        <p className="form-message" role="alert" key={index}>{error.message}</p>
      ))}
      <button className="button button-primary" type="submit" disabled={busy}>
        {busy ? 'Saving…' : expense ? 'Save changes' : 'Add expense'} <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
