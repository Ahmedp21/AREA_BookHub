import { normalizeRole, ROLES } from '../config/roles.js';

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
    throw new Error('The BookHub server returned an invalid System Admin profile.');
  }
}

export function adaptSystemAdminProfileResponse(response) {
  const payload = parseResponse(response);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The BookHub server returned an invalid System Admin profile.');
  }

  const role = normalizeRole(field(payload, 'role'));
  if (role !== ROLES.SYSTEM_ADMIN) {
    throw new Error('The BookHub server returned a profile with an unexpected role.');
  }

  return {
    id: String(field(payload, 'adminId') || ''),
    name: String(field(payload, 'fullName') || ''),
    email: String(field(payload, 'email') || ''),
    phone: String(field(payload, 'phone') || ''),
    role,
    userType: role,
    accountStatus: String(field(payload, 'accountStatus') || ''),
    memberSince: String(field(payload, 'memberSince') || ''),
  };
}

export function toUpdateSystemAdminProfileRequest({ name, phone }) {
  return {
    fullName: name,
    phone: phone ?? '',
  };
}

export function toChangeSystemAdminPasswordRequest({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  return {
    currentPassword,
    newPassword,
    confirmNewPassword: confirmPassword,
  };
}
