import { useState } from 'react';
import ExpenseForm from './ExpenseForm.jsx';
import { paiseToRupees } from '../utils/money.js';

function memberId(member) {
  return typeof member === 'string' ? member : member._id;
}

export default function ExpensesPanel({
  group, expenses, loading, error, onRefresh, onSave, onDelete, busy, formErrors, formMessage,
}) {
  const [editing, setEditing] = useState(null);
  const memberNames = new Map(group.members.map((member) => [member._id, member.name]));

  async function save(payload) {
    await onSave(payload, editing);
    setEditing(null);
  }

  return (
    <div className="expenses-layout">
      <section className="panel expense-editor">
        <ExpenseForm
          members={group.members}
          expense={editing}
          onSave={save}
          onCancel={() => setEditing(null)}
          busy={busy}
          errors={formErrors}
          message={formMessage}
        />
      </section>
      <section className="expense-list-section">
        <div className="section-heading">
          <div><p className="eyebrow">THE LEDGER</p><h2>Expenses <span className="count-badge">{expenses.length}</span></h2></div>
          <button type="button" className="button button-quiet" onClick={onRefresh} disabled={loading}>↻ Refresh</button>
        </div>
        {loading && <p className="state-message">Loading expenses…</p>}
        {error && <div className="error-card" role="alert"><span>{error}</span><button className="text-button" type="button" onClick={onRefresh}>Try again</button></div>}
        {!loading && !error && expenses.length === 0 && <div className="empty-state"><span className="empty-icon">◷</span><h3>No expenses yet</h3><p>Add the first shared expense to get started.</p></div>}
        <ul className="expense-list">
          {expenses.map((expense) => (
            <li className="expense-card" key={expense._id}>
              <div className="expense-date"><span>{new Date(expense.date).toLocaleDateString(undefined, { day: '2-digit' })}</span><small>{new Date(expense.date).toLocaleDateString(undefined, { month: 'short' })}</small></div>
              <div className="expense-main">
                <strong>{expense.description}</strong>
                <small>Paid by {memberNames.get(memberId(expense.paidBy)) || 'Unknown member'} · split {expense.splitType}</small>
                <small className="expense-shares">{expense.shares.map((share) => `${memberNames.get(memberId(share.member)) || 'Member'} ${paiseToRupees(share.amountPaise, { currency: true })}`).join(' · ')}</small>
              </div>
              <div className="expense-total">{paiseToRupees(expense.amountPaise, { currency: true })}</div>
              <div className="expense-actions">
                <button className="icon-button" type="button" aria-label={`Edit ${expense.description}`} onClick={() => setEditing(expense)}>✎</button>
                <button className="icon-button danger-icon" type="button" aria-label={`Delete ${expense.description}`} onClick={() => onDelete(expense)}>×</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
