import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera, Check, CheckCircle2, Clock, LogOut, MapPin, RefreshCw, RotateCcw, ShieldAlert, Upload,
} from 'lucide-react';
import { api } from '../api.js';

const HOSTELS = [
  [1, 'Kalpana Chawla'],
  [2, 'Bhagirathi'],
  [3, 'Cauvery'],
  [4, 'Alaknanda'],
];
const RELATIONS = ['FATHER', 'MOTHER', 'GUARDIAN'];
const STEPS = [
  ['PROFILE_PENDING', 'Profile'],
  ['FACE_PENDING', 'Face'],
  ['FACE_APPROVAL_PENDING', 'Approval'],
  ['ACTIVE', 'Active'],
];
const MAX_SIDE = 1280;

// Draws an image or video frame to a resized JPEG, which keeps uploads well under 10MB.
function toJpeg(source, width, height) {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], 'selfie.jpg', { type: 'image/jpeg' }))
          : reject(new Error('Could not process the image.')),
      'image/jpeg',
      0.92
    )
  );
}

function SelfieCapture({ photo, onPhoto, allowUpload = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mounted = useRef(true);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
    setReady(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!photo) return setPreview('');
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    if (live && videoRef.current) videoRef.current.srcObject = streamRef.current;
  }, [live]);

  const start = async () => {
    setError('');
    onPhoto(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera needs http://localhost or HTTPS.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (!mounted.current) return stream.getTracks().forEach((t) => t.stop());
      stop();
      streamRef.current = stream;
      setLive(true);
    } catch (err) {
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow it in your browser settings.'
          : 'No usable camera was found.'
      );
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    try {
      onPhoto(await toJpeg(video, video.videoWidth, video.videoHeight));
      stop();
    } catch (err) {
      setError(err.message);
    }
  };

  const upload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const jpeg = await toJpeg(img, img.naturalWidth, img.naturalHeight);
        stop();
        onPhoto(jpeg);
      } catch (err) {
        setError(err.message);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('That file is not a supported image.');
    };
    img.src = url;
  };

  return (
    <div className="stack">
      {error && <p className="alert error" role="alert">{error}</p>}
      <div className="camera">
        {live && <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={() => setReady(true)} />}
        {!live && preview && <img src={preview} alt="Your selfie" />}
        {!live && !preview && (
          <div className="camera-empty">
            <Camera size={40} />
            <span>Face the camera in good light</span>
          </div>
        )}
      </div>
      <div className="actions">
        {live ? (
          <button type="button" className="btn primary" disabled={!ready} onClick={capture}>
            <Camera size={18} /> Capture
          </button>
        ) : (
          <button type="button" className="btn" onClick={start}>
            {photo ? <RotateCcw size={18} /> : <Camera size={18} />} {photo ? 'Retake' : 'Open camera'}
          </button>
        )}
        {allowUpload && (
          <label className="btn">
            <Upload size={18} /> Upload photo
            <input type="file" accept="image/*" hidden onChange={upload} />
          </label>
        )}
      </div>
    </div>
  );
}

