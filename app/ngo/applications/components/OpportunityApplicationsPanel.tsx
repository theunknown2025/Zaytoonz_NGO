'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowTopRightOnSquareIcon,
  CalendarIcon,
  CheckCircleIcon,
  DocumentArrowDownIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import { getQualificationGroupColorClasses } from '@/app/lib/qualificationGroups';
import { applicantName, attachedCv, type Application, type OpportunityWithApplications } from '../types';
import CvExportProgressModal, { type CvExportProgress } from './CvExportProgressModal';
import CvPreviewModal from './CvPreviewModal';
import PdfCvPreviewModal from './PdfCvPreviewModal';
import { exportCandidateCvs } from '../utils/generateCvPdfs';

export default function OpportunityApplicationsPanel({
  opportunity,
  onAssignGroup,
}: {
  opportunity: OpportunityWithApplications;
  onAssignGroup: (application: Application, groupId: string) => void;
}) {
  const [groupFilter, setGroupFilter] = useState('all');
  const [selectedApplications, setSelectedApplications] = useState<Set<string>>(new Set());
  const [cvExport, setCvExport] = useState<CvExportProgress | null>(null);
  const [cvPreview, setCvPreview] = useState<ReturnType<typeof attachedCv>>(null);

  const groups = opportunity.qualification_groups || [];
  const groupsById = new Map(groups.map((group) => [group.id, group]));

  const filteredApps = opportunity.applications.filter((application) => {
    if (groupFilter === 'all') return true;
    if (groupFilter === 'unassigned') return !application.qualification_group_id;
    return application.qualification_group_id === groupFilter;
  });

  const visibleIds = filteredApps.map((application) => application.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedApplications.has(id));
  const selectedCount = opportunity.applications.filter((application) => selectedApplications.has(application.id)).length;

  const toggleApplicationSelected = (applicationId: string) => {
    setSelectedApplications((prev) => {
      const next = new Set(prev);
      if (next.has(applicationId)) next.delete(applicationId);
      else next.add(applicationId);
      return next;
    });
  };

  const setApplicationsSelected = (applicationIds: string[], selected: boolean) => {
    setSelectedApplications((prev) => {
      const next = new Set(prev);
      applicationIds.forEach((id) => (selected ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const handleDownloadSelectedCvs = async () => {
    const selected = opportunity.applications.filter((application) => selectedApplications.has(application.id));
    const withCv = selected.filter((application) => application.selected_cv_id || application.uploaded_cv_id);
    const withoutCv = selected.filter((application) => !application.selected_cv_id && !application.uploaded_cv_id);

    if (withCv.length === 0) {
      toast.error('None of the selected candidates included a CV');
      return;
    }

    const items = withCv.map((application) => ({
      applicationId: application.id,
      cvId: (application.uploaded_cv_id || application.selected_cv_id) as string,
      candidateName: application.seeker_profile?.full_name || application.uploaded_cv_name || application.selected_cv_name || 'Candidate',
      source: application.uploaded_cv_id ? 'pdf' as const : 'maker' as const,
    }));

    setCvExport({ done: 0, total: items.length, finished: false, generated: 0, failed: [] });
    try {
      const result = await exportCandidateCvs(items, `${opportunity.title}_CVs`, (done, total) =>
        setCvExport((prev) => (prev ? { ...prev, done, total } : prev))
      );
      setCvExport((prev) =>
        prev
          ? {
              ...prev,
              finished: true,
              generated: result.generated,
              failed: [
                ...result.failed,
                ...withoutCv.map((application) => ({
                  candidateName: application.seeker_profile?.full_name || 'Unknown applicant',
                  error: 'No CV included with the application',
                })),
              ],
            }
          : prev
      );
    } catch (error) {
      console.error('Error exporting CVs:', error);
      setCvExport(null);
      toast.error(error instanceof Error ? error.message : 'Failed to generate CVs');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      <div className="p-4 bg-gray-50 border-b space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGroupFilter('all')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              groupFilter === 'all' ? 'bg-[#556B2F] text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            All ({opportunity.applications.length})
          </button>
          <button
            type="button"
            onClick={() => setGroupFilter('unassigned')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              groupFilter === 'unassigned' ? 'bg-yellow-500 text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Not grouped ({opportunity.applications.filter((application) => !application.qualification_group_id).length})
          </button>
          {groups.map((group) => {
            const colors = getQualificationGroupColorClasses(group.color);
            const count = opportunity.applications.filter((application) => application.qualification_group_id === group.id).length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setGroupFilter(group.id)}
                className={`inline-flex items-center px-3 py-1 rounded-lg text-sm font-medium border transition-colors ${
                  groupFilter === group.id ? colors.active : 'border-transparent text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className={`mr-2 h-2 w-2 rounded-full ${groupFilter === group.id ? 'bg-white' : colors.dot}`} />
                {group.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={(event) => setApplicationsSelected(visibleIds, event.target.checked)}
              disabled={visibleIds.length === 0}
              className="h-4 w-4 rounded border-gray-300 text-[#556B2F] focus:ring-[#556B2F]"
            />
            Select all shown
            {selectedCount > 0 && <span className="text-gray-500">({selectedCount} selected)</span>}
          </label>
          <button
            type="button"
            onClick={handleDownloadSelectedCvs}
            disabled={selectedCount === 0 || (cvExport !== null && !cvExport.finished)}
            className="inline-flex items-center px-3 py-1.5 bg-[#556B2F] text-white text-sm rounded-lg hover:bg-[#465924] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <DocumentArrowDownIcon className="w-4 h-4 mr-1" />
            {selectedCount > 1 ? `Download ${selectedCount} CVs (ZIP)` : 'Download CV'}
          </button>
        </div>
      </div>

      <div className="p-6">
        {filteredApps.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No applications match the current filter.</p>
        ) : (
          <div className="space-y-4">
            {filteredApps.map((application) => {
              const profile = application.seeker_profile;
              const cv = attachedCv(application);
              const group = application.qualification_group_id
                ? groupsById.get(application.qualification_group_id)
                : undefined;
              const name = applicantName(application);

              return (
                <div key={application.id} className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center space-x-4 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedApplications.has(application.id)}
                          onChange={() => toggleApplicationSelected(application.id)}
                          aria-label={`Select ${name}`}
                          className="h-4 w-4 rounded border-gray-300 text-[#556B2F] focus:ring-[#556B2F]"
                        />
                        <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center shrink-0">
                          <UserIcon className="w-6 h-6 text-gray-600" />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/ngo/applications/${application.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-gray-900 hover:text-[#556B2F] hover:underline"
                          >
                            {name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
                            {profile?.email && (
                              <span className="flex items-center">
                                <EnvelopeIcon className="w-4 h-4 mr-1" />
                                {profile.email}
                              </span>
                            )}
                            <span className="flex items-center">
                              <CalendarIcon className="w-4 h-4 mr-1" />
                              Applied {new Date(application.submitted_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {group ? (
                          <span className={`px-3 py-1 text-xs font-medium rounded-full ${getQualificationGroupColorClasses(group.color).badge}`}>
                            {group.label}
                          </span>
                        ) : (
                          <span className="px-3 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                            Not grouped
                          </span>
                        )}
                        {cv && (
                          <button
                            type="button"
                            onClick={() => setCvPreview(cv)}
                            className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 flex items-center hover:bg-blue-200"
                          >
                            <DocumentTextIcon className="w-3 h-3 mr-1" />
                            View CV
                          </button>
                        )}
                        <Link
                          href={`/ngo/applications/${application.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${name} in a new tab`}
                          className="inline-flex items-center px-3 py-1.5 bg-[#556B2F] text-white text-xs rounded-lg hover:bg-[#4a5d2a] transition-colors"
                        >
                          <ArrowTopRightOnSquareIcon className="w-4 h-4 mr-1" />
                          Open
                        </Link>
                      </div>
                    </div>
                    {groups.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 pl-0 sm:pl-[5.5rem]">
                        <span className="text-xs font-medium text-gray-500 mr-1">Move to:</span>
                        {groups.map((qualificationGroup) => {
                          const colors = getQualificationGroupColorClasses(qualificationGroup.color);
                          const isCurrent = application.qualification_group_id === qualificationGroup.id;
                          return (
                            <button
                              key={qualificationGroup.id}
                              type="button"
                              onClick={() => onAssignGroup(application, qualificationGroup.id)}
                              title={isCurrent ? 'Click again to remove from this group' : `Move to ${qualificationGroup.label}`}
                              className={`inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                                isCurrent ? colors.active : colors.button
                              }`}
                            >
                              {isCurrent && <CheckCircleIcon className="w-3.5 h-3.5 mr-1" />}
                              {qualificationGroup.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {cvPreview?.kind === 'maker' && (
        <CvPreviewModal cvId={cvPreview.id} cvName={cvPreview.name} onClose={() => setCvPreview(null)} />
      )}
      {cvPreview?.kind === 'pdf' && (
        <PdfCvPreviewModal uploadedCvId={cvPreview.id} cvName={cvPreview.name} onClose={() => setCvPreview(null)} />
      )}
      {cvExport && <CvExportProgressModal progress={cvExport} onClose={() => setCvExport(null)} />}
    </div>
  );
}
