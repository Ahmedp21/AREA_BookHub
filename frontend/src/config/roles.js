/**
 * Centralized role definitions and environment-driven admin email provisioning.
 * Role emails are read from Vite env vars with safe development defaults.
 */

export const ROLES = {
  SYSTEM_ADMIN: 'SystemAdmin',
  LIBRARY_ADMIN: 'LibraryAdmin',
  HUB_ADMIN: 'HubAdmin',
  CLIENT: 'Client',
  // Backend providers are Clients/private sellers; keep the alias aligned with the API role.
  PROVIDER: 'Client',
};

export const HUB_TYPES = {
  HOBBY: 'Hobby Hub',
  READING_SPACE: 'Reading Space',
};

const readEnvEmail = (key) =>
  String(import.meta.env?.[key] || '')
    .trim()
    .toLowerCase();

export const ADMIN_ENV_EMAILS = {
  [ROLES.SYSTEM_ADMIN]: readEnvEmail('VITE_SYSTEM_ADMIN_EMAIL'),
  [ROLES.LIBRARY_ADMIN]: readEnvEmail('VITE_LIBRARY_ADMIN_EMAIL'),
  [ROLES.HUB_ADMIN]: readEnvEmail('VITE_HUB_ADMIN_EMAIL'),
  HOBBY_HUB_ADMIN: readEnvEmail('VITE_HOBBY_HUB_ADMIN_EMAIL'),
  READING_SPACE_ADMIN: readEnvEmail('VITE_READING_SPACE_ADMIN_EMAIL'),
};

export const PUBLIC_SIGNUP_USER_TYPES = [
  { value: ROLES.CLIENT, label: 'Client' },
];

export const ROLE_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Admin',
  [ROLES.LIBRARY_ADMIN]: 'Library Admin',
  [ROLES.HUB_ADMIN]: 'Hub Admin',
  [ROLES.CLIENT]: 'Client',
};

function isReadingSpaceHubType(value) {
  const low = String(value || '').trim().toLowerCase();
  return (
    low === HUB_TYPES.READING_SPACE.toLowerCase() ||
    low === 'reading space hub' ||
    low === 'reading_space_hub' ||
    low === 'reading_space'
  );
}

export function getBackendVenueType(role, hubType) {
  const canonicalRole = normalizeRole(role);
  if (canonicalRole === ROLES.LIBRARY_ADMIN) {
    return 'Library';
  }
  if (canonicalRole === ROLES.HUB_ADMIN) {
    return normalizeHubType(hubType) === HUB_TYPES.READING_SPACE
      ? 'reading_space'
      : 'hobby_hub';
  }
  return undefined;
}

export function normalizeHubType(value) {
  return isReadingSpaceHubType(value) ? HUB_TYPES.READING_SPACE : HUB_TYPES.HOBBY;
}

export function getHubAdminType(userOrType) {
  if (typeof userOrType === 'string') {
    return normalizeHubType(userOrType);
  }
  const hubType =
    userOrType?.hubAdminType || userOrType?.pendingVenueApplication?.hubType;
  return normalizeHubType(hubType);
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
  const compact = String(raw).trim().toLowerCase().replace(/[\s_-]+/g, '');

  if (compact === 'systemadmin' || compact === 'systemadministrator') {
    return ROLES.SYSTEM_ADMIN;
  }
  if (compact === 'libraryadmin' || compact === 'libraryadministrator') {
    return ROLES.LIBRARY_ADMIN;
  }
  if (
    compact === 'hubadmin' ||
    compact === 'hubadministrator' ||
    compact === 'hobbyhubadmin' ||
    compact === 'hobbyspaceadmin' ||
    compact === 'hobbyspaceadministrator' ||
    compact === 'readingspaceadmin'
  ) {
    return ROLES.HUB_ADMIN;
  }
  if (compact === 'provider') {
    return ROLES.PROVIDER;
  }

  // Fallback check against env-configured admin emails (empty values ignored)
  if (typeof userOrRole === 'object' && userOrRole.email) {
    const emailKey = userOrRole.email.trim().toLowerCase();
    const systemAdminEmail = ADMIN_ENV_EMAILS[ROLES.SYSTEM_ADMIN];
    const libraryAdminEmail = ADMIN_ENV_EMAILS[ROLES.LIBRARY_ADMIN];
    const hubAdminEmail = ADMIN_ENV_EMAILS[ROLES.HUB_ADMIN];
    if (systemAdminEmail && emailKey === systemAdminEmail) return ROLES.SYSTEM_ADMIN;
    if (libraryAdminEmail && emailKey === libraryAdminEmail) return ROLES.LIBRARY_ADMIN;
    if (hubAdminEmail && emailKey === hubAdminEmail) return ROLES.HUB_ADMIN;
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
  // Admin roles have their own portals; never send them to the client
  // reader-card account dashboard.
  if (
    isAdminRole(r) &&
    (path === '/account' || path.startsWith('/account/'))
  ) {
    return false;
  }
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