function ProfileStep({ onDone }) {
  const [data, setData] = useState({ hostelId: '', roomNo: '', relation: '', parentName: '', parentPhone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (key) => ({ value: data[key], onChange: (e) => setData({ ...data, [key]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.saveProfile({
        hostelId: Number(data.hostelId),
        roomNo: data.roomNo.trim(),
        relation: data.relation,
        parentName: data.parentName.trim(),
        parentPhone: data.parentPhone.trim(),
      });
      await onDone();
    } catch (err) {
      setError(
        err.status === 500 ? 'Could not save. Check that this room exists in the selected hostel.' : err.message
      );
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>Complete your profile</h2>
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
        Room number
        <input required {...bind('roomNo')} />
      </label>
      <label>
        Relation
        <select required {...bind('relation')}>
          <option value="">Select relation</option>
          {RELATIONS.map((r) => (
            <option key={r} value={r}>{r[0] + r.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </label>
      <label>
        Parent / guardian name
        <input required {...bind('parentName')} />
      </label>
      <label>
        Parent / guardian phone
        <input
          type="tel"
          required
          pattern="[0-9+ \-]{7,15}"
          title="7 to 15 digits"
          {...bind('parentPhone')}
        />
      </label>
      <button className="btn primary block" disabled={busy}>
        {busy ? 'Saving…' : 'Save and continue'}
      </button>
    </form>
  );
}

function FaceStep({ onDone }) {
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api.registerFace(photo);
      if (!res.success) throw new Error(res.message);
      await onDone();
    } catch (err) {
      setError(
        err.status === 500
          ? 'Face registration failed. Use a clear photo with one face, and check that the face service is running.'
          : err.message
      );
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Register your face</h2>
      <p className="muted">Your warden will review this photo.</p>
      {error && <p className="alert error" role="alert">{error}</p>}
      <SelfieCapture photo={photo} onPhoto={setPhoto} allowUpload />
      <button className="btn primary block" disabled={!photo || busy} onClick={submit}>
        {busy ? 'Uploading…' : 'Submit photo'}
      </button>
    </div>
  );
}

const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This browser does not support location.'));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      (err) =>
        reject(
          new Error(
            err.code === 1
              ? 'Location permission was denied. Allow it in your browser settings.'
              : 'Could not get your location. Turn on GPS and try again.'
          )
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });

function ActiveDashboard({ profile }) {
  const [status, setStatus] = useState(null);
  const [coords, setCoords] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);

  const locate = useCallback(async () => {
    try {
      setCoords(await getPosition());
    } catch (err) {
      setCoords(null);
      setError(err.message);
    }
  }, []);

  const check = useCallback(async () => {
    setChecking(true);
    setError('');
    try {
      const res = await api.attendanceStatus();
      setStatus(res);
      if (res.eligible) locate();
    } catch (err) {
      setStatus(null);
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }, [locate]);

  useEffect(() => {
    check();
  }, [check]);

  const mark = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const position = await getPosition(); // fresh reading at the moment of marking
      setCoords(position);
      const res = await api.markAttendance(photo, position.latitude, position.longitude);
      // The API answers 200 even on failure, so check the success flag.
      if (!res.success) throw new Error(res.message);
      setSuccess(res.message);
      setPhoto(null);
      await check();
    } catch (err) {
      setError(err.message);
      setPhoto(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <h2>Hi, {profile.name}</h2>
        <div className="details">
          <div><span>Roll no</span>{profile.rollNo}</div>
          <div><span>Programme</span>{profile.programme || '—'}</div>
          <div><span>Hostel</span>{profile.hostelName || '—'}</div>
          <div><span>Room</span>{profile.roomNo || '—'}</div>
        </div>
      </div>

      <div className="card">
        <div className="row between">
          <h2>Today's attendance</h2>
          <button className="icon-btn" onClick={check} disabled={checking} aria-label="Refresh attendance status">
            <RefreshCw size={18} className={checking ? 'spin' : ''} />
          </button>
        </div>
        {success && <p className="alert ok" role="status">{success}</p>}
        {error && <p className="alert error" role="alert">{error}</p>}
        {status && (
          <p className={`alert ${status.eligible ? 'ok' : 'warn'}`}>{status.message}</p>
        )}
        {status?.eligible && (
          <div className="stack">
            <div className="row between location">
              <span>
                <MapPin size={16} />{' '}
                {coords
                  ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)} (±${Math.round(coords.accuracy)} m)`
                  : 'Location not captured'}
              </span>
              <button className="btn small" onClick={() => { setError(''); locate(); }}>
                Update
              </button>
            </div>
            <SelfieCapture photo={photo} onPhoto={setPhoto} />
            <button className="btn primary block" disabled={!photo || !coords || busy} onClick={mark}>
              <CheckCircle2 size={18} /> {busy ? 'Verifying…' : 'Mark attendance'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusCard({ icon: Icon, title, text, onRefresh, onLogout, busy }) {
  return (
    <div className="card center">
      <Icon size={48} className="accent" />
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <div className="actions">
        <button className="btn primary" onClick={onRefresh} disabled={busy}>
          <RefreshCw size={18} className={busy ? 'spin' : ''} /> Refresh
        </button>
        <button className="btn" onClick={() => onLogout()}>
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  );
}

export default function StudentFlowPage({ auth, onStatus, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const me = await api.me();
      setProfile(me);
      onStatus(me.accountStatus);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }, [onStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const status = profile?.accountStatus || auth.accountStatus;
  const current = STEPS.findIndex(([key]) => key === status);

  if (!profile) {
    return (
      <div className="card narrow center">
        {error ? (
          <>
            <p className="alert error" role="alert">{error}</p>
            <button className="btn primary" onClick={load}>Try again</button>
          </>
        ) : (
          <p className="muted">Loading your account…</p>
        )}
      </div>
    );
  }

  const renderStep = () => {
    switch (status) {
      case 'PROFILE_PENDING':
        return <ProfileStep onDone={load} />;
      case 'FACE_PENDING':
        return <FaceStep onDone={load} />;
      case 'FACE_APPROVAL_PENDING':
        return (
          <StatusCard
            icon={Clock}
            title="Waiting for warden approval"
            text="Your face photo was submitted. If the warden rejects it, you will be asked to take a new one."
            onRefresh={load}
            onLogout={onLogout}
            busy={busy}
          />
        );
      case 'ACTIVE':
        return <ActiveDashboard profile={profile} />;
      default:
        return (
          <StatusCard
            icon={ShieldAlert}
            title={status === 'SUSPENDED' ? 'Account suspended' : 'Account not activated'}
            text="Please contact your warden."
            onRefresh={load}
            onLogout={onLogout}
            busy={busy}
          />
        );
    }
  };

  return (
    <div className="student stack">
      {current >= 0 && (
        <ol className="steps">
          {STEPS.map(([key, label], i) => {
            const done = i < current || status === 'ACTIVE';
            return (
              <li key={key} className={done ? 'done' : i === current ? 'current' : ''}>
                <span>{done ? <Check size={16} /> : i + 1}</span>
                {label}
              </li>
            );
          })}
        </ol>
      )}
      {error && <p className="alert error" role="alert">{error}</p>}
      {renderStep()}
    </div>
  );
}
