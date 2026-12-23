'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AuthBuffer } from '@/components/AuthBuffer';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const next = encodeURIComponent(pathname || '/home');
      router.replace(`/login?next=${next}`);
    }
  }, [user, loading, router, pathname]);

  if (loading || !user) {
    return (
      <AuthBuffer
        variant="page"
        message={loading ? 'Checking your session...' : 'Redirecting to sign in...'}
        submessage={loading ? 'Just a moment' : 'Taking you to the login page'}
      />
    );
  }

  return <>{children}</>;
}
