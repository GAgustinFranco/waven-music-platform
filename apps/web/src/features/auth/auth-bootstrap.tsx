'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { refreshAccessToken } from '@/lib/api/client';
import { waitForApi } from '@/lib/api/wake';
import { useAuthStore } from '@/stores/auth.store';

// /verify-email works without a session, so it never sends anyone to /login.
const isPublicPage = (pathname: string) => pathname === '/login' || pathname === '/verify-email';

// Starts restoring the session as soon as this module runs, while React is still
// hydrating, so the first API calls do not wait for hydration plus a round trip.
// The effect below shares this request (refreshAccessToken dedupes) or sees it done.
if (typeof window !== 'undefined') {
  if (isPublicPage(window.location.pathname)) {
    // Wakes a sleeping API while the visitor reads the page, so signing in is quick.
    void waitForApi();
  } else {
    void refreshAccessToken();
  }
}

/**
 * Restores the session on load (the access token only lives in memory) and sends
 * the visitor to /login once the API says there is no session.
 */
export function AuthBootstrap() {
  const status = useAuthStore((state) => state.status);
  const pathname = usePathname();
  const router = useRouter();
  const onPublicPage = isPublicPage(pathname);

  useEffect(() => {
    if (status === 'unknown' && !onPublicPage) {
      void refreshAccessToken();
    }
  }, [status, onPublicPage]);

  useEffect(() => {
    if (status === 'anonymous' && !onPublicPage) {
      router.replace('/login');
    }
  }, [status, onPublicPage, router]);

  return null;
}
