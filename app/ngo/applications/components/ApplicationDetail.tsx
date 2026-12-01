'use client';

import { useState } from 'react';
import {
  CheckCircleIcon,
  UserIcon,
  EnvelopeIcon,
  CalendarIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import ApplicationProcessPanel from '@/app/components/ApplicationProcessPanel';
import { getQualificationGroupColorClasses } from '@/app/lib/qualificationGroups';
import { applicantName, attachedCv, type Application, type OpportunityWithApplications } from '../types';
import ApplicationAnswers from './ApplicationAnswers';
import ApplicationEvaluation from './ApplicationEvaluation';
import CvPreviewModal from './CvPreviewModal';
import PdfCvPreviewModal from './PdfCvPreviewModal';

export default function ApplicationDetail({
  application,
  opportunity,
  onAssignGroup,
  onUpdated,
}: {
  application: Application;
  opportunity: OpportunityWithApplications;
  onAssignGroup: (application: Application, groupId: string) => void;
  onUpdated: () => void;
}) {
  const [cvPreview, setCvPreview] = useState<ReturnType<typeof attachedCv>>(null);
  const profile = application.seeker_profile;
  const cv = attachedCv(application);
  const groups = opportunity.qualification_groups || [];
  const currentGroup = application.qualification_group_id
    ? groups.find((group) => group.id === application.qualification_group_id)
    : undefined;

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
              <UserIcon className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{applicantName(application)}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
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
          {currentGroup ? (
            <span className={`px-3 py-1 text-xs font-medium rounded-full ${getQualificationGroupColorClasses(currentGroup.color).badge}`}>
              {currentGroup.label}
            </span>
          ) : (
            <span className="px-3 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
              Not grouped
            </span>
          )}
        </div>

        {groups.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 mr-1">Move to:</span>
            {groups.map((group) => {
              const colors = getQualificationGroupColorClasses(group.color);
              const isCurrent = application.qualification_group_id === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onAssignGroup(application, group.id)}
                  title={isCurrent ? 'Click again to remove from this group' : `Move to ${group.label}`}
                  className={`inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                    isCurrent ? colors.active : colors.button
                  }`}
                >
                  {isCurrent && <CheckCircleIcon className="w-3.5 h-3.5 mr-1" />}
                  {group.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-4 flex items-center">
              <ClipboardDocumentListIcon className="w-5 h-5 mr-2" />
              Application Answers
            </h3>
            <ApplicationAnswers application={application} />
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-4 flex items-center">
              <UserIcon className="w-5 h-5 mr-2" />
              Seeker Information
            </h3>
            {profile ? (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-800 mb-2">User Details</h4>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium text-gray-700">Name:</span> {profile.full_name}</p>
                  <p><span className="font-medium text-gray-700">Email:</span> {profile.email}</p>
                  <p><span className="font-medium text-gray-700">User Type:</span> {profile.user_type}</p>
                  <p><span className="font-medium text-gray-700">Member Since:</span> {new Date(profile.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 italic">No user information available</p>
            )}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <h3 className="font-medium text-gray-900 mb-4 flex items-center">
            <DocumentTextIcon className="w-5 h-5 mr-2" />
            Curriculum Vitae (CV)
          </h3>
          {cv ? (
            <button
              type="button"
              onClick={() => setCvPreview(cv)}
              className="inline-flex items-center rounded-lg bg-[#556B2F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#465924]"
            >
              View CV{cv.name ? `: ${cv.name}` : ''}
            </button>
          ) : (
            <p className="text-sm text-gray-500">No CV was included with this application.</p>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <ApplicationProcessPanel
            applicationId={application.id}
            mode="ngo"
            onUpdated={onUpdated}
          />
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <ApplicationEvaluation
            applicationId={application.id}
            opportunityId={opportunity.opportunity_id}
            applicantName={applicantName(application)}
          />
        </div>
      </div>

      {cvPreview?.kind === 'maker' && (
        <CvPreviewModal cvId={cvPreview.id} cvName={cvPreview.name} onClose={() => setCvPreview(null)} />
      )}
      {cvPreview?.kind === 'pdf' && (
        <PdfCvPreviewModal uploadedCvId={cvPreview.id} cvName={cvPreview.name} onClose={() => setCvPreview(null)} />
      )}
    </div>
  );
}
