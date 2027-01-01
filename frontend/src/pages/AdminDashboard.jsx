import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, ClipboardList, KeyRound, Plus, RefreshCw, Search, UserX, Users, X } from 'lucide-react';
import { api } from '../api.js';

const PROGRAMMES = [
  [1, 'MCA'],
  [2, 'BCA'],
  [3, 'BTech'],
];
const HOSTELS = [
  [1, 'Kalpana Chawla'],
  [2, 'Bhagirathi'],
  [3, 'Cauvery'],
  [4, 'Alaknanda'],
];
const BADGE = { ACTIVE: 'green', SUSPENDED: 'red' };

const formatTime = (value) => (value ? new Date(value.slice(0, 19)).toLocaleString() : '—');
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function useList(fetcher) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fetcher());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetcher]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, loading, error, load };
}

function Modal({ title, onClose, children }) {
  return (
      <div className="overlay">
        <div className="modal card" role="dialog" aria-modal="true">
          <div className="row between">
            <h2>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          {children}
        </div>
      </div>
  );
}

function NewStudentForm({ onCreated }) {
  const [data, setData] = useState({ rollNo: '', name: '', studentPhone: '', yearOfStudy: '1', programmeId: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (key) => ({ value: data[key], onChange: (e) => setData({ ...data, [key]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await api.createStudent({
        rollNo: data.rollNo.trim(),
        name: data.name.trim(),
        studentPhone: data.studentPhone.trim(),
        yearOfStudy: Number(data.yearOfStudy),
        programmeId: Number(data.programmeId),
      });
      onCreated(created);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
      <form onSubmit={submit}>
        {error && <p className="alert error" role="alert">{error}</p>}
        <label>
          Roll number
          <input required {...bind('rollNo')} />
        </label>
        <label>
          Name
          <input required {...bind('name')} />
        </label>
        <label>
          Student phone
          <input type="tel" required pattern="[0-9+ \-]{7,15}" title="7 to 15 digits" {...bind('studentPhone')} />
        </label>
        <label>
          Programme
          <select required {...bind('programmeId')}>
            <option value="">Select programme</option>
            {PROGRAMMES.map(([value, name]) => (
                <option key={value} value={value}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Year of study
          <input type="number" required min="1" max="6" {...bind('yearOfStudy')} />
        </label>
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Saving…' : 'Pre-register student'}
        </button>
      </form>
  );
}

function StudentsTab() {
  const { data, loading, error, load } = useList(api.students);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [popup, setPopup] = useState(null);
  const [requesting, setRequesting] = useState('');
  const [copied, setCopied] = useState(false);

  const shown = data.filter((s) => s.rollNo.toLowerCase().includes(query.trim().toLowerCase()));

  const generate = async (rollNo) => {
    setRequesting(rollNo);
    setCopied(false);
    try {
      await api.generateActivationCode(rollNo);
      setPopup({ rollNo, ok: true, text: `Code generated. The warden can see it under "Activation codes". It is valid for 10 minutes.` });
    } catch (err) {
      setPopup({ rollNo, ok: false, text: err.message });
    } finally {
      setRequesting('');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
          `Roll number ${popup.rollNo}: your activation code is ready. Ask your warden for it within 10 minutes.`
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
      <div className="stack">
        <div className="toolbar">
          <div className="search">
            <Search size={18} />
            <input
                placeholder="Search by roll number"
                aria-label="Search by roll number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button className="btn" onClick={load} disabled={loading}>
            <RefreshCw size={18} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={18} /> Add student
          </button>
        </div>

        {message && <p className="alert ok" role="status">{message}</p>}
        {error && <p className="alert error" role="alert">{error}</p>}

        <div className="table-wrap">
          <table>
            <thead>
            <tr>
              <th>Roll no</th><th>Name</th><th>Programme</th><th>Year</th><th>Room</th><th>Status</th><th>Activation</th>
            </tr>
            </thead>
            <tbody>
            {shown.map((s) => (
                <tr key={s.rollNo}>
                  <td data-label="Roll no">{s.rollNo}</td>
                  <td data-label="Name">{s.name}</td>
                  <td data-label="Programme">{s.programmeName}</td>
                  <td data-label="Year">{s.yearOfStudy}</td>
                  <td data-label="Room">{s.roomNumber || '—'}</td>
                  <td data-label="Status">
                  <span className={`badge ${BADGE[s.accountStatus] || 'amber'}`}>
                    {s.accountStatus?.replaceAll('_', ' ')}
                  </span>
                  </td>
                  <td data-label="Activation">
                    <button
                        className="btn small"
                        disabled={s.accountStatus !== 'PENDING' || requesting === s.rollNo}
                        onClick={() => generate(s.rollNo)}
                    >
                      <KeyRound size={15} /> Generate code
                    </button>
                  </td>
                </tr>
            ))}
            </tbody>
          </table>
          {!shown.length && <p className="muted center">{loading ? 'Loading…' : 'No students found.'}</p>}
        </div>

        {adding && (
            <Modal title="Pre-register student" onClose={() => setAdding(false)}>
              <NewStudentForm
                  onCreated={(created) => {
                    setAdding(false);
                    setMessage(`${created.name} (${created.rollNo}) was registered.`);
                    load();
                  }}
              />
            </Modal>
        )}

        {popup && (
            <Modal title={`Activation: ${popup.rollNo}`} onClose={() => setPopup(null)}>
              <p className={`alert ${popup.ok ? 'ok' : 'error'}`}>{popup.text}</p>
              {popup.ok && (
                  <button className="btn block" onClick={copy}>
                    {copied ? 'Copied' : 'Copy message for student'}
                  </button>
              )}
            </Modal>
        )}
      </div>
  );
}

function LogsTab() {
  const { data, loading, error, load } = useList(api.attendanceLogs);
  const logs = [...data].sort((a, b) => String(b.markedAt).localeCompare(String(a.markedAt)));

  return (
      <div className="stack">
        <div className="row between">
          <span className="muted">{data.length} records</span>
          <button className="btn" onClick={load} disabled={loading}>
            <RefreshCw size={18} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
        {error && <p className="alert error" role="alert">{error}</p>}
        <div className="table-wrap">
          <table>
            <thead>
            <tr>
              <th>ID</th><th>Roll no</th><th>Name</th><th>Hostel</th><th>Session</th><th>Marked at</th>
              <th>Confidence</th><th>Location</th><th>Marked by</th>
            </tr>
            </thead>
            <tbody>
            {logs.map((l) => (
                <tr key={l.id}>
                  <td data-label="ID">{l.id}</td>
                  <td data-label="Roll no">{l.rollNo}</td>
                  <td data-label="Name">{l.studentName}</td>
                  <td data-label="Hostel">{l.hostelName || '—'}</td>
                  <td data-label="Session">{l.sessionDate} (#{l.sessionId})</td>
                  <td data-label="Marked at">{formatTime(l.markedAt)}</td>
                  <td data-label="Confidence">{l.confidence?.toFixed(2) ?? '—'}</td>
                  <td data-label="Location">
                    {l.latitude != null && l.longitude != null ? (
                        <a
                            href={`https://www.google.com/maps?q=${l.latitude},${l.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                        >
                          {l.latitude.toFixed(4)}, {l.longitude.toFixed(4)}
                        </a>
                    ) : '—'}
                  </td>
                  <td data-label="Marked by"><span className="badge green">{l.markedBy || '—'}</span></td>
                </tr>
            ))}
            </tbody>
          </table>
          {!logs.length && <p className="muted center">{loading ? 'Loading…' : 'No attendance records yet.'}</p>}
        </div>
      </div>
  );
}

function AbsenteesTab() {
  const [sessionId, setSessionId] = useState('');
  const [absent, setAbsent] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const loadAbsent = async (e) => {
    if (e) e.preventDefault();
    const id = sessionId.trim();
    if (!id) return;
    setLoading(true);
    setError('');
    setLoaded(false);
    try {
      const data = await api.getAdminAbsentStudents(id);
      setAbsent(data);
      setLoaded(true);
    } catch (err) {
      setAbsent([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="stack">
        <form className="toolbar" onSubmit={loadAbsent}>
          <div className="search">
            <Search size={18} />
            <input
                type="number"
                min="1"
                placeholder="Enter Session ID"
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

        {error && <p className="alert error" role="alert">{error}</p>}

        {loaded && (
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
                {loading ? 'Loading…' : loaded ? 'All eligible students have marked attendance!' : 'Enter a Session ID to view absentees.'}
              </p>
          )}
        </div>
      </div>
  );
}

function SessionsTab() {
  const [data, setData] = useState({ hostelId: '', sessionDate: today(), windowStart: '20:30', windowEnd: '22:00' });
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (key) => ({ value: data[key], onChange: (e) => setData({ ...data, [key]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSession(null);
    if (data.windowStart >= data.windowEnd) return setError('Start time must be before end time.');
    setBusy(true);
    try {
      const res = await api.createSession({
        hostelId: Number(data.hostelId),
        sessionDate: data.sessionDate || null,
        windowStart: `${data.windowStart}:00`,
        windowEnd: `${data.windowEnd}:00`,
      });
      // The API returns the existing session unchanged if one exists for this hostel and date.
      const kept =
          res.windowStart.slice(0, 5) !== data.windowStart || res.windowEnd.slice(0, 5) !== data.windowEnd;
      setSession({ ...res, kept });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
      <div className="grid two">
        <form className="card" onSubmit={submit}>
          <h2>Create or get session</h2>
          {error && <p className="alert error" role="alert">{error}</p>}
          <label>
            Hostel
            <select required {...bind('hostelId')}>
              <option value="">Select hostel</option>
              {HOSTELS.map(([value, name]) => (
                  <option key={value} value={value}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input type="date" required {...bind('sessionDate')} />
          </label>
          <label>
            Window start
            <input type="time" required {...bind('windowStart')} />
          </label>
          <label>
            Window end
            <input type="time" required {...bind('windowEnd')} />
          </label>
          <button className="btn primary block" disabled={busy}>
            {busy ? 'Please wait…' : 'Submit'}
          </button>
        </form>

        {session && (
            <div className="card">
              <h2>Session #{session.id}</h2>
              {session.kept && (
                  <p className="alert warn">A session already existed for this date. Its original time window was kept.</p>
              )}
              <div className="details">
                <div><span>Hostel</span>{session.hostelName} (ID {session.hostelId})</div>
                <div><span>Date</span>{session.sessionDate}</div>
                <div><span>Opens</span>{session.windowStart}</div>
                <div><span>Closes</span>{session.windowEnd}</div>
              </div>
            </div>
        )}
      </div>
  );
}

const TABS = [
  ['students', 'Students', Users, StudentsTab],
  ['logs', 'Attendance logs', ClipboardList, LogsTab],
  ['absentees', 'Absentees', UserX, AbsenteesTab],
  ['sessions', 'Sessions', CalendarClock, SessionsTab],
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('students');
  const Active = TABS.find(([key]) => key === tab)[3];

  return (
      <div className="stack">
        <h1>Admin dashboard</h1>
        <div className="tabs">
          {TABS.map(([key, label, Icon]) => (
              <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
                <Icon size={16} /> {label}
              </button>
          ))}
        </div>
        <Active />
      </div>
  );
}