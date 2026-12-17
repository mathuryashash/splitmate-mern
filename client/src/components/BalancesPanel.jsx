import { paiseToRupees } from '../utils/money.js';

export default function BalancesPanel({ data, loading, error, refreshing, onRefresh, onRecord, recordingId, recordError }) {
  const memberNames = new Map((data?.balances || []).map(({ member }) => [member._id, member.name]));
  return (
    <section className="balances-panel">
      <div className="section-heading">
        <div><p className="eyebrow">WHERE THINGS STAND</p><h2>Group balances</h2></div>
        <button type="button" className="button button-quiet" onClick={onRefresh} disabled={refreshing}>↻ Refresh</button>
      </div>
      {loading && <p className="state-message">Calculating balances…</p>}
      {error && <div className="error-card" role="alert"><span>{error}</span><button className="text-button" type="button" onClick={onRefresh}>Try again</button></div>}
      {!loading && !error && data && (
        <>
          <div className="balance-grid">
            {data.balances.map(({ member, netPaise }) => (
              <article className="balance-card" key={member._id}>
                <span className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</span>
                <div><strong>{member.name}</strong><small>{netPaise > 0 ? 'gets back' : netPaise < 0 ? 'owes' : 'settled up'}</small></div>
                <strong className={`balance-amount ${netPaise > 0 ? 'positive' : netPaise < 0 ? 'negative' : ''}`}>{paiseToRupees(Math.abs(netPaise), { currency: true })}</strong>
              </article>
            ))}
          </div>
          <div className="suggestions-section">
            <div className="section-heading compact-heading"><div><p className="eyebrow">FEWEST PAYMENTS</p><h3>Settle up</h3></div><span className="suggestion-count">{data.suggestions.length} suggested</span></div>
            {data.suggestions.length === 0 ? (
              <div className="settled-banner"><span>✓</span><strong>Everyone is settled up.</strong><small>No payments needed right now.</small></div>
            ) : (
              <ul className="suggestion-list">
                {data.suggestions.map((suggestion, index) => (
                  <li className="suggestion-card" key={`${suggestion.from}-${suggestion.to}`}>
                    <span className="suggestion-index">{String(index + 1).padStart(2, '0')}</span>
                    <p><strong>{memberNames.get(suggestion.from) || 'Member'}</strong><span> pays </span><strong>{memberNames.get(suggestion.to) || 'Member'}</strong></p>
                    <strong className="suggestion-amount">{paiseToRupees(suggestion.amountPaise, { currency: true })}</strong>
                    <button className="button button-primary button-small" type="button" onClick={() => onRecord(suggestion)} disabled={recordingId === `${suggestion.from}:${suggestion.to}`}>
                      {recordingId === `${suggestion.from}:${suggestion.to}` ? 'Recording…' : 'Record payment'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {recordError && <p className="form-message" role="alert">{recordError}</p>}
          </div>
        </>
      )}
    </section>
  );
}
