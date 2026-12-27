'use client';

import { useState } from 'react';
import { useRouter } from '../../lib/useRouter';
import { Icon } from '../../components/Icons';
import GoogleButton from './GoogleButton';

export default function LoginForm({ next = '/', google = false, passwords = true, problem = '' }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || 'Could not sign in.');
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <b>SYNCUP</b>
          <span>SIGN IN</span>
        </div>

        {problem && <p className="error-line" role="alert">{problem}</p>}
        {google && <GoogleButton next={next} style={{ width: '100%', marginBottom: passwords ? 24 : 0 }} />}

        {passwords && <form onSubmit={submit}>
        <label className="field-label" htmlFor="email">
          WORK EMAIL
        </label>
        <input
          id="email"
          className="input"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@syncup.in"
          required
        />

        <label className="field-label" htmlFor="password">
          PASSWORD
        </label>
        <input
          id="password"
          className="input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy && <Icon.spinner width={14} height={14} />}
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        {error && <p className="error-line">{error}</p>}
        </form>}
      </div>
    </div>
  );
}
