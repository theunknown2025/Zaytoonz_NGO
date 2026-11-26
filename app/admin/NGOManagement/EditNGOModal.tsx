"use client";

import { useEffect, useState } from "react";
import {
  BuildingOfficeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { type NGOProfile } from "./supabaseService";

interface EditNGOModalProps {
  ngo: NGOProfile | null;
  onClose: () => void;
  onSaved: () => void;
}

interface NGOEditForm {
  name: string;
  email: string;
  year_created: string;
  legal_rep_name: string;
  legal_rep_email: string;
  legal_rep_phone: string;
  legal_rep_function: string;
  mission_statement: string;
  profile_image_url: string;
  logo_url: string;
  banner_url: string;
  admin_notes: string;
}

const emptyForm: NGOEditForm = {
  name: "",
  email: "",
  year_created: "",
  legal_rep_name: "",
  legal_rep_email: "",
  legal_rep_phone: "",
  legal_rep_function: "",
  mission_statement: "",
  profile_image_url: "",
  logo_url: "",
  banner_url: "",
  admin_notes: "",
};

function formFromProfile(profile: Partial<NGOProfile> | null): NGOEditForm {
  if (!profile) return emptyForm;
  return {
    name: profile.name || "",
    email: profile.email || "",
    year_created: profile.year_created || "",
    legal_rep_name: profile.legal_rep_name || "",
    legal_rep_email: profile.legal_rep_email || "",
    legal_rep_phone: profile.legal_rep_phone || "",
    legal_rep_function: profile.legal_rep_function || "",
    mission_statement: profile.mission_statement || "",
    profile_image_url: profile.profile_image_url || "",
    logo_url: profile.logo_url || "",
    banner_url: profile.banner_url || "",
    admin_notes: profile.admin_notes || "",
  };
}

const inputClass =
  "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#556B2F] focus:outline-none focus:ring-1 focus:ring-[#556B2F]";

export default function EditNGOModal({ ngo, onClose, onSaved }: EditNGOModalProps) {
  const [form, setForm] = useState<NGOEditForm>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!ngo) {
      setForm(emptyForm);
      setLoaded(false);
      return;
    }

    let cancelled = false;
    setForm(formFromProfile(ngo));
    setLoaded(false);
    setLoading(true);

    (async () => {
      try {
        const response = await fetch(`/api/admin/ngos/${ngo.id}/details`);
        const details = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !details) {
          toast.error("Could not load the full NGO profile");
          return;
        }
        setForm(formFromProfile(details));
        setLoaded(true);
      } catch {
        if (!cancelled) toast.error("Could not load the full NGO profile");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ngo]);

  if (!ngo) return null;

  const updateField = (field: keyof NGOEditForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSave = async () => {
    if (!loaded) return;
    if (!form.name.trim()) {
      toast.error("Organization name is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.error("Enter a valid organization email");
      return;
    }
    if (form.legal_rep_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.legal_rep_email.trim())) {
      toast.error("Enter a valid legal representative email");
      return;
    }
    if (form.year_created.trim().length > 20) {
      toast.error("Year created is too long");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/ngos/${ngo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || "Could not save NGO information");
      }
      toast.success("NGO information updated");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save NGO information");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-600/50">
      <div className="relative top-10 mx-auto mb-10 w-11/12 max-w-4xl rounded-md border bg-white p-5 shadow-lg">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="flex items-center text-2xl font-bold text-gray-900">
              <BuildingOfficeIcon className="mr-2 h-6 w-6 text-[#556B2F]" />
              Edit NGO information
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Update the organization profile. The login account stays the same.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Close"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {loading && (
          <p className="mb-4 text-sm text-gray-500">Loading the latest NGO information…</p>
        )}

        <div className="space-y-6">
          <section className="rounded-lg bg-gray-50 p-6">
            <h4 className="mb-4 text-lg font-semibold text-gray-900">Organization</h4>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700">
                Organization name
                <input
                  className={inputClass}
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Email
                <input
                  type="email"
                  className={inputClass}
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Year created
                <input
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="2012"
                  className={inputClass}
                  value={form.year_created}
                  onChange={(event) => updateField("year_created", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
              <label className="block text-sm font-medium text-gray-700 md:col-span-2">
                Mission statement
                <textarea
                  rows={4}
                  className={inputClass}
                  value={form.mission_statement}
                  onChange={(event) => updateField("mission_statement", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg bg-gray-50 p-6">
            <h4 className="mb-4 text-lg font-semibold text-gray-900">Legal representative</h4>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700">
                Name
                <input
                  className={inputClass}
                  value={form.legal_rep_name}
                  onChange={(event) => updateField("legal_rep_name", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Function
                <input
                  className={inputClass}
                  value={form.legal_rep_function}
                  onChange={(event) => updateField("legal_rep_function", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Email
                <input
                  type="email"
                  className={inputClass}
                  value={form.legal_rep_email}
                  onChange={(event) => updateField("legal_rep_email", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Phone
                <input
                  className={inputClass}
                  value={form.legal_rep_phone}
                  onChange={(event) => updateField("legal_rep_phone", event.target.value)}
                  disabled={!loaded || saving}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg bg-gray-50 p-6">
            <h4 className="mb-4 text-lg font-semibold text-gray-900">Images</h4>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ImageField
                label="Profile image URL"
                value={form.profile_image_url}
                disabled={!loaded || saving}
                onChange={(value) => updateField("profile_image_url", value)}
              />
              <ImageField
                label="Logo URL"
                value={form.logo_url}
                disabled={!loaded || saving}
                onChange={(value) => updateField("logo_url", value)}
              />
              <div className="md:col-span-2">
                <ImageField
                  label="Banner URL"
                  value={form.banner_url}
                  disabled={!loaded || saving}
                  onChange={(value) => updateField("banner_url", value)}
                  wide
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg bg-gray-50 p-6">
            <h4 className="mb-4 text-lg font-semibold text-gray-900">Admin notes</h4>
            <label className="block text-sm font-medium text-gray-700">
              Notes
              <textarea
                rows={3}
                className={inputClass}
                value={form.admin_notes}
                onChange={(event) => updateField("admin_notes", event.target.value)}
                disabled={!loaded || saving}
              />
            </label>
          </section>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!loaded || saving}
            className="rounded-md bg-[#556B2F] px-4 py-2 text-sm font-medium text-white hover:bg-[#4A5D28] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ImageField({
  label,
  value,
  disabled,
  onChange,
  wide = false,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  wide?: boolean;
}) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [value]);

  return (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <input
        className={inputClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        placeholder="https://"
      />
      {value && !broken && (
        <img
          src={value}
          alt=""
          onError={() => setBroken(true)}
          className={`mt-2 rounded-lg object-cover ${wide ? "h-24 w-full" : "h-20 w-20"}`}
        />
      )}
    </label>
  );
}
