'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from '../../lib/useRouter';
import { countWords, minWords } from '../../lib/training';
import { Icon } from '../../components/Icons';
import LinkedText from '../../components/LinkedText';
import VideoPreview from '../../components/VideoPreview';

async function send(id, method, body) {
  const res = await fetch(`/api/training/${id}/complete`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  }).catch(() => null);
  if (res?.ok) return '';
  const data = res ? await res.json().catch(() => ({})) : {};
  return data.error || 'That did not save. Try again.';
}

/** A text box that only takes typing: paste and drag-and-drop are both refused. */
function TypedOnly({ id, value, onChange, onBlocked }) {
  const ref = useRef(null);
  const blocked = useRef(onBlocked);
  blocked.current = onBlocked;

  // The native event also covers menu pastes that never fire a paste event.
  useEffect(() => {
    const el = ref.current;
    const refuse = (e) => {
      if (/^insertFrom(Paste|Drop|Yank)/.test(e.inputType || '')) {
        e.preventDefault();
        blocked.current();
      }
    };
    el.addEventListener('beforeinput', refuse);
    return () => el.removeEventListener('beforeinput', refuse);
  }, []);

  const refuse = (e) => {
    e.preventDefault();
    onBlocked();
  };

  return (
    <textarea
      ref={ref}
      id={id}
      className="textarea"
      rows={6}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onPaste={refuse}
      onDrop={refuse}
      autoComplete="off"
    />
  );
}

/** A video or a question: both are finished by writing something. */
function WrittenItem({ item }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const words = countWords(text);
  const needed = minWords(item);
  const video = item.kind === 'VIDEO';

  async function finish(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const problem = await send(item.id, 'POST', { learned: text });
    setBusy(false);
    if (problem) setError(problem);
    else router.refresh();
  }

  return (
    <div className="list-row">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row" style={{ gap: 10 }}>
          <b>{item.title}</b>
          {item.done && <span className="chip green">done</span>}
        </div>
        {item.description && <small style={{ whiteSpace: 'pre-wrap' }}><LinkedText text={item.description} /></small>}
        {video && (
          <div style={{ marginTop: 14 }}>
            <VideoPreview url={item.videoUrl} title={item.title} />
          </div>
        )}

        {item.done ? item.learned && (
          <div style={{ marginTop: 16, maxWidth: 560 }}>
            <span className="field-label">{video ? 'What you learnt' : 'Your answer'}</span>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {item.learned}
            </p>
          </div>
        ) : (
          <form onSubmit={finish} style={{ marginTop: 16, maxWidth: 560 }}>
            <label className="field-label" htmlFor={`learned-${item.id}`}>
              {!video ? 'Your answer' : needed ? 'What did you learn?' : 'What did you learn? — optional'}
            </label>
            <TypedOnly
              id={`learned-${item.id}`}
              value={text}
              onChange={(next) => {
                setText(next);
                setError('');
              }}
              onBlocked={() => setError('Pasting is off here. Type it in your own words.')}
            />
            <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
              <span className="hint" style={{ margin: 0 }}>
                {needed > 1 && `${words} of ${needed} words`}
              </span>
              <button className="btn btn-primary btn-sm" disabled={busy || words < needed}>
                {busy && <Icon.spinner width={13} height={13} />}
                Mark as complete
              </button>
            </div>
            {error && <p className="error-line" role="alert">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}

function TaskItem({ item }) {
  const router = useRouter();
  const [done, setDone] = useState(item.done);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle(next) {
    setDone(next);
    setBusy(true);
    setError('');
    const problem = await send(item.id, next ? 'POST' : 'DELETE');
    setBusy(false);
    if (problem) {
      setDone(!next);
      setError(problem);
    } else router.refresh();
  }

  return (
    <div className="list-row">
      <label className="check">
        <input type="checkbox" checked={done} disabled={busy} onChange={(e) => toggle(e.target.checked)} />
        <span className="box">
          <Icon.check width={12} height={12} strokeWidth={2.6} />
        </span>
        <span className="label">
          <b>{item.title}</b>
          {item.description && <small style={{ whiteSpace: 'pre-wrap' }}><LinkedText text={item.description} /></small>}
          {error && <span className="error-line" role="alert">{error}</span>}
        </span>
      </label>
    </div>
  );
}

export default function TrainingList({ items }) {
  return (
    <div className="bordered-list">
      {items.map((item) =>
        item.kind !== 'TASK' ? <WrittenItem key={item.id} item={item} /> : <TaskItem key={item.id} item={item} />,
      )}
    </div>
  );
}
