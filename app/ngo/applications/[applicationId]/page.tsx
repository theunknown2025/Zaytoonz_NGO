'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import ApplicationDetail from '../components/ApplicationDetail';
import ApplicationsBreadcrumbs from '../components/ApplicationsBreadcrumbs';
import { useAssignQualificationGroup, useNgoApplications } from '../hooks/useNgoApplications';
import { applicantName } from '../types';

export default function ApplicationPage() {
  const params = useParams();
  const applicationId = typeof params.applicationId === 'string' ? params.applicationId : '';
  const { opportunities, setOpportunities, loading, error, refetch } = useNgoApplications();
  const assignGroup = useAssignQualificationGroup(setOpportunities);

  const opportunity = opportunities.find((item) =>
    item.applications.some((application) => application.id === applicationId)
  );
  const application = opportunity?.applications.find((item) => item.id === applicationId);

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
              { label: 'Application' },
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

  if (!opportunity || !application) {
    return (
      <div className="px-4 py-6">
        <div className="w-full max-w-6xl mx-auto">
          <ApplicationsBreadcrumbs
            items={[
              { label: 'Applications Management', href: '/ngo/applications' },
              { label: 'Application not found' },
            ]}
          />
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <h1 className="text-lg font-medium text-gray-900 mb-2">Application not found</h1>
            <p className="text-gray-600 mb-4">This application is not in your list.</p>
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

  return (
    <div className="px-4 py-6">
      <div className="w-full max-w-6xl mx-auto">
        <ApplicationsBreadcrumbs
          items={[
            { label: 'Applications Management', href: '/ngo/applications' },
            { label: opportunity.title, href: `/ngo/applications/opportunities/${opportunity.opportunity_id}` },
            { label: applicantName(application) },
          ]}
        />
        <ApplicationDetail
          application={application}
          opportunity={opportunity}
          onAssignGroup={assignGroup}
          onUpdated={refetch}
        />
      </div>
    </div>
  );
}
