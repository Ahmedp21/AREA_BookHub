function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function mapClientOverviewResponse(response) {
  return {
    name: String(field(response, 'fullName') || field(response, 'clientName') || ''),
    registrationDate: formatDate(field(response, 'registrationDate')),
    status: String(field(response, 'status') || ''),
    reservedHobbyRoomsCount: Number(field(response, 'reservedHobbyRoomsCount') || 0),
    activeListingsCount: Number(field(response, 'activeListingsCount') || 0),
  };
}

export function mapClientProfileResponse(response, currentUser = {}) {
  const fallback = currentUser || {};
  const fullName = field(response, 'fullName');
  const email = field(response, 'email');
  const phoneNumber = field(response, 'phoneNumber');
  const address = field(response, 'address');
  const url = field(response, 'url');
  const status = field(response, 'status');
  const clientId = field(response, 'clientId');

  return {
    ...fallback,
    id: clientId == null ? fallback.id || '' : String(clientId),
    name: String(fullName || fallback.name || ''),
    email: String(email || fallback.email || ''),
    phone: String(phoneNumber ?? fallback.phone ?? ''),
    address: String(address ?? fallback.address ?? ''),
    avatarUrl: String(url ?? fallback.avatarUrl ?? ''),
    accountStatus: String(status || fallback.accountStatus || ''),
    readerCard: {
      ...(fallback.readerCard || {}),
      memberId: String(
        clientId || fallback.readerCard?.memberId || fallback.id || ''
      ),
      status: String(status || fallback.readerCard?.status || ''),
    },
  };
}

export function toUpdateClientProfileRequest(updates) {
  return {
    fullName: String(updates.name || '').trim(),
    phoneNumber: String(updates.phone || '').trim() || null,
    address: String(updates.address || '').trim() || null,
    url: String(updates.avatarUrl || '').trim() || null,
  };
}

export function toChangeClientPasswordRequest(payload) {
  const newPassword = String(payload.newPassword || '');
  return {
    currentPassword: String(payload.currentPassword || ''),
    newPassword,
    confirmNewPassword: String(
      payload.confirmNewPassword || payload.confirmPassword || newPassword
    ),
  };
}
