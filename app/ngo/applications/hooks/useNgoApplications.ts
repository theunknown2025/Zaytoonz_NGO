'use client';

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/app/lib/auth';
import type { Application, OpportunityWithApplications } from '../types';

export function useNgoApplications() {
  const { user: authUser } = useAuth();
  const [opportunities, setOpportunities] = useState<OpportunityWithApplications[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApplications = useCallback(async (options?: { silent?: boolean }) => {
    if (!authUser?.id) {
      setLoading(false);
      setError('User not authenticated');
      return;
    }

    try {
      if (!options?.silent) setLoading(true);
      const response = await fetch(`/api/ngo/applications?userId=${authUser.id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch applications');
      }

      setOpportunities(
        (data.opportunities || []).map((opportunity: OpportunityWithApplications) => ({
          ...opportunity,
          applications: (opportunity.applications || []).filter(
            (application) => application.status?.toLowerCase() !== 'withdrawn'
          ),
        }))
      );
      setError(null);
    } catch (fetchError) {
      console.error('Error fetching applications:', fetchError);
      setError(fetchError instanceof Error ? fetchError.message : 'Failed to fetch applications');
    } finally {
      if (!options?.silent) setLoading(false);
    }
  }, [authUser?.id]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const refetch = useCallback(() => fetchApplications({ silent: true }), [fetchApplications]);

  return { opportunities, setOpportunities, loading, error, refetch };
}

export function useAssignQualificationGroup(
  setOpportunities: Dispatch<SetStateAction<OpportunityWithApplications[]>>
) {
  const setApplicationGroupLocally = (applicationId: string, groupId: string | null) => {
    setOpportunities((prev) =>
      prev.map((opp) => ({
        ...opp,
        applications: opp.applications.map((app) =>
          app.id === applicationId ? { ...app, qualification_group_id: groupId } : app
        ),
      }))
    );
  };

  return async (application: Application, groupId: string) => {
    const previousGroupId = application.qualification_group_id ?? null;
    const nextGroupId = previousGroupId === groupId ? null : groupId;
    setApplicationGroupLocally(application.id, nextGroupId);

    try {
      const response = await fetch('/api/ngo/applications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: application.id, qualificationGroupId: nextGroupId }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to move application');
      }
    } catch (assignError) {
      setApplicationGroupLocally(application.id, previousGroupId);
      toast.error(assignError instanceof Error ? assignError.message : 'Failed to move application');
    }
  };
}

export async function publishNgoOpportunity(opportunityId: string) {
  const response = await fetch('/api/ngo/applications', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ opportunityId, action: 'publish' }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to publish opportunity');
  }
}
