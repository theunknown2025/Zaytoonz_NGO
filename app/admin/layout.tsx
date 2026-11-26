'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './components/Sidebar';
import { useAuth } from '@/app/lib/auth';
import { Toaster } from 'react-hot-toast';
import {
  canAccessPath,
  emptyPermissions,
  normalizePermissions,
  SidebarPermissions,
} from '@/app/lib/adminAccess';

type SidebarAccessState = {
  ready: boolean;
  enforce: boolean;
  suspended: boolean;
  fullAccess: boolean;
  permissions: SidebarPermissions;
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user: authUser } = useAuth();
  const [access, setAccess] = useState<SidebarAccessState>({
    ready: false,
    enforce: false,
    suspended: false,
    fullAccess: true,
    permissions: emptyPermissions(true),
  });

  useEffect(() => {
    if (!authUser || authUser.userType !== 'Admin') {
      setAccess({
        ready: true,
        enforce: false,
        suspended: false,
        fullAccess: true,
        permissions: emptyPermissions(true),
      });
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/admin/users/access/', {
          headers: { 'x-user-id': authUser.id },
          cache: 'no-store',
        });
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setAccess({
            ready: true,
            enforce: true,
            suspended: false,
            fullAccess: true,
            permissions: emptyPermissions(true),
          });
          return;
        }
        setAccess({
          ready: true,
          enforce: true,
          suspended: data.status === 'suspended',
          fullAccess: !!data.fullAccess,
          permissions: normalizePermissions(data.permissions),
        });
      } catch {
        if (!cancelled) {
          setAccess({
            ready: true,
            enforce: true,
            suspended: false,
            fullAccess: true,
            permissions: emptyPermissions(true),
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser?.id, authUser?.userType, pathname]);

  const waiting = authUser?.userType === 'Admin' && !access.ready;
  const blocked = access.enforce && access.ready && !canAccessPath(pathname, access);

  // Map auth user to the shape expected by Sidebar
  const user = authUser ? {
    id: authUser.id,
    name: authUser.fullName,
    email: authUser.email,
    role: 'Admin',
    createdAt: new Date(),
    updatedAt: new Date()
  } : {
    id: '',
    name: '',
    email: '',
    role: '',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Toast notifications */}
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#fff',
            color: '#333',
          },
          success: {
            style: {
              background: '#ECFDF5',
              border: '1px solid #D1FAE5',
              color: '#065F46',
            },
          },
          error: {
            style: {
              background: '#FEF2F2',
              border: '1px solid #FEE2E2',
              color: '#B91C1C',
            },
          },
        }}
      />
      {/* Sidebar */}
      {authUser && <Sidebar user={user} access={access} />}
      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {waiting ? (
          <div className="p-8 text-sm text-gray-500">Loading your access…</div>
        ) : blocked ? (
          <div className="mx-auto mt-16 max-w-lg p-8 text-center">
            <h1 className="text-xl font-semibold text-gray-900">
              {access.suspended ? 'Role suspended' : 'Section unavailable'}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              {access.suspended
                ? 'Your admin role is suspended. Another administrator can restore it from Users Management.'
                : 'Your account does not include this sidebar section.'}
            </p>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
} 