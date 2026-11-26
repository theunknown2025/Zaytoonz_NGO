import { redirect } from 'next/navigation';
import OpportunityDetailById from '@/app/components/OpportunityDetailById';
import { buildOpportunityPath, isLegacyOpportunityIdParam } from '@/app/lib/opportunityPaths';
import { loadOpportunityPathInput } from '@/app/lib/loadOpportunityPathInput';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Legacy id URLs (/seeker/opportunities/{uuid}) redirect to
 * /seeker/opportunities/{org-slug}/{title-slug}--{id}
 */
export default async function OpportunityDetailPage({
  params,
}: {
  params: { id: string };
}) {
  if (isLegacyOpportunityIdParam(params.id)) {
    const input = await loadOpportunityPathInput(params.id);
    if (input) {
      redirect(buildOpportunityPath(input, 'seeker'));
    }
  }

  return <OpportunityDetailById id={params.id} audience="seeker" />;
}
