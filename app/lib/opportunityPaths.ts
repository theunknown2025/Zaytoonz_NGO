/**
 * Pretty opportunity URLs:
 *   /seeker/opportunities/{organization-slug}/{opportunity-slug}--{id}
 * The human-readable name leads; `--{id}` keeps lookup unique without putting a bare UUID in the path.
 */

export type OpportunityPathInput = {
  id: string;
  title?: string | null;
  organization?: string | null;
};

const RESERVED_OPPORTUNITY_SEGMENTS = new Set([
  'applications',
  'alerts',
  'external',
  'navigate',
  'form',
  'email',
]);

export function slugifySegment(text: string | null | undefined, fallback = 'item'): string {
  const slug = (text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
  return slug || fallback;
}

export function isLegacyOpportunityIdParam(segment: string): boolean {
  if (!segment || RESERVED_OPPORTUNITY_SEGMENTS.has(segment)) return false;
  if (segment.startsWith('scraped_') || segment.startsWith('extracted_')) return true;
  // UUID (with or without braces)
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment);
}

export function buildOpportunityPath(
  opportunity: OpportunityPathInput,
  base: 'seeker' | 'ngo' = 'seeker'
): string {
  const orgSlug = slugifySegment(opportunity.organization, 'organization');
  const titleSlug = slugifySegment(opportunity.title, 'opportunity');
  return `/${base}/opportunities/${orgSlug}/${titleSlug}--${opportunity.id}`;
}

export function buildOpportunityAbsoluteUrl(
  opportunity: OpportunityPathInput,
  base: 'seeker' | 'ngo' = 'seeker'
): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  return `${site}${buildOpportunityPath(opportunity, base)}`;
}

/** Parse `{title-slug}--{id}` from the last URL segment. */
export function parseOpportunitySlugParam(
  slugParam: string
): { titleSlug: string; id: string } | null {
  const idx = slugParam.lastIndexOf('--');
  if (idx <= 0 || idx >= slugParam.length - 2) return null;
  const titleSlug = slugParam.slice(0, idx);
  const id = slugParam.slice(idx + 2);
  if (!titleSlug || !id) return null;
  return { titleSlug, id };
}

export function opportunityOrganizationLabel(
  opportunity: { organization?: string | null; organizationProfile?: { name?: string } | null }
): string {
  return (
    opportunity.organization?.trim() ||
    opportunity.organizationProfile?.name?.trim() ||
    'Organization'
  );
}
