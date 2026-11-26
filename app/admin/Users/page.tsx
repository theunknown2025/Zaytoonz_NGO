'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowPathIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  NoSymbolIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  UsersIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useAuth } from '@/app/lib/auth';
import {
  ACCESS_GROUPS,
  ACCESS_ITEMS,
  AccessKey,
  emptyPermissions,
  labelForKey,
  SidebarPermissions,
} from '@/app/lib/adminAccess';

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  createdAt: string | null;
  status: 'active' | 'suspended';
  fullAccess: boolean;
  permissions: SidebarPermissions;
  managed: boolean;
};

type EditorMode = 'create' | 'edit' | 'view';

type FormState = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  fullAccess: boolean;
  permissions: SidebarPermissions;
};

const blankForm = (): FormState => ({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  fullAccess: false,
  permissions: emptyPermissions(true),
});

function authHeaders(userId?: string) {
  return {
    'Content-Type': 'application/json',
    'x-user-id': userId || '',
  };
}

function Toggle({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
        checked ? 'bg-[#556B2F]' : 'bg-gray-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function UsersManagementPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [editor, setEditor] = useState<{ mode: EditorMode; userId?: string } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm);
  const [saving, setSaving] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const loadUsers = useCallback(async () => {
    if (!user?.id) {
      setUsers([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/users/', {
        headers: authHeaders(user.id),
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Failed to load users.');
        setUsers([]);
        return;
      }
      setUsers(data.users || []);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return users.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (!term) return true;
      return entry.fullName.toLowerCase().includes(term) || entry.email.toLowerCase().includes(term);
    });
  }, [users, query, statusFilter]);

  const counts = useMemo(() => ({
    total: users.length,
    active: users.filter((entry) => entry.status === 'active').length,
    suspended: users.filter((entry) => entry.status === 'suspended').length,
  }), [users]);

  const openCreate = () => {
    setForm(blankForm());
    setEditor({ mode: 'create' });
  };

  const openUser = (entry: AdminUser, mode: 'edit' | 'view') => {
    setForm({
      fullName: entry.fullName,
      email: entry.email,
      password: '',
      confirmPassword: '',
      fullAccess: entry.fullAccess,
      permissions: entry.fullAccess ? emptyPermissions(true) : { ...entry.permissions },
    });
    setEditor({ mode, userId: entry.id });
  };

  const setPermission = (key: AccessKey, value: boolean) => {
    setForm((current) => ({
      ...current,
      permissions: { ...current.permissions, [key]: value },
    }));
  };

  const setGroup = (keys: AccessKey[], value: boolean) => {
    setForm((current) => {
      const permissions = { ...current.permissions };
      keys.forEach((key) => {
        permissions[key] = value;
      });
      return { ...current, permissions };
    });
  };

  const saveUser = async () => {
    if (!user?.id || !editor || editor.mode === 'view') return;
    if (!form.fullName.trim() || !form.email.trim()) {
      toast.error('Name and email are required.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (editor.mode === 'create' && form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (editor.mode === 'edit' && form.password && form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    const removesOwnUsersAccess = editor.mode === 'edit'
      && editor.userId === user.id
      && !form.fullAccess
      && !form.permissions.users;
    if (removesOwnUsersAccess) {
      const confirmed = window.confirm('You are turning off Users Management on your own account. You will not be able to open this page after saving.');
      if (!confirmed) return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        fullAccess: form.fullAccess,
        permissions: form.permissions,
      };
      const response = await fetch(
        editor.mode === 'create' ? '/api/admin/users/' : `/api/admin/users/${editor.userId}/`,
        {
          method: editor.mode === 'create' ? 'POST' : 'PATCH',
          headers: authHeaders(user.id),
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || 'Could not save the user.');
        return;
      }
      toast.success(editor.mode === 'create' ? 'User created.' : 'User updated.');
      setEditor(null);
      await loadUsers();
    } catch {
      toast.error('Could not save the user.');
    } finally {
      setSaving(false);
    }
  };

  const setRoleStatus = async (entry: AdminUser, status: 'active' | 'suspended') => {
    if (!user?.id) return;
    setPendingId(entry.id);
    try {
      const response = await fetch(`/api/admin/users/${entry.id}/`, {
        method: 'PATCH',
        headers: authHeaders(user.id),
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || 'Could not update this role.');
        return;
      }
      toast.success(status === 'suspended' ? 'Role suspended.' : 'Role restored.');
      setUsers((current) => current.map((item) => (item.id === entry.id ? data.user : item)));
    } catch {
      toast.error('Could not update this role.');
    } finally {
      setPendingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!user?.id || !deleteTarget) return;
    setPendingId(deleteTarget.id);
    try {
      const response = await fetch(`/api/admin/users/${deleteTarget.id}/`, {
        method: 'DELETE',
        headers: authHeaders(user.id),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || 'Could not delete this user.');
        return;
      }
      toast.success('User deleted.');
      setUsers((current) => current.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete this user.');
    } finally {
      setPendingId(null);
    }
  };

  const readOnly = editor?.mode === 'view';
  const visiblePermissions = form.fullAccess ? emptyPermissions(true) : form.permissions;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Users Management</h1>
          <p className="mt-1 text-sm text-gray-500 max-w-xl">
            Create admin users and choose which sidebar sections each person can open. You can view, edit, suspend, or delete them from the list.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={!user}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#556B2F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#465924] disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" />
          Create user
        </button>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <UsersIcon className="mx-auto h-8 w-8 text-[#556B2F]" />
          <p className="mt-3 text-sm text-gray-600">Sign in with an admin account to manage users.</p>
          <Link href="/auth/signin" className="mt-4 inline-block text-sm font-medium text-[#556B2F] hover:underline">
            Go to sign in
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: 'Total', value: counts.total },
              { label: 'Active', value: counts.active },
              { label: 'Suspended', value: counts.suspended },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-gray-200 bg-white px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-gray-500">{stat.label}</p>
                <p className="mt-1 text-2xl font-semibold text-gray-900">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="mb-4 space-y-3">
            <div className="relative max-w-md">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name or email"
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#556B2F]"
              />
            </div>
            <div className="flex gap-2">
              {(['all', 'active', 'suspended'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStatusFilter(filter)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${
                    statusFilter === filter
                      ? 'bg-[#556B2F] text-white'
                      : 'bg-white border border-gray-200 text-gray-600'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-sm text-gray-500">
                <ArrowPathIcon className="mr-2 h-4 w-4 animate-spin" />
                Loading users…
              </div>
            ) : error ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-red-600">{error}</p>
                <button type="button" onClick={loadUsers} className="mt-3 text-sm font-medium text-[#556B2F]">
                  Try again
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-gray-500">
                {users.length === 0 ? 'No admin users yet. Create the first one.' : 'No users match this search.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">User</th>
                      <th className="px-4 py-3 font-medium">Sidebar access</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map((entry) => {
                      const enabled = ACCESS_ITEMS.filter((item) => entry.fullAccess || entry.permissions[item.key]);
                      const preview = enabled.slice(0, 3);
                      const isSelf = entry.id === user.id;
                      const busy = pendingId === entry.id;
                      return (
                        <tr key={entry.id} className="align-top">
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#556B2F]/10 text-sm font-semibold text-[#556B2F]">
                                {entry.fullName.charAt(0).toUpperCase() || 'A'}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">
                                  {entry.fullName}
                                  {isSelf && <span className="ml-2 text-xs font-normal text-gray-400">You</span>}
                                </p>
                                <p className="text-gray-500">{entry.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            {entry.fullAccess ? (
                              <span className="inline-flex rounded-full bg-[#556B2F]/10 px-2.5 py-1 text-xs font-medium text-[#556B2F]">
                                Full access
                              </span>
                            ) : enabled.length === 0 ? (
                              <span className="text-xs text-gray-400">No sections</span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {preview.map((item) => (
                                  <span key={item.key} className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700">
                                    {labelForKey(item.key)}
                                  </span>
                                ))}
                                {enabled.length > preview.length && (
                                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-500">
                                    +{enabled.length - preview.length}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                entry.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {entry.status === 'active' ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex justify-end gap-1">
                              <IconButton title="View" onClick={() => openUser(entry, 'view')} disabled={busy}>
                                <EyeIcon className="h-4 w-4" />
                              </IconButton>
                              <IconButton title="Edit" onClick={() => openUser(entry, 'edit')} disabled={busy}>
                                <PencilSquareIcon className="h-4 w-4" />
                              </IconButton>
                              {entry.status === 'active' ? (
                                <IconButton
                                  title={isSelf ? 'You cannot suspend your own role' : 'Suspend role'}
                                  onClick={() => setRoleStatus(entry, 'suspended')}
                                  disabled={busy || isSelf}
                                >
                                  <NoSymbolIcon className="h-4 w-4" />
                                </IconButton>
                              ) : (
                                <IconButton title="Restore role" onClick={() => setRoleStatus(entry, 'active')} disabled={busy}>
                                  <CheckCircleIcon className="h-4 w-4" />
                                </IconButton>
                              )}
                              <IconButton
                                title={isSelf ? 'You cannot delete your own account' : 'Delete'}
                                onClick={() => setDeleteTarget(entry)}
                                disabled={busy || isSelf}
                                danger
                              >
                                <TrashIcon className="h-4 w-4" />
                              </IconButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {editor && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-8">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                {editor.mode === 'create' ? 'Create user' : editor.mode === 'edit' ? 'Edit user' : 'User details'}
              </h2>
              <button type="button" onClick={() => setEditor(null)} className="text-sm text-gray-500 hover:text-gray-800">
                Close
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name">
                  <input
                    value={form.fullName}
                    disabled={readOnly}
                    onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#556B2F] disabled:bg-gray-50"
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={form.email}
                    disabled={readOnly}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#556B2F] disabled:bg-gray-50"
                  />
                </Field>
                {!readOnly && (
                  <>
                    <Field label={editor.mode === 'create' ? 'Password' : 'New password'}>
                      <input
                        type="password"
                        value={form.password}
                        placeholder={editor.mode === 'edit' ? 'Leave blank to keep the current password' : ''}
                        onChange={(event) => setForm({ ...form, password: event.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#556B2F]"
                      />
                    </Field>
                    <Field label="Confirm password">
                      <input
                        type="password"
                        value={form.confirmPassword}
                        onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#556B2F]"
                      />
                    </Field>
                  </>
                )}
              </div>

              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Full access</p>
                    <p className="text-xs text-gray-500">Opens every sidebar section. Turn this off to choose sections one by one.</p>
                  </div>
                  <Toggle
                    label="Full access"
                    checked={form.fullAccess}
                    disabled={readOnly}
                    onChange={(next) => setForm({ ...form, fullAccess: next })}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900">Sidebar sections</p>
                  {!readOnly && !form.fullAccess && (
                    <div className="flex gap-3 text-xs font-medium">
                      <button type="button" className="text-[#556B2F]" onClick={() => setForm({ ...form, permissions: emptyPermissions(true) })}>
                        Select all
                      </button>
                      <button type="button" className="text-gray-500" onClick={() => setForm({ ...form, permissions: emptyPermissions(false) })}>
                        Clear
                      </button>
                    </div>
                  )}
                </div>
                {ACCESS_GROUPS.map((group) => {
                  const groupOn = group.keys.every((key) => visiblePermissions[key]);
                  const single = group.keys.length === 1;
                  return (
                    <div key={group.id} className="rounded-2xl border border-gray-100 bg-gray-50/70 p-3">
                      <div className="flex items-center justify-between gap-3 px-1">
                        <p className="text-sm font-medium text-gray-800">{single ? ACCESS_ITEMS.find((item) => item.key === group.keys[0])?.label : group.label}</p>
                        {!single && (
                          <Toggle
                            label={`${group.label} sections`}
                            checked={groupOn}
                            disabled={readOnly || form.fullAccess}
                            onChange={(next) => setGroup(group.keys, next)}
                          />
                        )}
                        {single && (
                          <Toggle
                            label={ACCESS_ITEMS.find((item) => item.key === group.keys[0])?.label || group.label}
                            checked={visiblePermissions[group.keys[0]]}
                            disabled={readOnly || form.fullAccess}
                            onChange={(next) => setPermission(group.keys[0], next)}
                          />
                        )}
                      </div>
                      {!single && (
                        <ul className="mt-2 space-y-1">
                          {group.keys.map((key) => {
                            const item = ACCESS_ITEMS.find((entry) => entry.key === key);
                            return (
                              <li key={key} className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                                <span className="text-sm text-gray-700">{item?.label}</span>
                                <Toggle
                                  label={item?.label || key}
                                  checked={!!visiblePermissions[key]}
                                  disabled={readOnly || form.fullAccess}
                                  onChange={(next) => setPermission(key, next)}
                                />
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-700"
              >
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {readOnly ? (
                <button
                  type="button"
                  onClick={() => setEditor({ mode: 'edit', userId: editor.userId })}
                  className="rounded-xl bg-[#556B2F] px-4 py-2 text-sm font-medium text-white"
                >
                  Edit
                </button>
              ) : (
                <button
                  type="button"
                  onClick={saveUser}
                  disabled={saving}
                  className="rounded-xl bg-[#556B2F] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editor.mode === 'create' ? 'Create user' : 'Save changes'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">Delete this user?</h2>
            <p className="mt-2 text-sm text-gray-600">
              {deleteTarget.fullName} ({deleteTarget.email}) will be removed and will no longer be able to sign in.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-xl border border-gray-200 px-4 py-2 text-sm">
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={pendingId === deleteTarget.id}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {pendingId === deleteTarget.id ? 'Deleting…' : 'Delete user'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-500">{label}</span>
      {children}
    </label>
  );
}

function IconButton({
  title,
  onClick,
  disabled,
  danger,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 disabled:opacity-40 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-600 hover:bg-[#556B2F]/10 hover:text-[#556B2F]'
      }`}
    >
      {children}
    </button>
  );
}
