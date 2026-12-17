import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createExpense, createSettlement, deleteExpense, getActivity, getApiError,
  getBalances, getGroup, listExpenses, updateExpense,
} from '../api.js';
import ActivityPanel from '../components/ActivityPanel.jsx';
import BalancesPanel from '../components/BalancesPanel.jsx';
import ExpensesPanel from '../components/ExpensesPanel.jsx';
import { rememberGroup } from '../utils/recentGroups.js';

const TABS = ['Expenses', 'Balances', 'Activity'];

export default function Group() {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [groupLoading, setGroupLoading] = useState(true);
  const [groupError, setGroupError] = useState('');
  const [activeTab, setActiveTab] = useState('Expenses');
  const [expenses, setExpenses] = useState([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [expensesError, setExpensesError] = useState('');
  const [balances, setBalances] = useState(null);
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [balancesError, setBalancesError] = useState('');
  const [activity, setActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState([]);
  const [formMessage, setFormMessage] = useState('');
  const [recordingId, setRecordingId] = useState('');
  const [recordError, setRecordError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  const loadExpenses = useCallback(async () => {
    setExpensesLoading(true);
    setExpensesError('');
    try {
      setExpenses(await listExpenses(id));
    } catch (error) {
      setExpensesError(getApiError(error).message);
    } finally {
      setExpensesLoading(false);
    }
  }, [id]);

  const loadBalances = useCallback(async () => {
    setBalancesLoading(true);
    setBalancesError('');
    try {
      setBalances(await getBalances(id));
    } catch (error) {
      setBalancesError(getApiError(error).message);
    } finally {
      setBalancesLoading(false);
    }
  }, [id]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    setActivityError('');
    try {
      setActivity(await getActivity(id));
    } catch (error) {
      setActivityError(getApiError(error).message);
    } finally {
      setActivityLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    setGroupLoading(true);
    setGroupError('');
    getGroup(id).then((loaded) => {
      if (!active) return;
      setGroup(loaded);
      rememberGroup(loaded);
    }).catch((error) => {
      if (active) setGroupError(getApiError(error).message);
    }).finally(() => {
      if (active) setGroupLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    loadExpenses();
    loadBalances();
    loadActivity();
  }, [loadExpenses, loadBalances, loadActivity]);

  async function saveExpense(payload, editing) {
    setSaving(true);
    setFormErrors([]);
    setFormMessage('');
    try {
      if (editing) await updateExpense(id, editing._id, payload);
      else await createExpense(id, payload);
      await Promise.all([loadExpenses(), loadBalances(), loadActivity()]);
    } catch (error) {
      const result = getApiError(error);
      setFormErrors(result.details);
      setFormMessage(result.details.length ? '' : result.message);
      throw new Error(result.details.length ? 'Please fix the highlighted fields.' : result.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeExpense(expense) {
    if (!window.confirm(`Delete “${expense.description}”?`)) return;
    setExpensesError('');
    try {
      await deleteExpense(id, expense._id);
      await Promise.all([loadExpenses(), loadBalances(), loadActivity()]);
    } catch (error) {
      setExpensesError(getApiError(error).message);
    }
  }

  async function recordPayment(suggestion) {
    const key = `${suggestion.from}:${suggestion.to}`;
    setRecordingId(key);
    setRecordError('');
    try {
      await createSettlement(id, {
        from: suggestion.from,
        to: suggestion.to,
        amountPaise: suggestion.amountPaise,
      });
      await Promise.all([loadBalances(), loadActivity()]);
    } catch (error) {
      setRecordError(getApiError(error).message);
    } finally {
      setRecordingId('');
    }
  }

  async function copyInviteLink() {
    setCopyMessage('');
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/g/${id}`);
      setCopyMessage('Invite link copied');
    } catch {
      setCopyMessage('Could not copy link. Copy it from your browser address bar.');
    }
  }

  if (groupLoading) return <main className="group-loading"><p className="state-message">Opening your group…</p></main>;
  if (groupError || !group) {
    return (
      <main className="group-loading">
        <div className="error-card" role="alert"><span>{groupError || 'Group could not be opened.'}</span><Link className="text-button" to="/">Back home</Link></div>
      </main>
    );
  }

  return (
    <main className="group-page">
      <header className="group-header">
        <div className="group-header-left">
          <Link className="brand" to="/">SplitMate<span>.</span></Link>
          <span className="header-divider">/</span>
          <div><p className="eyebrow">SHARED GROUP</p><h1>{group.name}</h1></div>
        </div>
        <div className="group-header-actions">
          <span className="member-count">{group.members.length} members</span>
          <button className="button button-secondary" type="button" onClick={copyInviteLink}>↗ Copy invite link</button>
          {copyMessage && <span className="copy-status" role="status">{copyMessage}</span>}
        </div>
      </header>
      <div className="group-subhead"><span>{group.members.map(({ name }) => name).join(' · ')}</span><Link to="/">← All groups</Link></div>

      <nav className="tab-bar" aria-label="Group sections">
        {TABS.map((tab) => <button key={tab} type="button" className={`tab-button ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)} aria-current={activeTab === tab ? 'page' : undefined}>{tab}</button>)}
      </nav>

      {activeTab === 'Expenses' && (
        <ExpensesPanel
          group={group}
          expenses={expenses}
          loading={expensesLoading}
          error={expensesError}
          onRefresh={loadExpenses}
          onSave={saveExpense}
          onDelete={removeExpense}
          busy={saving}
          formErrors={formErrors}
          formMessage={formMessage}
        />
      )}
      {activeTab === 'Balances' && (
        <BalancesPanel
          data={balances}
          loading={balancesLoading}
          error={balancesError}
          refreshing={balancesLoading}
          onRefresh={loadBalances}
          onRecord={recordPayment}
          recordingId={recordingId}
          recordError={recordError}
        />
      )}
      {activeTab === 'Activity' && <ActivityPanel activity={activity} group={group} loading={activityLoading} error={activityError} onRefresh={loadActivity} />}
      <footer className="site-footer"><span>SplitMate</span><span>Every rupee, accounted for.</span></footer>
    </main>
  );
}
