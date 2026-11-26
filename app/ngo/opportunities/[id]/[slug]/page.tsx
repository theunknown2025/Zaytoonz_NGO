import { notFound } from 'next/navigation';
import OpportunityDetailById from '@/app/components/OpportunityDetailById';
import { parseOpportunitySlugParam } from '@/app/lib/opportunityPaths';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Pretty URL: /ngo/opportunities/{organization-slug}/{opportunity-slug}--{id}
 */
export default async function NgoOpportunityDetailBySlugPage({
  params,
}: {
  params: { id: string; slug: string };
}) {
  const parsed = parseOpportunitySlugParam(params.slug);
  if (!parsed) {
    notFound();
  }

  return <OpportunityDetailById id={parsed.id} audience="ngo" />;
}
