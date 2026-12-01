'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CalendarIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  DocumentArrowDownIcon,
  MapPinIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import DataExtractor from './components/DataExtractor';
import { publishNgoOpportunity, useNgoApplications } from './hooks/useNgoApplications';
import type { OpportunityWithApplications } from './types';

export default function ApplicationsPage() {
  const { opportunities, loading, error, refetch } = useNgoApplications();
  const [publishingOpportunities, setPublishingOpportunities] = useState<Set<string>>(new Set());
  const [extractorOpen, setExtractorOpen] = useState(false);
  const [selectedOpportunityForExtract, setSelectedOpportunityForExtract] = useState<OpportunityWithApplications | null>(null);

  const allApplications = opportunities.flatMap((opportunity) => opportunity.applications);
  const statusCounts = {
    all: allApplications.length,
    unassigned: allApplications.filter((application) => !application.qualification_group_id).length,
    grouped: allApplications.filter((application) => application.qualification_group_id).length,
  };

  const handleExtractData = (opportunity: OpportunityWithApplications) => {
    setSelectedOpportunityForExtract(opportunity);
    setExtractorOpen(true);
  };

  const handlePublishOpportunity = async (opportunityId: string) => {
    try {
      setPublishingOpportunities((prev) => new Set(Array.from(prev).concat(opportunityId)));
      await publishNgoOpportunity(opportunityId);
      await refetch();
      toast.success('Opportunity published successfully!');
    } catch (publishError) {
      console.error('Error publishing opportunity:', publishError);
      toast.error(publishError instanceof Error ? publishError.message : 'Failed to publish opportunity');
    } finally {
      setPublishingOpportunities((prev) => {
        const next = new Set(prev);
        next.delete(opportunityId);
        return next;
      });
    }
  };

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
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-red-800">Error</h3>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <div className="w-full max-w-6xl mx-auto">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 mb-5 bg-gradient-to-r from-[#556B2F] to-[#6B8E23] rounded-full">
            <ClipboardDocumentListIcon className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gradient bg-gradient-to-r from-[#556B2F] to-[#6B8E23] bg-clip-text text-transparent">
            Application Management
          </h1>
          <p className="mt-2 text-sm text-gray-600">Review applications for your published opportunities</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl shadow-lg text-center">
            <div className="text-2xl font-bold text-gray-900">{opportunities.length}</div>
            <div className="text-sm text-gray-600">Published Opportunities</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-lg text-center">
            <div className="text-2xl font-bold text-blue-600">{statusCounts.all}</div>
            <div className="text-sm text-gray-600">Total Applications</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-lg text-center">
            <div className="text-2xl font-bold text-yellow-600">{statusCounts.unassigned}</div>
            <div className="text-sm text-gray-600">Not Yet Grouped</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-lg text-center">
            <div className="text-2xl font-bold text-green-600">{statusCounts.grouped}</div>
            <div className="text-sm text-gray-600">Sorted Into Groups</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-[#556B2F] to-[#6B8E23] p-6 text-white">
            <h2 className="text-xl font-bold mb-2 text-white">Published Opportunities</h2>
            <p className="text-sm opacity-90">Open an opportunity to review and manage its applications</p>
          </div>

          {opportunities.length === 0 ? (
            <div className="p-8 text-center">
              <ClipboardDocumentListIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Published Opportunities</h3>
              <p className="text-gray-600 mb-4">Your published opportunities will appear here for application management.</p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                <h4 className="font-medium text-blue-800 mb-2">To see opportunities here, you need to:</h4>
                <ol className="list-decimal list-inside space-y-1 text-blue-700 text-sm">
                  <li>Create and publish opportunities from the &quot;Manage Opportunities&quot; section</li>
                  <li>Make sure the opportunity status is set to &quot;published&quot;</li>
                  <li>Applications will then appear under each published opportunity</li>
                </ol>
              </div>
              <div className="mt-4">
                <a
                  href="/ngo/opportunities?tab=list"
                  className="inline-flex items-center px-4 py-2 bg-[#556B2F] text-white text-sm rounded-lg hover:bg-[#4a5d2a] transition-colors"
                >
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Create Your First Opportunity
                </a>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applications</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created Date</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {opportunities.map((opportunity) => (
                    <tr key={opportunity.opportunity_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="font-medium">{opportunity.title}</div>
                        <div className="text-gray-500 text-xs">{opportunity.opportunities.opportunity_type}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="flex items-center">
                          <MapPinIcon className="w-4 h-4 mr-1 text-gray-400" />
                          {opportunity.location || 'No location specified'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center space-x-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {opportunity.application_count} Total
                          </span>
                          {opportunity.applications.some((application) => !application.qualification_group_id) && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              {opportunity.applications.filter((application) => !application.qualification_group_id).length} Not grouped
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          opportunity.status === 'published'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {opportunity.status === 'published' ? 'Published' : 'Completed'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center">
                          <CalendarIcon className="w-4 h-4 mr-1" />
                          {new Date(opportunity.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <Link
                            href={`/ngo/applications/opportunities/${opportunity.opportunity_id}`}
                            className="inline-flex items-center px-3 py-1 bg-[#556B2F] text-white text-xs rounded-lg hover:bg-[#4a5d2a] transition-colors"
                          >
                            <Cog6ToothIcon className="w-4 h-4 mr-1" />
                            Manage
                          </Link>
                          {opportunity.status === 'completed' && (
                            <button
                              type="button"
                              onClick={() => handlePublishOpportunity(opportunity.opportunity_id)}
                              disabled={publishingOpportunities.has(opportunity.opportunity_id)}
                              className="inline-flex items-center px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {publishingOpportunities.has(opportunity.opportunity_id) ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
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
                              onClick={() => handleExtractData(opportunity)}
                              className="inline-flex items-center px-3 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors"
                            >
                              <DocumentArrowDownIcon className="w-4 h-4 mr-1" />
                              Extract
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selectedOpportunityForExtract && (
        <DataExtractor
          isOpen={extractorOpen}
          onClose={() => {
            setExtractorOpen(false);
            setSelectedOpportunityForExtract(null);
          }}
          opportunity={selectedOpportunityForExtract}
        />
      )}
    </div>
  );
}
