export const BASE_URL = 'http://localhost:8080';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

const FALLBACK = {
  0: `Cannot reach the server at ${BASE_URL}. Is the backend running?`,
  400: 'The request was not valid.',
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have permission to do this.',
  404: 'Not found.',
  409: 'This conflicts with existing data.',
  413: 'The file is too large.',
  500: 'The server could not complete the request. Check the backend console.',
};

// Spring's validation exception message is very long. Reduce it to "field: reason".
function readable(message) {
  if (!message || !message.startsWith('Validation failed')) return message;
  const parts = message
    .split('Field error in object')
    .slice(1)
    .map((chunk) => {
      const field = chunk.match(/on field '([^']+)'/)?.[1];
      const reasons = [...chunk.matchAll(/default message \[([^\]]*)\]/g)];
      const reason = reasons.at(-1)?.[1];
      return field && reason ? `${field}: ${reason}` : null;
    })
    .filter(Boolean);
  return parts.length ? parts.join(', ') : 'Please check the form fields.';
}

async function request(path, { method = 'GET', body, auth = true, blob = false } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  // Public routes get no token: an expired one would be rejected by JwtFilter.
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(BASE_URL + path, { method, headers, body: payload });
  } catch {
    throw new ApiError(FALLBACK[0], 0);
  }

  if (res.ok && blob) return res.blob();

  const text = await res.text();
  let data = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* plain-text response */
  }

  if (!res.ok) {
    const serverMessage = typeof data === 'object' && data ? data.message : data;
    const message = readable(serverMessage) || FALLBACK[res.status] || `Request failed (${res.status}).`;
    if (auth && (res.status === 401 || res.status === 403)) unauthorizedHandler?.(message);
    throw new ApiError(message, res.status);
  }
  return data;
}

const id = encodeURIComponent;
const form = (fields) => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
  return fd;
};

export const api = {
  // Public
  login: (body) => request('/auth/login', { method: 'POST', body, auth: false }),
  requestActivationCode: (rollNo) =>
    request(`/students/activation/${id(rollNo)}`, { method: 'POST', auth: false }),
  activate: (body) => request('/students/activation', { method: 'PUT', body, auth: false }),

  // Student
  me: () => request('/students/me'),
  saveProfile: (body) => request('/students/profile', { method: 'PUT', body }),
  registerFace: (photo) => request('/face/register', { method: 'POST', body: form({ photo }) }),
  attendanceStatus: () => request('/attendance/status'),
  markAttendance: (photo, latitude, longitude) =>
    request('/attendance/mark', { method: 'POST', body: form({ photo, latitude, longitude }) }),

  // Warden
  pendingFaces: () => request('/warden/faces/pending'),
  facePhoto: (rollNo) => request(`/warden/faces/${id(rollNo)}/photo`, { blob: true }),
  approveFace: (rollNo) => request(`/warden/faces/${id(rollNo)}/approve`, { method: 'PUT' }),
  rejectFace: (rollNo) => request(`/warden/faces/${id(rollNo)}/reject`, { method: 'PUT' }),
  pendingActivations: () => request('/warden/activations/pending'),

  // Admin
  students: () => request('/admin/students'),
  createStudent: (body) => request('/admin/students', { method: 'POST', body }),
  // Same endpoint as requestActivationCode; the token is sent because an admin is logged in.
  generateActivationCode: (rollNo) => request(`/students/activation/${id(rollNo)}`, { method: 'POST' }),
  attendanceLogs: () => request('/admin/attendance'),
  createSession: (body) => request('/admin/sessions', { method: 'POST', body }),
  getAdminAbsentStudents: (sessionId) =>
      request(`/admin/sessions/${sessionId}/absent`),

  getWardenAbsentStudents: (sessionId) =>
      request(`/warden/sessions/${sessionId}/absent`),
};



