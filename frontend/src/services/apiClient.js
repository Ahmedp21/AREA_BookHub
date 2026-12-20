import {
  HUB_TYPES,
  normalizeHubType,
  normalizeRole,
  ROLES,
} from '../config/roles.js';

const API_SESSION_KEY = 'area_api_session_v1';
const IMPERSONATOR_SESSION_KEY = 'area_impersonator_session_v1';
const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const ENV_API_TOKEN = import.meta.env?.VITE_API_TOKEN || '';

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

export function clearImpersonatorSession() {
  try {
    localStorage.removeItem(IMPERSONATOR_SESSION_KEY);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function getImpersonatorSession() {
  try {
    const raw = localStorage.getItem(IMPERSONATOR_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token) return null;
    if (parsed.expiresAt) {
      const expiresAt = new Date(parsed.expiresAt).getTime();
      if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
        clearImpersonatorSession();
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearApiSession() {
  writeSession(null);
  clearImpersonatorSession();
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

function normalizeToken(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^Bearer\s+/i, '');
}

function readStoredToken(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return '';
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'string') return normalizeToken(parsed);
      if (parsed && typeof parsed === 'object') {
        return normalizeToken(parsed.token || parsed.accessToken || parsed.access_token);
      }
    } catch {
      return normalizeToken(raw);
    }
  } catch {
    return '';
  }
  return '';
}

export function getApiToken() {
  const sessionToken = normalizeToken(getApiSession()?.token);
  if (sessionToken) return sessionToken;
  const storedToken = readStoredToken('area_auth_token');
  if (storedToken) return storedToken;
  return normalizeToken(ENV_API_TOKEN);
}

export function hasApiToken() {
  return Boolean(getApiToken());
}

export function updateStoredApiAccount(updates) {
  const session = getApiSession();
  if (!session?.account || !updates) return null;
  const account = { ...session.account, ...updates };
  writeSession({ ...session, account });
  return account;
}

// Server-side stack traces / database errors must never reach the end user.
const SERVER_DUMP_PATTERN =
  /(Microsoft\.|End of stack trace|Error Number:|ClientConnectionId|Exception\b|System\.(Threading|Data|InvalidOperation|NullReference))/;

function firstCleanMessage(candidates, fallback) {
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    // Skip raw exceptions/stack traces — fall back to a friendly message instead.
    if (SERVER_DUMP_PATTERN.test(trimmed)) continue;
    return trimmed;
  }
  return fallback;
}

function buildErrorMessage(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload === 'string') return firstCleanMessage([payload], fallback);

  const candidates = [payload.message, payload.errorMessage, payload.ErrorMessage];
  if (Array.isArray(payload.errors)) {
    candidates.push(payload.errors.filter(Boolean).join(' '));
  } else if (payload.errors && typeof payload.errors === 'object') {
    candidates.push(Object.values(payload.errors).flat().filter(Boolean).join(' '));
  }
  candidates.push(payload.title);

  return firstCleanMessage(candidates, fallback);
}

/**
 * Thin fetch wrapper for the BookHub API. Injects the JWT from the stored
 * backend session and normalizes { message } / ProblemDetails error responses.
 */
