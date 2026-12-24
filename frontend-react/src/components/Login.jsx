import { useState } from 'react';
import { login } from '../services/api';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async event => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { user } = await login(username, password);
      onLogin(user.username);
    } catch (problem) {
      setError(problem.response?.status === 401
        ? 'The username or the password is wrong.'
        : 'The lab service does not answer on port 5000. Start it and try again.');
      setBusy(false);
    }
  };

  return (
    <main className="desk">
      <form className="sheet" onSubmit={submit}>
        <p className="print"><span>Security Lab</span><span>React client</span></p>
        <h1>Sign in</h1>
        <p>Vulnerable on purpose. Use it on your own computer, with fictional data.</p>
        <div>
          <label htmlFor="username">Username</label>
          <input id="username" autoComplete="username" autoCapitalize="none" required value={username} onChange={event => setUsername(event.target.value)} />
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <div className="secret">
            <input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
            <button type="button" aria-pressed={visible} aria-label="Show password" onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        {error && <p className="note error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
