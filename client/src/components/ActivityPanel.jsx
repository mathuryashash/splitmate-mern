import { paiseToRupees } from '../utils/money.js';

export default function ActivityPanel({ activity, group, loading, error, onRefresh }) {
  const names = new Map(group.members.map((member) => [member._id, member.name]));
  const nameOf = (id) => names.get(typeof id === 'string' ? id : id?._id) || 'A member';
  return (
    <section className="activity-section">
      <div className="section-heading">
        <div><p className="eyebrow">EVERYTHING IN ONE PLACE</p><h2>Group activity</h2></div>
        <button type="button" className="button button-quiet" onClick={onRefresh} disabled={loading}>↻ Refresh</button>
      </div>
      {loading && <p className="state-message">Loading activity…</p>}
      {error && <div className="error-card" role="alert"><span>{error}</span><button className="text-button" type="button" onClick={onRefresh}>Try again</button></div>}
      {!loading && !error && activity.length === 0 && <div className="empty-state"><span className="empty-icon">⌁</span><h3>Nothing here yet</h3><p>Expenses and payments will appear here.</p></div>}
      <ol className="activity-list">
        {activity.map((item) => (
          <li className="activity-item" key={`${item.type}-${item._id}`}>
            <span className={`activity-icon ${item.type}`}>{item.type === 'expense' ? '−' : '↔'}</span>
            <div className="activity-copy">
              {item.type === 'expense'
                ? <><strong>{item.description}</strong><small>{nameOf(item.paidBy)} added an expense</small></>
                : <><strong>{nameOf(item.from)} paid {nameOf(item.to)}</strong><small>Payment recorded</small></>}
              <small>{new Date(item.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small>
            </div>
            <strong className="activity-amount">{paiseToRupees(item.amountPaise, { currency: true })}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
