'use client';

import React from 'react';
import type { Opportunity, RelatedOpportunitySummary } from '@/app/lib/opportunities';
import { buildOpportunityAbsoluteUrl } from '@/app/lib/opportunityPaths';
import UnifiedSeekerOpportunityDetail, {
  type OpportunityDetailAudience,
} from './UnifiedSeekerOpportunityDetail';

interface OpportunityPageWrapperProps {
  opportunity: Opportunity;
  relatedOpportunities?: RelatedOpportunitySummary[];
  ngoPageId?: string | null;
  audience?: OpportunityDetailAudience;
}

/** NGO partner postings: same layout as curated listings; application requires sign-in. */
export default function OpportunityPageWrapper({
  opportunity,
  relatedOpportunities = [],
  ngoPageId = null,
  audience = 'seeker',
}: OpportunityPageWrapperProps) {
  const pageUrl = buildOpportunityAbsoluteUrl(
    {
      id: opportunity.id,
      title: opportunity.title,
      organization: opportunity.organization,
    },
    audience === 'ngo' ? 'ngo' : 'seeker'
  );

  return (
    <UnifiedSeekerOpportunityDetail
      opportunity={opportunity}
      pageUrl={pageUrl}
      applyAuthRequired
      listingKind="ngo_partner"
      richDescription
      relatedOpportunities={relatedOpportunities}
      ngoPageId={ngoPageId}
      audience={audience}
    />
  );
}
