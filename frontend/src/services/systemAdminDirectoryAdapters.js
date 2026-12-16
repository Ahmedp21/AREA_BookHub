import { HUB_TYPES, ROLES } from '../config/roles.js';

function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function parseResponse(response) {
  if (typeof response !== 'string') return response;
  try {
    return JSON.parse(response);
  } catch {
    throw new Error('The BookHub server returned an invalid directory response.');
  }
}

function dateLabel(value) {
  if (!value) return '—';
  const text = String(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function statusLabel(status, isActive) {
  const value = String(status || '').trim();
  if (value.toLowerCase() === 'active') return 'Active';
  if (value.toLowerCase() === 'suspended') return 'Suspended';
  if (typeof isActive === 'boolean') return isActive ? 'Active' : 'Suspended';
  return value || '—';
}

function countValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  const count = Number(value);
  return Number.isFinite(count) ? count : '—';
}

function mapList(response, mapper) {
  const payload = parseResponse(response);
  if (!Array.isArray(payload)) {
    throw new Error('The BookHub server returned an invalid directory list.');
  }
  return payload.map(mapper);
}

function mapClient(client) {
  const name = String(field(client, 'fullName') || '—');
  const email = String(field(client, 'email') || '—');
  const status = statusLabel(field(client, 'status'), field(client, 'isActive'));
  const joinDate = dateLabel(field(client, 'joinDate'));

  return {
    id: String(field(client, 'clientId') || ''),
    name,
    email,
    role: ROLES.CLIENT,
    userType: ROLES.CLIENT,
    readerCard: { status, joinDate },
    ordersCount: countValue(field(client, 'ordersCount')),
    bookingsCount: countValue(field(client, 'bookingsCount')),
  };
}

function mapAdmin(admin, kind) {
  const isLibraryAdmin = kind === 'library';
  const role = isLibraryAdmin ? ROLES.LIBRARY_ADMIN : ROLES.HUB_ADMIN;
  const hubAdminType =
    kind === 'reading' ? HUB_TYPES.READING_SPACE : HUB_TYPES.HOBBY;

  return {
    id: String(field(admin, 'adminId') || ''),
    name: String(field(admin, 'fullName') || '—'),
    email: String(field(admin, 'email') || '—'),
    role,
    userType: role,
    hubAdminType: isLibraryAdmin ? undefined : hubAdminType,
    readerCard: { status: statusLabel(field(admin, 'accountStatus')) },
  };
}

export function adaptSystemAdminClientsResponse(response) {
  return mapList(response, mapClient);
}

export function adaptSystemAdminClientResponse(response) {
  const payload = parseResponse(response);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The BookHub server returned an invalid client record.');
  }
  return mapClient(payload);
}

export function adaptSystemAdminAdminsResponse(response, kind) {
  return mapList(response, (admin) => mapAdmin(admin, kind));
}
