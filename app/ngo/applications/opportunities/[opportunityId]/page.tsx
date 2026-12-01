'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CalendarIcon,
  DocumentArrowDownIcon,
  MapPinIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import ApplicationsBreadcrumbs from '../../components/ApplicationsBreadcrumbs';
import DataExtractor from '../../components/DataExtractor';
import OpportunityApplicationsPanel from '../../components/OpportunityApplicationsPanel';
import {
  publishNgoOpportunity,
  useAssignQualificationGroup,
  useNgoApplications,
} from '../../hooks/useNgoApplications';

export default function OpportunityApplicationsPage() {
  const params = useParams();
  const opportunityId = typeof params.opportunityId === 'string' ? params.opportunityId : '';
  const { opportunities, setOpportunities, loading, error, refetch } = useNgoApplications();
  const assignGroup = useAssignQualificationGroup(setOpportunities);
  const [publishing, setPublishing] = useState(false);
  const [extractorOpen, setExtractorOpen] = useState(false);

  const opportunity = opportunities.find((item) => item.opportunity_id === opportunityId);

  if (loading) {
    return (
      <div className="px-4 py-6">
        <div className="w-full max-w-6xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#556B2F]"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-6">
        <div className="w-full max-w-6xl mx-auto">
          <ApplicationsBreadcrumbs
            items={[
              { label: 'Applications Management', href: '/ngo/applications' },
              { label: 'Opportunity' },
            ]}
          />
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-red-800">Error</h3>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="px-4 py-6">
        <div className="w-full max-w-6xl mx-auto">
          <ApplicationsBreadcrumbs
            items={[
              { label: 'Applications Management', href: '/ngo/applications' },
              { label: 'Opportunity not found' },
            ]}
          />
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <h1 className="text-lg font-medium text-gray-900 mb-2">Opportunity not found</h1>
            <p className="text-gray-600 mb-4">This opportunity is not in your application list.</p>
            <Link
              href="/ngo/applications"
              className="inline-flex items-center px-4 py-2 bg-[#556B2F] text-white text-sm rounded-lg hover:bg-[#4a5d2a] transition-colors"
            >
              Back to opportunities
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const ungroupedCount = opportunity.applications.filter((application) => !application.qualification_group_id).length;

  const handlePublish = async () => {
    try {
      setPublishing(true);
      await publishNgoOpportunity(opportunity.opportunity_id);
      await refetch();
      toast.success('Opportunity published successfully!');
    } catch (publishError) {
      console.error('Error publishing opportunity:', publishError);
      toast.error(publishError instanceof Error ? publishError.message : 'Failed to publish opportunity');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="px-4 py-6">
      <div className="w-full max-w-6xl mx-auto">
        <ApplicationsBreadcrumbs
          items={[
            { label: 'Applications Management', href: '/ngo/applications' },
            { label: opportunity.title },
          ]}
        />

        <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-[#556B2F] to-[#6B8E23] p-6 text-white">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-wide opacity-80 mb-1">Opportunity</p>
                <h1 className="text-2xl font-bold text-white">{opportunity.title}</h1>
                <p className="text-sm opacity-90 mt-1">{opportunity.opportunities.opportunity_type}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {opportunity.status === 'completed' && (
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={publishing}
                    className="inline-flex items-center px-3 py-1.5 bg-white text-green-700 text-sm rounded-lg hover:bg-green-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {publishing ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-700 mr-1"></div>
                        Publishing...
                      </>
                    ) : (
                      <>
                        <PlusIcon className="w-4 h-4 mr-1" />
                        Publish
                      </>
                    )}
                  </button>
                )}
                {opportunity.application_count > 0 && (
                  <button
                    type="button"
                    onClick={() => setExtractorOpen(true)}
                    className="inline-flex items-center px-3 py-1.5 bg-white/15 text-white text-sm rounded-lg hover:bg-white/25 transition-colors"
                  >
                    <DocumentArrowDownIcon className="w-4 h-4 mr-1" />
                    Extract
                  </button>
                )}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="flex items-center">
                <MapPinIcon className="w-4 h-4 mr-1" />
                {opportunity.location || 'No location specified'}
              </span>
              <span className="flex items-center">
                <CalendarIcon className="w-4 h-4 mr-1" />
                {new Date(opportunity.created_at).toLocaleDateString()}
              </span>
              <span>{opportunity.application_count} applications</span>
              {ungroupedCount > 0 && <span>{ungroupedCount} not grouped</span>}
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/20">
                {opportunity.status === 'published' ? 'Published' : 'Completed'}
              </span>
            </div>
          </div>
        </div>

        <OpportunityApplicationsPanel opportunity={opportunity} onAssignGroup={assignGroup} />
      </div>

      {extractorOpen && (
        <DataExtractor
          isOpen={extractorOpen}
          onClose={() => setExtractorOpen(false)}
          opportunity={opportunity}
        />
      )}
    </div>
  );
}
