export interface QualificationGroupRow {
  id: string;
  label: string;
  color: string | null;
  sort_order: number;
}

export interface SeekerProfile {
  id: string;
  full_name: string;
  email: string;
  user_type: string;
  created_at: string;
}

export interface Application {
  id: string;
  opportunity_id: string;
  seeker_user_id: string;
  form_id: string;
  application_data: any;
  selected_cv_id?: string | null;
  selected_cv_name?: string | null;
  uploaded_cv_id?: string | null;
  uploaded_cv_name?: string | null;
  status: string;
  submitted_at: string;
  updated_at: string;
  notes?: string;
  current_step_index?: number;
  process_status?: string;
  qualification_group_id?: string | null;
  forms_templates: {
    id: string;
    title: string;
    description: string;
    sections: any;
  };
  seeker_profile: SeekerProfile | null;
}

export interface OpportunityWithApplications {
  opportunity_id: string;
  title: string;
  description: string;
  location: string;
  status: string;
  created_at: string;
  opportunities: {
    id: string;
    title: string;
    opportunity_type: string;
    created_at: string;
  };
  applications: Application[];
  application_count: number;
  qualification_groups: QualificationGroupRow[];
}

export type AttachedCv = {
  kind: 'maker' | 'pdf';
  id: string;
  name: string | null;
};

export function attachedCv(application: Application): AttachedCv | null {
  if (application.uploaded_cv_id) {
    return {
      kind: 'pdf',
      id: application.uploaded_cv_id,
      name: application.uploaded_cv_name || null,
    };
  }
  if (application.selected_cv_id) {
    return {
      kind: 'maker',
      id: application.selected_cv_id,
      name: application.selected_cv_name || null,
    };
  }
  return null;
}

export function applicantName(application: Application) {
  return application.seeker_profile?.full_name || 'Unknown Applicant';
}
