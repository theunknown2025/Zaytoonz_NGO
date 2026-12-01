type ContactFields = {
  email?: string | null;
  legal_rep_name?: string | null;
  legal_rep_email?: string | null;
  legal_rep_phone?: string | null;
  legal_rep_function?: string | null;
  show_contact_info?: boolean | null;
  additional_info?: Array<{ type?: string | null }> | null;
};

/** Contact stays visible unless the NGO has explicitly turned it off. */
export function isContactVisible(profile: { show_contact_info?: boolean | null } | null | undefined): boolean {
  return profile?.show_contact_info !== false;
}

/** Remove organization and legal-representative contact from a public payload. */
export function redactPublicContact<T extends ContactFields>(profile: T): T {
  if (isContactVisible(profile)) return profile;

  return {
    ...profile,
    email: '',
    legal_rep_name: '',
    legal_rep_email: '',
    legal_rep_phone: '',
    legal_rep_function: '',
    show_contact_info: false,
    additional_info: Array.isArray(profile.additional_info)
      ? profile.additional_info.filter((info) => info?.type !== 'email')
      : profile.additional_info,
  };
}
