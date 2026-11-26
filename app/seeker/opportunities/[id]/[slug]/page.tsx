import { notFound } from 'next/navigation';
import OpportunityDetailById from '@/app/components/OpportunityDetailById';
import { parseOpportunitySlugParam } from '@/app/lib/opportunityPaths';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Pretty URL: /seeker/opportunities/{organization-slug}/{opportunity-slug}--{id}
 * The first dynamic segment is the organization slug (folder is still named [id] for
 * Next.js compatibility with existing /[id]/form and /[id]/email routes).
 */
export default async function OpportunityDetailBySlugPage({
  params,
}: {
  params: { id: string; slug: string };
}) {
  const parsed = parseOpportunitySlugParam(params.slug);
  if (!parsed) {
    notFound();
  }

  return <OpportunityDetailById id={parsed.id} audience="seeker" />;
}
