import { HUB_TYPES, normalizeRole, ROLES } from '../config/roles.js';

const API_SESSION_KEY = 'area_api_session_v1';
const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function readSession() {
  try {
    const raw = localStorage.getItem(API_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeSession(session) {
  try {
    if (session) {
      localStorage.setItem(API_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(API_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function clearApiSession() {
  writeSession(null);
}

export function getApiSession() {
  const session = readSession();
  if (!session?.token) return null;
  if (session.expiresAt) {
    const expiresAt = new Date(session.expiresAt).getTime();
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
      clearApiSession();
      return null;
    }
  }
  return session;
}

export function isApiSessionActive() {
  return Boolean(getApiSession()?.token);
}

export function getStoredApiAccount() {
  return getApiSession()?.account || null;
}

export function updateStoredApiAccount(updates) {
  const session = getApiSession();
  if (!session?.account || !updates) return null;
  const account = { ...session.account, ...updates };
  writeSession({ ...session, account });
  return account;
}

function buildErrorMessage(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;
  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message;
  }
  if (Array.isArray(payload.errors)) {
    const joined = payload.errors.filter(Boolean).join(' ');
    if (joined) return joined;
  }
  if (payload.errors && typeof payload.errors === 'object') {
    const joined = Object.values(payload.errors)
      .flat()
      .filter(Boolean)
      .join(' ');
    if (joined) return joined;
  }
  if (typeof payload.title === 'string' && payload.title.trim()) {
    return payload.title;
  }
  return fallback;
}

/**
 * Thin fetch wrapper for the BookHub API. Injects the JWT from the stored
 * backend session and normalizes { message } / ProblemDetails error responses.
 */
export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, auth = true, signal } = {}
) {
  const url = /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`;
  const requestHeaders = { Accept: 'application/json', ...headers };
  let requestBody;
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }
  if (auth) {
    const session = getApiSession();
    if (session?.token) {
      requestHeaders.Authorization = `Bearer ${session.token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      const error = new Error('The BookHub server did not respond in time.');
      error.isNetworkError = true;
      throw error;
    }
    const error = new Error(
      'Could not reach the BookHub API. Make sure the backend is running.'
    );
    error.cause = err;
    error.isNetworkError = true;
    throw error;
  }

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearApiSession();
    }
    const error = new Error(
      buildErrorMessage(payload, `Request failed with status ${response.status}.`)
    );
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

function buildAccountFromAuth(auth, { phone = '', hubAdminType } = {}) {
  const role = normalizeRole(auth.userType);
  return {
    id: auth.userId,
    name: auth.fullName || auth.email,
    email: auth.email,
    phone,
    userType: role,
    role,
    hubAdminType:
      role === ROLES.HUB_ADMIN ? hubAdminType || HUB_TYPES.HOBBY : undefined,
    backendAccount: true,
    readerCard: {
      memberId: '',
      joinDate: '',
      status: 'Active',
      tier: role === ROLES.CLIENT ? '' : role,
      homeBranch: '',
      borrowLimit: 0,
    },
    preferences: {},
  };
}

async function postAuth(path, body, signal) {
  const auth = await apiRequest(path, {
    method: 'POST',
    body,
    auth: false,
    signal,
  });

  if (!auth?.token) {
    throw new Error('The server returned an invalid authentication response.');
  }

  return auth;
}

function storeAuthSession(auth, overrides) {
  const account = buildAccountFromAuth(auth, overrides);
  writeSession({
    token: auth.token,
    expiresAt: auth.expiresAt,
    account,
  });
  return account;
}

export async function tryBackendLogin(email, password, { signal } = {}) {
  const auth = await postAuth('/api/Auth/login', { email, password }, signal);
  return storeAuthSession(auth);
}

export async function tryBackendRegister(
  {
    name,
    email,
    phone = '',
    password,
    confirmPassword = password,
    userType = ROLES.CLIENT,
    venueName,
    address,
    openingHours,
    venueType,
    verificationNotes,
    hubAdminType,
  } = {},
  { signal } = {}
) {
  const body = {
    userType,
    fullName: name,
    email,
    password,
    confirmPassword,
  };

  if (phone) body.phone = phone;
  if (venueName !== undefined) body.venueName = venueName;
  if (address !== undefined) body.address = address;
  if (openingHours !== undefined) body.openingHours = openingHours;
  if (venueType !== undefined) body.venueType = venueType;
  if (verificationNotes !== undefined) body.verificationNotes = verificationNotes;

  const auth = await postAuth('/api/Auth/register', body, signal);
  return storeAuthSession(auth, { phone, hubAdminType });
}
