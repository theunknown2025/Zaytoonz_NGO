import { redirect } from 'next/navigation';
import OpportunityDetailById from '@/app/components/OpportunityDetailById';
import { buildOpportunityPath, isLegacyOpportunityIdParam } from '@/app/lib/opportunityPaths';
import { loadOpportunityPathInput } from '@/app/lib/loadOpportunityPathInput';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/** Legacy NGO id URLs redirect to org + opportunity-name paths. */
export default async function NgoOpportunityDetailPage({
  params,
}: {
  params: { id: string };
}) {
  if (isLegacyOpportunityIdParam(params.id)) {
    const input = await loadOpportunityPathInput(params.id);
    if (input) {
      redirect(buildOpportunityPath(input, 'ngo'));
    }
  }

  return <OpportunityDetailById id={params.id} audience="ngo" />;
}
