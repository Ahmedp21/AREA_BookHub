/**
 * Centralized role definitions and environment-driven admin email provisioning.
 * Role emails are read from Vite env vars with safe development defaults.
 */

export const ROLES = {
  SYSTEM_ADMIN: 'system_admin',
  LIBRARY_ADMIN: 'library_admin',
  HUB_ADMIN: 'hub_admin',
  CLIENT: 'client',
  PROVIDER: 'provider',
};

export const HUB_TYPES = {
  HOBBY: 'Hobby_Hub',
  READING_SPACE: 'Reading_Space_Hub',
};

export const ADMIN_ENV_EMAILS = {
  [ROLES.SYSTEM_ADMIN]: (
    import.meta.env?.VITE_SYSTEM_ADMIN_EMAIL || 'admin@yourdomain.com'
  )
    .trim()
    .toLowerCase(),
  [ROLES.LIBRARY_ADMIN]: (
    import.meta.env?.VITE_LIBRARY_ADMIN_EMAIL || 'library.admin@area.library'
  )
    .trim()
    .toLowerCase(),
  [ROLES.HUB_ADMIN]: (
    import.meta.env?.VITE_HUB_ADMIN_EMAIL || 'hub.admin@area.library'
  )
    .trim()
    .toLowerCase(),
  HOBBY_HUB_ADMIN: (
    import.meta.env?.VITE_HOBBY_HUB_ADMIN_EMAIL || 'hobby.admin@area.library'
  )
    .trim()
    .toLowerCase(),
  READING_SPACE_ADMIN: (
    import.meta.env?.VITE_READING_SPACE_ADMIN_EMAIL || 'reading.admin@area.library'
  )
    .trim()
    .toLowerCase(),
};

export const PUBLIC_SIGNUP_USER_TYPES = [
  { value: ROLES.CLIENT, label: 'Client' },
  { value: ROLES.LIBRARY_ADMIN, label: 'Library Admin' },
  { value: ROLES.HUB_ADMIN, label: 'Hub Admin' },
];

export const ROLE_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Admin',
  [ROLES.LIBRARY_ADMIN]: 'Library Admin',
  [ROLES.HUB_ADMIN]: 'Hub Admin',
  [ROLES.CLIENT]: 'Client',
  [ROLES.PROVIDER]: 'Provider',
};

export function getHubAdminType(userOrType) {
  if (typeof userOrType === 'string') {
    return userOrType === HUB_TYPES.READING_SPACE
      ? HUB_TYPES.READING_SPACE
      : HUB_TYPES.HOBBY;
  }
  const hubType =
    userOrType?.hubAdminType || userOrType?.pendingVenueApplication?.hubType;
  return hubType === HUB_TYPES.READING_SPACE
    ? HUB_TYPES.READING_SPACE
    : HUB_TYPES.HOBBY;
}

/**
 * Normalizes legacy and canonical role strings into canonical ROLES values.
 */
export function normalizeRole(userOrRole) {
  if (!userOrRole) return ROLES.CLIENT;
  const raw =
    typeof userOrRole === 'string'
      ? userOrRole
      : userOrRole.role || userOrRole.userType || '';
  const low = String(raw).trim().toLowerCase();

  if (low === 'system_admin' || low === 'system_administrator') {
    return ROLES.SYSTEM_ADMIN;
  }
  if (low === 'library_admin' || low === 'library_administrator') {
    return ROLES.LIBRARY_ADMIN;
  }
  if (
    low === 'hub_admin' ||
    low === 'hobby_space_administrator' ||
    low === 'hub_administrator'
  ) {
    return ROLES.HUB_ADMIN;
  }
  if (low === 'provider') {
    return ROLES.PROVIDER;
  }

  // Fallback check against env-provisioned admin emails
  if (typeof userOrRole === 'object' && userOrRole.email) {
    const emailKey = userOrRole.email.trim().toLowerCase();
    if (emailKey === ADMIN_ENV_EMAILS[ROLES.SYSTEM_ADMIN]) return ROLES.SYSTEM_ADMIN;
    if (emailKey === ADMIN_ENV_EMAILS[ROLES.LIBRARY_ADMIN]) return ROLES.LIBRARY_ADMIN;
    if (emailKey === ADMIN_ENV_EMAILS[ROLES.HUB_ADMIN]) return ROLES.HUB_ADMIN;
  }

  return ROLES.CLIENT;
}

export function isAdminRole(role) {
  const r = normalizeRole(role);
  return (
    r === ROLES.SYSTEM_ADMIN ||
    r === ROLES.LIBRARY_ADMIN ||
    r === ROLES.HUB_ADMIN
  );
}

/**
 * Default landing route after sign-in per role.
 */
export function getDashboardPathForRole(role) {
  const r = normalizeRole(role);
  if (r === ROLES.SYSTEM_ADMIN) return '/admin';
  if (r === ROLES.LIBRARY_ADMIN) return '/library-admin';
  if (r === ROLES.HUB_ADMIN) {
    return getHubAdminType(role) === HUB_TYPES.READING_SPACE
      ? '/reading-space-admin'
      : '/hobby-hub-admin';
  }
  return '/';
}

export function canRoleAccessPath(role, path) {
  const r = normalizeRole(role);
  if (path === '/admin' || path.startsWith('/admin/')) {
    return r === ROLES.SYSTEM_ADMIN;
  }
  if (path === '/library-admin' || path.startsWith('/library-admin/')) {
    return r === ROLES.LIBRARY_ADMIN;
  }
  if (
    path === '/reading-space-admin' ||
    path.startsWith('/reading-space-admin/')
  ) {
    return (
      r === ROLES.HUB_ADMIN &&
      getHubAdminType(role) === HUB_TYPES.READING_SPACE
    );
  }
  if (
    path === '/hobby-hub-admin' ||
    path.startsWith('/hobby-hub-admin/') ||
    path === '/hub-admin' ||
    path.startsWith('/hub-admin/')
  ) {
    return (
      r === ROLES.HUB_ADMIN &&
      getHubAdminType(role) === HUB_TYPES.HOBBY
    );
  }
  return true;
}
