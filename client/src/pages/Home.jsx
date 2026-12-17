import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createGroup, getApiError, getGroup } from '../api.js';
import { getRecentGroups, groupIdFromInput, rememberGroup } from '../utils/recentGroups.js';

function fieldErrors(details, field) {
  return details.filter((detail) => detail.field === field || detail.field.startsWith(`${field}.`));
}

export default function Home() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [members, setMembers] = useState(['', '']);
  const [recent, setRecent] = useState(getRecentGroups);
  const [openValue, setOpenValue] = useState('');
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');
  const [openMessage, setOpenMessage] = useState('');
  const [loading, setLoading] = useState(false);

  function updateMember(index, value) {
    setMembers((current) => current.map((member, i) => i === index ? value : member));
  }

  function addMember() {
    if (members.length < 20) setMembers((current) => [...current, '']);
  }

  function removeMember(index) {
    if (members.length > 2) setMembers((current) => current.filter((_, i) => i !== index));
  }

  function enterGroup(group) {
    setRecent(rememberGroup(group));
    navigate(`/g/${group._id}`);
  }

  async function submitGroup(event) {
    event.preventDefault();
    setErrors([]);
    setMessage('');
    setOpenMessage('');
    const cleanedMembers = members.map((member) => member.trim());
    if (cleanedMembers.length < 2 || cleanedMembers.length > 20 || cleanedMembers.some((member) => !member)) {
      setMessage('Add 2–20 members and fill in each name.');
      return;
    }

    setLoading(true);
    try {
      const group = await createGroup({ name: name.trim(), members: cleanedMembers });
      enterGroup(group);
    } catch (error) {
      const apiError = getApiError(error);
      setErrors(apiError.details);
      setMessage(apiError.message);
    } finally {
      setLoading(false);
    }
  }

  async function openGroup(event, id = groupIdFromInput(openValue)) {
    event?.preventDefault();
    setErrors([]);
    setOpenMessage('');
    if (!id) {
      setOpenMessage('Paste a group link or enter a group ID.');
      return;
    }
    setLoading(true);
    try {
      const group = await getGroup(id);
      enterGroup(group);
    } catch (error) {
      const apiError = getApiError(error);
      setErrors(apiError.details);
      setOpenMessage(apiError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="home-page">
      <header className="brand-header">
        <a className="brand" href="/">SplitMate<span>.</span></a>
        <span className="brand-caption">Shared spending, settled simply</span>
      </header>

      <section className="home-hero">
        <p className="eyebrow">LESS MATH, BETTER MEMORIES</p>
        <h1>Good times are<br />better when they add up.</h1>
        <p className="hero-copy">Keep group expenses together and find the simplest way to settle up.</p>
      </section>

      <div className="home-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">NEW LEDGER</p><h2>Create a group</h2></div>
          </div>
          <form onSubmit={submitGroup} noValidate>
            <label className="field">
              <span>Group name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Goa weekend" maxLength="120" />
              {fieldErrors(errors, 'name').map((error, i) => <small className="field-error" key={i}>{error.message}</small>)}
            </label>
            <div className="members-heading">
              <span>Members <small>({members.length}/20)</small></span>
              {fieldErrors(errors, 'members').map((error, i) => <small className="field-error" key={i}>{error.message}</small>)}
            </div>
            <div className="member-inputs">
              {members.map((member, index) => (
                <div className="member-input-row" key={index}>
                  <span className="member-number">{String(index + 1).padStart(2, '0')}</span>
                  <input aria-label={`Member ${index + 1} name`} value={member} onChange={(event) => updateMember(index, event.target.value)} placeholder={`Member ${index + 1}`} maxLength="80" />
                  <button className="icon-button" type="button" aria-label={`Remove member ${index + 1}`} onClick={() => removeMember(index)} disabled={members.length <= 2}>×</button>
                </div>
              ))}
            </div>
            <button type="button" className="text-button" onClick={addMember} disabled={members.length >= 20}>＋ Add another member</button>
            {message && <p className="form-message" role="alert">{message}</p>}
            <button className="button button-primary button-wide" type="submit" disabled={loading}>
              {loading ? 'Opening your group…' : 'Create group'} <span aria-hidden="true">→</span>
            </button>
          </form>
        </section>

        <aside className="home-side">
          <section className="panel open-panel">
            <p className="eyebrow">ALREADY HAVE ONE?</p>
            <h2>Open a group</h2>
            <p className="muted-copy">Paste an invite link or enter the group ID.</p>
            <form onSubmit={openGroup}>
              <label className="field">
                <span className="visually-hidden">Group link or ID</span>
                <input value={openValue} onChange={(event) => setOpenValue(event.target.value)} placeholder="Paste link or group ID" />
              </label>
              <button className="button button-secondary button-wide" type="submit" disabled={loading}>Open group <span aria-hidden="true">→</span></button>
            </form>
            {openMessage && <p className="form-message" role="alert">{openMessage}</p>}
          </section>

          {recent.length > 0 && (
            <section className="recent-section">
              <div className="recent-title"><h2>Recently opened</h2><span>{recent.length}</span></div>
              <ul className="recent-list">
                {recent.map((group) => (
                  <li key={group.id}>
                    <button className="recent-link" type="button" onClick={(event) => openGroup(event, group.id)} disabled={loading}>
                      <span className="recent-avatar">{group.name?.slice(0, 1).toUpperCase() || 'G'}</span>
                      <span className="recent-info"><strong>{group.name || 'Shared group'}</strong><small>{group.id}</small></span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <footer className="site-footer"><span>SplitMate</span><span>Made for sharing the tab.</span></footer>
    </main>
  );
}
