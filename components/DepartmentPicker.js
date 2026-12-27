'use client';

import { useState } from 'react';
import { useRouter } from '../lib/useRouter';
import { Icon } from './Icons';

/**
 * Pick a department, or add a missing one on the spot. A new one joins the
 * company-wide list straight away, so it shows up everywhere else too.
 */
export default function DepartmentPicker({ value, departments, onChange, emptyLabel = 'No department' }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // A legacy or just-added value that isn't in the managed list yet still
  // needs to show up, so editing never silently blanks someone's department.
  const options = value && !departments.includes(value) ? [value, ...departments] : departments;

  function stop() {
    setAdding(false);
    setName('');
    setError('');
  }

  async function create() {
    const wanted = name.trim();
    if (!wanted || busy) return;
    const existing = departments.find((d) => d.toLowerCase() === wanted.toLowerCase());
    if (existing) {
      onChange(existing);
      stop();
      return;
    }
    setBusy(true);
    setError('');
    const res = await fetch('/api/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: wanted }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(data.error || 'Could not add that department.');
      return;
    }
    onChange(wanted);
    stop();
    router.refresh();
  }

  if (adding) {
    return (
      <>
        <div className="row" style={{ gap: 6 }}>
          <input
            className="input"
            style={{ minWidth: 0 }}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              // This sits inside other forms, so Enter must not submit those.
              if (e.key === 'Enter') {
                e.preventDefault();
                create();
              }
              if (e.key === 'Escape') stop();
            }}
            placeholder="New department"
            aria-label="New department name"
            autoFocus
          />
          <button
            type="button"
            className="btn-icon"
            onClick={create}
            disabled={!name.trim() || busy}
            title="Add department"
            aria-label="Add department"
          >
            {busy ? <Icon.spinner width={16} height={16} /> : <Icon.check width={16} height={16} />}
          </button>
          <button type="button" className="btn-icon" onClick={stop} title="Cancel" aria-label="Cancel new department">
            <Icon.close width={16} height={16} />
          </button>
        </div>
        {error && <p className="error-line">{error}</p>}
      </>
    );
  }

  return (
    <div className="row" style={{ gap: 6 }}>
      <select
        className="select"
        style={{ minWidth: 0 }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Department"
      >
        <option value="">{emptyLabel}</option>
        {options.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="btn"
        style={{ flex: 'none', padding: '11px 12px' }}
        onClick={() => setAdding(true)}
        title="Add a new department"
        aria-label="Add a new department"
      >
        <Icon.plus width={17} height={17} />
      </button>
    </div>
  );
}
