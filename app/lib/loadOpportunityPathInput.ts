import { supabase } from '@/app/lib/supabase';
import {
  getOpportunityById,
  opportunityFromExtractedRecord,
  opportunityFromScrapedRecord,
} from '@/app/lib/opportunities';
import type { OpportunityPathInput } from '@/app/lib/opportunityPaths';
import { opportunityOrganizationLabel } from '@/app/lib/opportunityPaths';

/** Load id/title/organization for pretty-URL redirects and link building. */
export async function loadOpportunityPathInput(
  id: string
): Promise<OpportunityPathInput | null> {
  try {
    if (id.startsWith('extracted_')) {
      const extractedId = id.replace('extracted_', '');
      const { data } = await supabase
        .from('extracted_opportunity_content')
        .select(
          `
          *,
          ngo_profile ( id, name, email, profile_image_url )
        `
        )
        .eq('id', extractedId)
        .maybeSingle();
      if (!data) return null;
      const opp = opportunityFromExtractedRecord(data);
      return {
        id: opp.id,
        title: opp.title,
        organization: opportunityOrganizationLabel(opp),
      };
    }

    if (id.startsWith('scraped_')) {
      const scrapedId = id.replace('scraped_', '');
      const { data } = await supabase
        .from('scraped_opportunities')
        .select(`*, scraped_opportunity_details ( * )`)
        .eq('id', scrapedId)
        .eq('status', 'active')
        .maybeSingle();
      if (!data) return null;
      const opp = opportunityFromScrapedRecord(data);
      return {
        id: opp.id,
        title: opp.title,
        organization: opportunityOrganizationLabel(opp),
      };
    }

    const { opportunity } = await getOpportunityById(id);
    if (!opportunity) return null;
    return {
      id: opportunity.id,
      title: opportunity.title,
      organization: opportunityOrganizationLabel(opportunity),
    };
  } catch (err) {
    console.error('loadOpportunityPathInput failed:', err);
    return null;
  }
}
