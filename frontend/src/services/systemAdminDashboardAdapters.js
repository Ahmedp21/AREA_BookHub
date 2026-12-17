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
    throw new Error('The BookHub server returned an invalid dashboard response.');
  }
}

function numberValue(value, label) {
  if (value === null || value === undefined || value === '') {
    throw new Error(`The dashboard response is missing ${label}.`);
  }
  const result = Number(value);
  if (!Number.isFinite(result)) {
    throw new Error(`The dashboard response contains an invalid ${label}.`);
  }
  return result;
}

function chartList(response, label, valueLabel) {
  const payload = field(response, label);
  if (!Array.isArray(payload)) {
    throw new Error(`The dashboard response contains an invalid ${label} list.`);
  }

  return payload.map((item) => {
    const month = field(item, 'month');
    if (month === null || month === undefined || month === '') {
      throw new Error(`The dashboard response contains an invalid ${label} month.`);
    }
    return {
      name: String(month),
      [valueLabel]: numberValue(field(item, valueLabel), `${label} ${valueLabel}`),
    };
  });
}

export function adaptSystemAdminDashboardResponse(response) {
  const payload = parseResponse(response);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The BookHub server returned an invalid dashboard response.');
  }

  return {
    totalUsers: numberValue(field(payload, 'totalUsers'), 'totalUsers'),
    verifiedVenues: numberValue(
      field(payload, 'verifiedVenues'),
      'verifiedVenues'
    ),
    totalLibraries: numberValue(
      field(payload, 'totalLibraries'),
      'totalLibraries'
    ),
    totalHobbyHubs: numberValue(
      field(payload, 'totalHobbyHubs'),
      'totalHobbyHubs'
    ),
    platformRevenue: numberValue(
      field(payload, 'platformRevenue'),
      'platformRevenue'
    ),
    totalOrders: numberValue(field(payload, 'totalOrders'), 'totalOrders'),
    userGrowth: chartList(payload, 'userGrowth', 'usersCount').map(
      ({ name, usersCount }) => ({ name, users: usersCount })
    ),
    salesRevenue: chartList(payload, 'salesRevenue', 'revenue'),
  };
}
