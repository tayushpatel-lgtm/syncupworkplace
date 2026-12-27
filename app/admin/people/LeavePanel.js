'use client';

import { useState } from 'react';
import { Icon } from '../../../components/Icons';

/**
 * Decides where someone's unfinished tasks go. Used when removing a person,
 * and afterwards for anyone already gone who still holds tasks.
 */
export default function LeavePanel({ person, colleagues, onBack, onDone }) {
  const count = person.unfinishedTasks;
  const what = `${count} unfinished task${count === 1 ? '' : 's'}`;
  const [action, setAction] = useState('transfer');
  const [toId, setToId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const receiver = colleagues.find((p) => p.id === toId);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch(`/api/people/${person.id}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: count ? action : 'delete', toId, deactivate: person.active }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(data.error || 'That did not save. Try again.');
      return;
    }
    const moved = `${data.count} task${data.count === 1 ? '' : 's'}`;
    const outcome = !data.count ? '' : action === 'transfer' ? `${moved} moved to ${receiver.name}.` : `${moved} deleted.`;
    onDone([person.active ? `${person.name} can no longer sign in.` : '', outcome].filter(Boolean).join(' '));
  }

  return (
    <form onSubmit={submit}>
      {count > 0 && (
        <div className="check-stack" role="radiogroup" aria-label={`What happens to the ${what}`}>
          <label className="check">
            <input type="radio" name="leave-tasks" checked={action === 'transfer'} onChange={() => setAction('transfer')} />
            <span className="box" style={{ borderRadius: 999 }}>
              <Icon.check width={12} height={12} strokeWidth={2.6} />
            </span>
            <span className="label">
              <b>Transfer {what} to someone else</b>
            </span>
          </label>
          {action === 'transfer' && (
            <select
              className="select"
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              aria-label="Transfer tasks to"
              required
            >
              <option value="">Choose a person</option>
              {colleagues.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.department ? ` · ${p.department}` : ''} · {p.openTasks} open
                </option>
              ))}
            </select>
          )}
          <label className="check">
            <input type="radio" name="leave-tasks" checked={action === 'delete'} onChange={() => setAction('delete')} />
            <span className="box" style={{ borderRadius: 999 }}>
              <Icon.check width={12} height={12} strokeWidth={2.6} />
            </span>
            <span className="label">
              <b>Delete {what}</b>
              <small>Files attached to them are deleted too. This cannot be undone.</small>
            </span>
          </label>
        </div>
      )}

      <div className="row end" style={{ marginTop: 24, gap: 8 }}>
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-danger" disabled={busy || (count > 0 && action === 'transfer' && !toId)}>
          {busy && <Icon.spinner width={14} height={14} />}
          {person.active ? `Remove ${person.name}` : action === 'transfer' ? 'Transfer tasks' : 'Delete tasks'}
        </button>
      </div>
      {error && <p className="error-line" role="alert">{error}</p>}
    </form>
  );
}
