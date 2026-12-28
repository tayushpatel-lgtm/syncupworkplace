'use client';

import { useState } from 'react';
import { useRouter } from '../../../lib/useRouter';
import { MIN_LEARNED_WORDS, youtubeId } from '../../../lib/training';
import { Icon } from '../../../components/Icons';
import { Card, Empty, Modal, Person } from '../../../components/ui';
import DepartmentPicker from '../../../components/DepartmentPicker';
import VideoPreview from '../../../components/VideoPreview';

const KIND_LABEL = { TASK: 'Task', VIDEO: 'Video', QUESTION: 'Written answer' };

const BLANK = { title: '', description: '', kind: 'TASK', videoUrl: '', wordLimit: true, department: '' };

async function call(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  }).catch(() => null);
  if (res?.ok) return '';
  const data = res ? await res.json().catch(() => ({})) : {};
  return data.error || 'That did not save. Try again.';
}

function ModuleForm({ initial = BLANK, departments, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (patch) => setForm((cur) => ({ ...cur, ...patch }));
  const badLink = form.kind === 'VIDEO' && form.videoUrl.trim() && !youtubeId(form.videoUrl);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const problem = await onSubmit(form);
    setBusy(false);
    if (problem) setError(problem);
    else setForm((cur) => ({ ...BLANK, kind: cur.kind, department: cur.department }));
  }

  return (
    <form onSubmit={submit}>
      <div className="grid-3" style={{ gap: 18 }}>
        <div>
          <label className="field-label">TITLE</label>
          <input
            className="input"
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="How we screen a CV"
            required
          />
        </div>
        <div>
          <label className="field-label">TYPE</label>
          <select className="select" value={form.kind} onChange={(e) => set({ kind: e.target.value })}>
            <option value="TASK">Task</option>
            <option value="VIDEO">YouTube video</option>
            <option value="QUESTION">Written answer</option>
          </select>
        </div>
        <div>
          <label className="field-label">FOR</label>
          <DepartmentPicker
            value={form.department}
            departments={departments}
            onChange={(department) => set({ department })}
            emptyLabel="Everyone"
          />
        </div>
      </div>

      {form.kind === 'VIDEO' && (
        <div style={{ marginTop: 18 }}>
          <label className="field-label">YOUTUBE LINK</label>
          <input
            className="input"
            value={form.videoUrl}
            onChange={(e) => set({ videoUrl: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=…"
            required
          />
          {badLink ? (
            <p className="error-line">That is not a YouTube video link.</p>
          ) : (
            <p className="hint" style={{ fontSize: 12 }}>
              Public or unlisted.
            </p>
          )}
          <label className="check" style={{ marginTop: 14 }}>
            <input
              type="checkbox"
              checked={form.wordLimit}
              onChange={(e) => set({ wordLimit: e.target.checked })}
            />
            <span className="box">
              <Icon.check width={12} height={12} strokeWidth={2.6} />
            </span>
            <span className="label">
              <b>Ask for at least {MIN_LEARNED_WORDS} words</b>
              <small>Turn this off to make the notes optional.</small>
            </span>
          </label>
          {youtubeId(form.videoUrl) && (
            <div style={{ marginTop: 14 }}>
              <VideoPreview url={form.videoUrl} title={form.title} />
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        <label className="field-label">DETAILS — OPTIONAL</label>
        <textarea
          className="textarea"
          value={form.description}
          onChange={(e) => set({ description: e.target.value })}
        />
      </div>

      <div className="row end" style={{ marginTop: 20, gap: 8 }}>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" disabled={busy || !!badLink}>
          {busy && <Icon.spinner width={14} height={14} />}
          {submitLabel}
        </button>
      </div>
      {error && <p className="error-line" role="alert">{error}</p>}
    </form>
  );
}

export default function TrainingManager({ modules, team, departments }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [viewingId, setViewingId] = useState(null);
  const viewing = team.find((p) => p.id === viewingId);

  function finishedBy(id) {
    const due = team.filter((p) => p.items.some((i) => i.id === id));
    return `${due.filter((p) => p.items.find((i) => i.id === id).done).length} of ${due.length} done`;
  }

  async function save(url, method, form) {
    const problem = await call(url, method, form);
    if (!problem) {
      setEditing(null);
      router.refresh();
    }
    return problem;
  }

  async function remove() {
    setBusy(true);
    setError('');
    const problem = await call(`/api/training/${deleting.id}`, 'DELETE');
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setDeleting(null);
    router.refresh();
  }

  return (
    <>
      <Card glyph="plus" title="Add a module" description="A task to tick off, a YouTube video to watch, or a question to answer in writing.">
        <ModuleForm
          departments={departments}
          submitLabel="Add module"
          onSubmit={(form) => save('/api/training', 'POST', form)}
        />
      </Card>

      <Card title="Modules">
        {modules.length === 0 ? (
          <Empty>Nothing added yet.</Empty>
        ) : (
          <div className="bordered-list">
            {modules.map((m) => (
              <div key={m.id} className="list-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{m.title}</b>
                  <small>
                    {KIND_LABEL[m.kind]} · {m.department || 'Everyone'} · {finishedBy(m.id)}
                  </small>
                </div>
                <button className="btn-icon" onClick={() => setEditing(m)} title="Edit" aria-label={`Edit ${m.title}`}>
                  <Icon.edit width={15} height={15} />
                </button>
                <button
                  className="btn-icon danger"
                  onClick={() => {
                    setError('');
                    setDeleting(m);
                  }}
                  title="Delete"
                  aria-label={`Delete ${m.title}`}
                >
                  <Icon.trash width={15} height={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {modules.length > 0 && (
        <Card title="Progress" description="Click anyone to read what they wrote.">
          <table className="table">
            <thead>
              <tr>
                <th>PERSON</th>
                <th className="right">DONE</th>
              </tr>
            </thead>
            <tbody>
              {team.map((p) => {
                const done = p.items.filter((i) => i.done).length;
                return (
                  <tr key={p.id} className="row-link" onClick={() => setViewingId(p.id)}>
                    <td>
                      <Person name={p.name} sub={p.department || 'No department'} />
                    </td>
                    <td className="num right">
                      <span className={`chip ${p.items.length && done === p.items.length ? 'green' : ''}`}>
                        {done} of {p.items.length}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit module" wide>
        {editing && (
          <ModuleForm
            key={editing.id}
            initial={editing}
            departments={departments}
            submitLabel="Save changes"
            onSubmit={(form) => save(`/api/training/${editing.id}`, 'PATCH', form)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete ${deleting.title}?` : ''}
        description="This also deletes everyone's completion and what they wrote for it. It cannot be undone."
      >
        <div className="row end" style={{ gap: 8 }}>
          <button className="btn" onClick={() => setDeleting(null)}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={remove} disabled={busy}>
            {busy && <Icon.spinner width={14} height={14} />}
            Delete module
          </button>
        </div>
        {error && <p className="error-line" role="alert">{error}</p>}
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewingId(null)} title={viewing?.name} wide>
        {viewing && (
          <div className="bordered-list">
            {viewing.items.length === 0 && <Empty>No modules for this person.</Empty>}
            {viewing.items.map((i) => (
              <div key={i.id} className="list-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{i.title}</b>
                  {i.learned && (
                    <p style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                      {i.learned}
                    </p>
                  )}
                </div>
                <span className={`chip ${i.done ? 'green' : ''}`}>{i.done ? i.completedOn : 'not done'}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
