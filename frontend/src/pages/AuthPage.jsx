import { useState } from 'react';
import { KeyRound, LogIn, Send, UserCheck } from 'lucide-react';
import { api } from '../api.js';

const EMPTY = { rollNo: '', personalEmail: '', activationCode: '', password: '', confirm: '' };

export default function AuthPage({ onLogin, notice }) {
  const [tab, setTab] = useState('login');
  const [login, setLogin] = useState({ username: '', password: '' });
  const [act, setAct] = useState(EMPTY);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const bind = (state, setState, key) => ({
    value: state[key],
    onChange: (e) => setState({ ...state, [key]: e.target.value }),
  });

  const switchTab = (next) => {
    setTab(next);
    setError('');
    setSuccess('');
  };

  const run = async (action) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = (e) => {
    e.preventDefault();
    run(async () => {
      const username = login.username.trim();
      try {
        const res = await api.login({ username, password: login.password });
        onLogin(res, username);
      } catch (err) {
        // Spring answers a wrong password with a generic 401.
        if (err.status === 401) throw new Error('Wrong roll number/email or password.');
        throw err;
      }
    });
  };

  const requestCode = () =>
    run(async () => {
      const rollNo = act.rollNo.trim();
      if (!rollNo) throw new Error('Enter your roll number first.');
      const message = await api.requestActivationCode(rollNo);
      setSuccess(`${message} The code is valid for 10 minutes.`);
    });

  const submitActivation = (e) => {
    e.preventDefault();
    run(async () => {
      if (act.password !== act.confirm) throw new Error('Passwords do not match.');
      const rollNo = act.rollNo.trim();
      const message = await api.activate({
        rollNo,
        personalEmail: act.personalEmail.trim(),
        password: act.password,
        activationCode: act.activationCode.trim(),
      });
      setAct(EMPTY);
      setLogin({ username: rollNo, password: '' });
      setTab('login');
      setSuccess(`${message}. You can log in now.`);
    });
  };

  return (
    <div className="card narrow">
      <h1>{tab === 'login' ? 'Welcome back' : 'Activate your account'}</h1>
      <div className="tabs">
        <button className={tab === 'login' ? 'active' : ''} onClick={() => switchTab('login')}>
          <LogIn size={16} /> Login
        </button>
        <button className={tab === 'activate' ? 'active' : ''} onClick={() => switchTab('activate')}>
          <UserCheck size={16} /> Activate
        </button>
      </div>

      {notice && !error && !success && <p className="alert warn" role="alert">{notice}</p>}
      {error && <p className="alert error" role="alert">{error}</p>}
      {success && <p className="alert ok" role="status">{success}</p>}

      {tab === 'login' ? (
        <form onSubmit={submitLogin}>
          <label>
            Roll number or email
            <input required autoComplete="username" autoCapitalize="none" {...bind(login, setLogin, 'username')} />
            <small className="muted">Students use roll number. Wardens and admins use email.</small>
          </label>
          <label>
            Password
            <input type="password" required autoComplete="current-password" {...bind(login, setLogin, 'password')} />
          </label>
          <button className="btn primary block" disabled={busy}>
            <LogIn size={18} /> {busy ? 'Signing in…' : 'Login'}
          </button>
        </form>
      ) : (
        <form onSubmit={submitActivation}>
          <label>
            Roll number
            <input required autoCapitalize="none" {...bind(act, setAct, 'rollNo')} />
          </label>
          <button type="button" className="btn block" disabled={busy} onClick={requestCode}>
            <Send size={18} /> Request activation code
          </button>
          <label>
            Activation code (from your warden)
            <input required autoComplete="one-time-code" {...bind(act, setAct, 'activationCode')} />
          </label>
          <label>
            Personal email
            <input type="email" required autoComplete="email" {...bind(act, setAct, 'personalEmail')} />
          </label>
          <label>
            New password
            <input type="password" required minLength={6} autoComplete="new-password" {...bind(act, setAct, 'password')} />
          </label>
          <label>
            Confirm password
            <input type="password" required autoComplete="new-password" {...bind(act, setAct, 'confirm')} />
          </label>
          <button className="btn primary block" disabled={busy}>
            <KeyRound size={18} /> {busy ? 'Please wait…' : 'Activate account'}
          </button>
        </form>
      )}
    </div>
  );
}
