export const ACCESS_ITEMS = [
  { key: 'profile', label: 'Profile', group: 'Account' },
  { key: 'users', label: 'Users Management', group: 'Account' },
  { key: 'talents', label: 'Talents Management', group: 'Account' },
  { key: 'ngos', label: 'NGOs Management', group: 'Account' },
  { key: 'access.social', label: 'Social Media', group: 'Access Management' },
  { key: 'access.gate', label: 'Access', group: 'Access Management' },
  { key: 'external.overview', label: 'Overview', group: 'External Opportunities' },
  { key: 'external.jobs', label: 'Jobs', group: 'External Opportunities' },
  { key: 'external.funding', label: 'Funding', group: 'External Opportunities' },
  { key: 'external.training', label: 'Training', group: 'External Opportunities' },
  { key: 'internal.jobs', label: 'Jobs', group: 'Internal Opportunities' },
  { key: 'internal.fundings', label: 'Fundings', group: 'Internal Opportunities' },
  { key: 'internal.training', label: 'Training', group: 'Internal Opportunities' },
  { key: 'workshop', label: 'Workshop', group: 'Workshop' },
  { key: 'scraper.home', label: 'Scraper', group: 'Opportunities Scraper' },
  { key: 'scraper.extracted', label: 'Extracted Opportunities', group: 'Opportunities Scraper' },
  { key: 'scraper.manual', label: 'Manual Scraper', group: 'Opportunities Scraper' },
  { key: 'morchid', label: 'Morchid', group: 'Morchid' },
] as const;

export type AccessKey = (typeof ACCESS_ITEMS)[number]['key'];

export type SidebarPermissions = Record<AccessKey, boolean>;

export const ACCESS_GROUPS: { id: string; label: string; keys: AccessKey[] }[] = [
  { id: 'account', label: 'Main menu', keys: ['profile', 'users', 'talents', 'ngos'] },
  { id: 'access', label: 'Access Management', keys: ['access.social', 'access.gate'] },
  { id: 'external', label: 'External Opportunities', keys: ['external.overview', 'external.jobs', 'external.funding', 'external.training'] },
  { id: 'internal', label: 'Internal Opportunities', keys: ['internal.jobs', 'internal.fundings', 'internal.training'] },
  { id: 'workshop', label: 'Workshop', keys: ['workshop'] },
  { id: 'scraper', label: 'Opportunities Scraper', keys: ['scraper.home', 'scraper.extracted', 'scraper.manual'] },
  { id: 'morchid', label: 'Morchid', keys: ['morchid'] },
];

const ACCESS_KEY_SET = new Set<string>(ACCESS_ITEMS.map((item) => item.key));

export function emptyPermissions(value = false): SidebarPermissions {
  return Object.fromEntries(ACCESS_ITEMS.map((item) => [item.key, value])) as SidebarPermissions;
}

export function normalizePermissions(raw: unknown): SidebarPermissions {
  const permissions = emptyPermissions(false);
  if (!raw || typeof raw !== 'object') return permissions;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (ACCESS_KEY_SET.has(key) && typeof value === 'boolean') {
      permissions[key as AccessKey] = value;
    }
  }
  return permissions;
}

export function labelForKey(key: string): string {
  const item = ACCESS_ITEMS.find((entry) => entry.key === key);
  if (!item) return key;
  const grouped = item.group !== 'Account' && item.group !== 'Workshop' && item.group !== 'Morchid';
  return grouped ? `${item.group} · ${item.label}` : item.label;
}

export function requiredKeysForPath(pathname: string | null): AccessKey[] | null {
  if (!pathname) return null;
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  if (path === '/admin/Users' || path.startsWith('/admin/Users/')) return ['users'];
  if (path.startsWith('/admin/Talents')) return ['talents'];
  if (path.startsWith('/admin/NGOManagement') || path.startsWith('/admin/test-ngos')) return ['ngos'];
  if (path.startsWith('/admin/AccessManagement/SocialMedia')) return ['access.social'];
  if (path.startsWith('/admin/AccessManagement/Access')) return ['access.gate'];
  if (path.startsWith('/admin/AccessManagement')) return ['access.social', 'access.gate'];

  if (path === '/admin/ExternalOpportunities') return ['external.overview'];
  if (path.startsWith('/admin/ExternalOpportunities/Jobs')) return ['external.jobs'];
  if (path.startsWith('/admin/ExternalOpportunities/Funding')) return ['external.funding'];
  if (path.startsWith('/admin/ExternalOpportunities/Training')) return ['external.training'];
  if (path.startsWith('/admin/ExternalOpportunities/Manual')) return ['external.overview'];
  if (path.startsWith('/admin/ExternalOpportunities')) {
    return ['external.overview', 'external.jobs', 'external.funding', 'external.training'];
  }

  if (path === '/admin/InternalOpportunities') return ['internal.jobs', 'internal.fundings', 'internal.training'];
  if (path.startsWith('/admin/InternalOpportunities/Jobs')) return ['internal.jobs'];
  if (path.startsWith('/admin/InternalOpportunities/Fundings')) return ['internal.fundings'];
  if (path.startsWith('/admin/InternalOpportunities/Trainings')) return ['internal.training'];

  if (path.startsWith('/admin/Workshop')) return ['workshop'];

  if (path === '/admin/Scraper') return ['scraper.home'];
  if (path.startsWith('/admin/Scraper/extracted')) return ['scraper.extracted'];
  if (path.startsWith('/admin/Scraper/manual')) return ['scraper.manual'];

  return null;
}

export function canAccessPath(
  pathname: string | null,
  opts: { fullAccess: boolean; suspended: boolean; permissions: SidebarPermissions }
): boolean {
  if (opts.suspended) return false;
  if (opts.fullAccess) return true;
  const required = requiredKeysForPath(pathname);
  if (!required) return true;
  return required.some((key) => opts.permissions[key]);
}
