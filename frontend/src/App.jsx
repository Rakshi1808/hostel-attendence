import { useCallback, useEffect, useState } from 'react';
import { Building2, LogOut, Moon, Sun } from 'lucide-react';
import { setUnauthorizedHandler } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import StudentFlowPage from './pages/StudentFlowPage.jsx';
import WardenDashboard from './pages/WardenDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

const KEYS = ['token', 'role', 'accountStatus', 'username'];

const readAuth = () => {
  const auth = Object.fromEntries(KEYS.map((k) => [k, localStorage.getItem(k) || '']));
  return auth.token && auth.role ? auth : null;
};

export default function App() {
  const [theme, setTheme] = useState(() => (localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'));
  const [auth, setAuth] = useState(readAuth);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const logout = useCallback((message = '') => {
    KEYS.forEach((k) => localStorage.removeItem(k));
    setAuth(null);
    setNotice(typeof message === 'string' ? message : '');
  }, []);

  // Registered during render so it exists before any child effect makes a request.
  setUnauthorizedHandler(logout);

  // Keep tabs in sync: logging out (or in) in one tab updates the others.
  useEffect(() => {
    const sync = () => setAuth(readAuth());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const login = ({ token, role }, username) => {
    const next = { token, role: String(role).replace('ROLE_', ''), accountStatus: '', username };
    KEYS.forEach((k) => localStorage.setItem(k, next[k]));
    setNotice('');
    setAuth(next);
  };

  const setAccountStatus = useCallback((accountStatus) => {
    localStorage.setItem('accountStatus', accountStatus);
    setAuth((a) => (a && a.accountStatus !== accountStatus ? { ...a, accountStatus } : a));
  }, []);

  const renderPage = () => {
    if (!auth) return <AuthPage onLogin={login} notice={notice} />;
    if (auth.role === 'STUDENT')
      return <StudentFlowPage auth={auth} onStatus={setAccountStatus} onLogout={logout} />;
    if (auth.role === 'WARDEN') return <WardenDashboard />;
    if (auth.role === 'ADMIN') return <AdminDashboard />;
    return (
      <div className="card narrow">
        <p className="alert error">Unknown role: {auth.role}</p>
        <button className="btn" onClick={() => logout()}>Back to login</button>
      </div>
    );
  };

  return (
    <>
      <header className="navbar">
        <div className="brand">
          <Building2 size={22} />
          <span>Hostel Attendance</span>
        </div>
        <div className="row">
          {auth && (
            <span className="user muted">
              {auth.username} · {auth.role}
            </span>
          )}
          <button
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          {auth && (
            <button className="icon-btn" onClick={() => logout()} aria-label="Log out" title="Log out">
              <LogOut size={20} />
            </button>
          )}
        </div>
      </header>
      <main className="container">{renderPage()}</main>
    </>
  );
}
