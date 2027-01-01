import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, ImageOff, KeyRound, RefreshCw, ScanFace, Search, UserX, X } from 'lucide-react';
import { api } from '../api.js';

const formatTime = (value) => (value ? new Date(value.slice(0, 19)).toLocaleString() : '—');

// <img> cannot send the Authorization header, so the photo is fetched as a blob.
function FacePhoto({ rollNo, version }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setUrl('');
    setFailed(false);
    api.facePhoto(rollNo)
        .then((blob) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        })
        .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [rollNo, version]);

  return (
      <div className="face-photo">
        {url ? (
            <img src={url} alt={`Face of ${rollNo}`} onError={() => { setUrl(''); setFailed(true); }} />
        ) : failed ? (
            <span className="muted"><ImageOff size={28} /> Photo not available</span>
        ) : (
            <span className="muted">Loading photo…</span>
        )}
      </div>
  );
}

export default function WardenDashboard() {
  const [tab, setTab] = useState('faces');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [version, setVersion] = useState(0);
  const [copied, setCopied] = useState('');

  // Absentee tab state
  const [sessionId, setSessionId] = useState('');
  const [absent, setAbsent] = useState([]);
  const [absentLoaded, setAbsentLoaded] = useState(false);

  const load = useCallback(async () => {
    if (tab === 'absentees') {
      if (!sessionId.trim()) return;
      setLoading(true);
      setError('');
      setAbsentLoaded(false);
      try {
        const data = await api.getWardenAbsentStudents(sessionId.trim());
        setAbsent(data);
        setAbsentLoaded(true);
      } catch (err) {
        setAbsent([]);
        setError(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await (tab === 'faces' ? api.pendingFaces() : api.pendingActivations());
      setItems(data.map((row) => ({ ...row, kind: tab })));
      setVersion((v) => v + 1);
    } catch (err) {
      setItems([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tab, sessionId]);

  useEffect(() => {
    if (tab !== 'absentees') {
      load();
    } else {
      setLoading(false);
    }
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchTab = (next) => {
    if (next === tab) return;
    setItems([]);
    setSuccess('');
    setError('');
    setTab(next);
  };

  const handleLoadAbsent = (e) => {
    e.preventDefault();
    load();
  };

  const decide = async () => {
    const { rollNo, action } = confirm;
    setConfirm(null);
    setActing(rollNo);
    setError('');
    setSuccess('');
    try {
      const res = await (action === 'approve' ? api.approveFace(rollNo) : api.rejectFace(rollNo));
      if (res && res.success === false) throw new Error(res.message);
      await load();
      setSuccess(res?.message || `${rollNo}: ${action === 'approve' ? 'approved' : 'rejected'}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setActing('');
    }
  };

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      setError('Copy is blocked by the browser. Select the code and copy it.');
    }
  };

  const rows = items.filter((row) => row.kind === tab);

  return (
      <div className="stack">
        <div className="row between">
          <h1>Warden dashboard</h1>
          <button className="btn" onClick={() => { setSuccess(''); load(); }} disabled={loading}>
            <RefreshCw size={18} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
        <div className="tabs">
          <button className={tab === 'faces' ? 'active' : ''} onClick={() => switchTab('faces')}>
            <ScanFace size={16} /> Face approvals
          </button>
          <button className={tab === 'codes' ? 'active' : ''} onClick={() => switchTab('codes')}>
            <KeyRound size={16} /> Activation codes
          </button>
          <button className={tab === 'absentees' ? 'active' : ''} onClick={() => switchTab('absentees')}>
            <UserX size={16} /> Absentees
          </button>
        </div>

        {error && <p className="alert error" role="alert">{error}</p>}
        {success && <p className="alert ok" role="status">{success}</p>}

        {tab === 'absentees' ? (
            <div className="stack">
              <form className="toolbar" onSubmit={handleLoadAbsent}>
                <div className="search">
                  <Search size={18} />
                  <input
                      type="number"
                      min="1"
                      placeholder="Enter your hostel's Session ID"
                      aria-label="Session ID"
                      value={sessionId}
                      onChange={(e) => setSessionId(e.target.value)}
                      required
                  />
                </div>
                <button className="btn primary" disabled={loading}>
                  <RefreshCw size={18} className={loading ? 'spin' : ''} /> Load absentees
                </button>
              </form>

              {absentLoaded && (
                  <div className="row between">
                    <span className="muted">{absent.length} eligible student{absent.length === 1 ? '' : 's'} not marked</span>
                  </div>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                  <tr>
                    <th>Roll no</th><th>Name</th><th>Programme</th><th>Year</th><th>Room</th><th>Status</th>
                  </tr>
                  </thead>
                  <tbody>
                  {absent.map((s) => (
                      <tr key={s.rollNo}>
                        <td data-label="Roll no">{s.rollNo}</td>
                        <td data-label="Name">{s.name}</td>
                        <td data-label="Programme">{s.programmeName || '—'}</td>
                        <td data-label="Year">{s.yearOfStudy}</td>
                        <td data-label="Room">{s.roomNumber || '—'}</td>
                        <td data-label="Status">
                          <span className="badge red">Absent</span>
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
                {!absent.length && (
                    <p className="muted center">
                      {loading ? 'Loading…' : absentLoaded ? 'All eligible students have marked attendance!' : 'Enter a Session ID to view absentees.'}
                    </p>
                )}
              </div>
            </div>
        ) : (
            <>
              {loading && !rows.length && <p className="muted">Loading…</p>}
              {!loading && !rows.length && !error && (
                  <div className="card center muted">
                    {tab === 'faces' ? 'No faces waiting for approval.' : 'No active activation codes.'}
                  </div>
              )}

              <div className="grid">
                {rows.map((row) =>
                    tab === 'faces' ? (
                        <article className="card" key={row.rollNo}>
                          <FacePhoto rollNo={row.rollNo} version={version} />
                          <h3>{row.name}</h3>
                          <p className="muted">
                            {row.rollNo}
                            <br />
                            Registered: {formatTime(row.registeredAt)}
                          </p>
                          <span className="badge amber">Pending</span>
                          <div className="actions">
                            <button
                                className="btn success"
                                disabled={!!acting}
                                onClick={() => setConfirm({ rollNo: row.rollNo, name: row.name, action: 'approve' })}
                            >
                              <Check size={18} /> Approve
                            </button>
                            <button
                                className="btn danger"
                                disabled={!!acting}
                                onClick={() => setConfirm({ rollNo: row.rollNo, name: row.name, action: 'reject' })}
                            >
                              <X size={18} /> Reject
                            </button>
                          </div>
                        </article>
                    ) : (
                        <article className="card" key={row.rollNo}>
                          <h3>{row.rollNo}</h3>
                          <p className="code">{row.activationCode}</p>
                          <p className="muted">Expires: {formatTime(row.expiresAt)}</p>
                          <button className="btn block" onClick={() => copy(row.activationCode)}>
                            <Copy size={18} /> {copied === row.activationCode ? 'Copied' : 'Copy code'}
                          </button>
                        </article>
                    )
                )}
              </div>
            </>
        )}

        {confirm && (
            <div className="overlay" onClick={() => setConfirm(null)}>
              <div className="modal card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <h2>{confirm.action === 'approve' ? 'Approve' : 'Reject'} face?</h2>
                <p>
                  {confirm.name} ({confirm.rollNo})
                </p>
                <div className="actions">
                  <button className={`btn ${confirm.action === 'approve' ? 'success' : 'danger'}`} onClick={decide}>
                    Yes, {confirm.action}
                  </button>
                  <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}