export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, auth = true, requireToken = false, signal } = {}
) {
  const url = /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`;
  const requestHeaders = { Accept: 'application/json', ...headers };
  let requestBody;
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }
  if (auth) {
    const token = getApiToken();
    if (token) requestHeaders.Authorization = `Bearer ${token}`;
    else if (requireToken) {
      throw new Error(
        'A backend Library Admin session is required. Sign in with a Library Admin account connected to the BookHub API.'
      );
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
    const statusMessage = {
      401: 'Your BookHub API session is invalid or expired. Sign in again.',
      403: 'This account is not authorized to access this feature.',
      404: 'The requested record was not found.',
      500: 'The BookHub server encountered an error. Please try again later.',
    }[response.status];
    const error = new Error(
      buildErrorMessage(payload, statusMessage || `Request failed with status ${response.status}.`)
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
      memberId: auth.userId ? String(auth.userId) : '',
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

async function resolveHubAdminTypeFromBackend(signal) {
  try {
    const attached = await apiRequest('/api/HubAdmin/attached-hubs', { signal });
    const attachedHubIds = new Set(
      (Array.isArray(attached) ? attached : []).map((hub) => String(hub?.hubId ?? ''))
    );
    if (attachedHubIds.size === 0) return undefined;

    // Reading Space hubs are stored in the ReadingSpaceHub subtype table in the
    // database and exposed by GET /api/reading-spaces. If one of the admin's
    // attached hubs appears there, this account is a Reading Space admin.
    const readingSpaces = await apiRequest('/api/reading-spaces', {
      auth: false,
      signal,
    });
    const isReadingSpace = (Array.isArray(readingSpaces) ? readingSpaces : []).some(
      (space) => attachedHubIds.has(String(space?.hubId ?? ''))
    );
    return isReadingSpace ? HUB_TYPES.READING_SPACE : HUB_TYPES.HOBBY;
  } catch {
    return undefined;
  }
}

export async function tryBackendLogin(email, password, { signal } = {}) {
  const auth = await postAuth('/api/Auth/login', { email, password }, signal);
  const account = storeAuthSession(auth);
  if (account.role === ROLES.HUB_ADMIN) {
    const hubAdminType = await resolveHubAdminTypeFromBackend(signal);
    if (hubAdminType) {
      return updateStoredApiAccount({ hubAdminType }) || { ...account, hubAdminType };
    }
  }
  return account;
}

export async function resolveStoredHubAdminType() {
  const account = getStoredApiAccount();
  if (!account || normalizeRole(account) !== ROLES.HUB_ADMIN) return account;
  const hubAdminType = await resolveHubAdminTypeFromBackend();
  if (!hubAdminType) return account;
  return updateStoredApiAccount({ hubAdminType }) || { ...account, hubAdminType };
}

export function buildRegisterPayload({
  name,
  email,
  phone = '',
  street,
  city,
  password,
  confirmPassword = password,
  userType = ROLES.CLIENT,
  venueName,
  address,
  locations,
  openingHours,
  venueType,
  verificationNotes,
} = {}) {
  const body = {
    userType,
    fullName: name,
    email,
    password,
    confirmPassword,
  };

  const resolvedLocations = Array.isArray(locations)
    ? locations.map((loc) => String(loc || '').trim()).filter(Boolean)
    : typeof address === 'string' && address.trim()
      ? [address.trim()]
      : undefined;

  const trimmedStreet = street !== undefined ? String(street || '').trim() : '';
  const trimmedCity = city !== undefined ? String(city || '').trim() : '';

  if (phone) body.phone = phone;
  if (trimmedStreet) body.street = trimmedStreet;
  if (trimmedCity) body.city = trimmedCity;
  if (venueName !== undefined) body.venueName = venueName;
  if (resolvedLocations !== undefined) body.locations = resolvedLocations;
  if (openingHours !== undefined) body.openingHours = openingHours;
  if (venueType !== undefined) body.venueType = venueType;
  if (verificationNotes !== undefined) body.verificationNotes = verificationNotes;

  return body;
}

export async function tryBackendRegister(
  {
    name,
    email,
    phone = '',
    street,
    city,
    password,
    confirmPassword = password,
    userType = ROLES.CLIENT,
    venueName,
    address,
    locations,
    openingHours,
    venueType,
    verificationNotes,
    hubAdminType,
  } = {},
  { signal } = {}
) {
  const body = buildRegisterPayload({
    name,
    email,
    phone,
    street,
    city,
    password,
    confirmPassword,
    userType,
    venueName,
    address,
    locations,
    openingHours,
    venueType,
    verificationNotes,
  });

  const auth = await postAuth('/api/Auth/register', body, signal);
  return storeAuthSession(auth, { phone, hubAdminType });
}

export async function registerAdminFromVerification(registerPayload, { signal } = {}) {
  return postAuth('/api/Auth/register', registerPayload, signal);
}

export async function viewAsAdmin(
  targetAdminId,
  { returnPath = '/admin/library-admins', hubAdminType, signal } = {}
) {
  const id = String(targetAdminId || '').trim();
  if (!id) {
    throw new Error('The selected administrator record is missing its ID.');
  }

  const currentSession = getApiSession();
  if (!currentSession?.token) {
    throw new Error(
      'A backend System Admin session is required. Sign in again to view as another admin.'
    );
  }

  let auth;
  try {
    auth = await apiRequest(
      `/api/Auth/view-as-admin/${encodeURIComponent(id)}`,
      {
        method: 'POST',
        requireToken: true,
        signal,
      }
    );
  } catch (err) {
    if (err?.status === 403) {
      const forbidden = new Error(
        'You are not authorized to view as another administrator.'
      );
      forbidden.status = 403;
      forbidden.payload = err.payload;
      throw forbidden;
    }
    if (err?.status === 404) {
      const notFound = new Error('Target administrator was not found.');
      notFound.status = 404;
      notFound.payload = err.payload;
      throw notFound;
    }
    throw err;
  }

  if (!auth?.token) {
    throw new Error('The server returned an invalid authentication response.');
  }

  const targetName = auth.fullName || auth.email || 'Admin';
  try {
    localStorage.setItem(
      IMPERSONATOR_SESSION_KEY,
      JSON.stringify({
        token: currentSession.token,
        expiresAt: currentSession.expiresAt,
        account: currentSession.account,
        returnPath,
        targetName,
      })
    );
  } catch {
    throw new Error('Could not save your System Admin session before switching.');
  }

  let account = storeAuthSession(auth, { hubAdminType });
  if (account.role === ROLES.HUB_ADMIN && !hubAdminType) {
    const resolvedHubType = await resolveHubAdminTypeFromBackend(signal);
    if (resolvedHubType) {
      account =
        updateStoredApiAccount({ hubAdminType: resolvedHubType }) || {
          ...account,
          hubAdminType: resolvedHubType,
        };
    }
  }

  return { account, returnPath };
}

export function restoreImpersonatorSession() {
  const saved = getImpersonatorSession();
  if (!saved?.token || !saved?.account) {
    clearApiSession();
    return null;
  }

  writeSession({
    token: saved.token,
    expiresAt: saved.expiresAt,
    account: saved.account,
  });
  clearImpersonatorSession();

  return {
    account: saved.account,
    returnPath: saved.returnPath || '/admin/library-admins',
  };
}
