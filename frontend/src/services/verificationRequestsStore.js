// DEMO ONLY: plaintext password in localStorage. Replace with backend endpoints (POST /api/verification-requests, system-admin approve/reject) before production.

const VERIFICATION_REQUESTS_KEY = 'area_verification_requests_v1';

function readStore() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(VERIFICATION_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStore(list) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(VERIFICATION_REQUESTS_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('area:verifications-updated'));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function getVerificationRequests() {
  return readStore();
}

export function getVerificationRequestByEmail(email) {
  const target = normalizeEmail(email);
  if (!target) return null;
  const all = readStore().filter(
    (req) => normalizeEmail(req?.registerPayload?.email) === target
  );
  if (all.length === 0) return null;
  return all.find((req) => req.status === 'Pending') || all[0];
}

export function hasPendingVerificationRequest(email) {
  const target = normalizeEmail(email);
  if (!target) return false;
  return readStore().some(
    (req) =>
      req.status === 'Pending' &&
      normalizeEmail(req?.registerPayload?.email) === target
  );
}

export function addVerificationRequest({ type, registerPayload }) {
  const all = readStore();
  const entry = {
    id: `vr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    status: 'Pending',
    decisionNote: '',
    submittedAt: new Date().toISOString(),
    decidedAt: null,
    registerPayload: { ...registerPayload },
  };
  writeStore([entry, ...all]);
  return entry;
}

export function markVerificationApproved(id, decisionNote = '') {
  const all = readStore();
  const decidedAt = new Date().toISOString();
  const next = all.map((req) => {
    if (req.id !== id) return req;
    const sanitizedPayload = { ...(req.registerPayload || {}) };
    delete sanitizedPayload.password;
    delete sanitizedPayload.confirmPassword;
    return {
      ...req,
      status: 'Approved',
      decisionNote: String(decisionNote || '').trim(),
      decidedAt,
      registerPayload: sanitizedPayload,
    };
  });
  writeStore(next);
  return next.find((req) => req.id === id) || null;
}

export function markVerificationRejected(id, decisionNote = '') {
  const all = readStore();
  const decidedAt = new Date().toISOString();
  const next = all.map((req) => {
    if (req.id !== id) return req;
    const sanitizedPayload = { ...(req.registerPayload || {}) };
    delete sanitizedPayload.password;
    delete sanitizedPayload.confirmPassword;
    return {
      ...req,
      status: 'Rejected',
      decisionNote: String(decisionNote || '').trim(),
      decidedAt,
      registerPayload: sanitizedPayload,
    };
  });
  writeStore(next);
  return next.find((req) => req.id === id) || null;
}

export function formatRelativeTime(value) {
  if (!value) return 'just now';
  const ts = Date.parse(value);
  if (!Number.isFinite(ts)) return String(value);
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
