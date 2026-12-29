'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export const PostLoginRedirectHandler = ({ isLoggedIn }: { isLoggedIn: boolean }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo');

  useEffect(() => {
    if (!returnTo) {
      return;
    }

    if (!isLoggedIn) {
      return;
    }

    // Same-site paths only: reject values like "-evil.com" or "/evil.com" that become "//evil.com".
    if (!/^[A-Za-z0-9]/.test(returnTo)) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete('returnTo');

    const path = `/${returnTo.replace('-', '/')}`;

    setTimeout(() => {
      router.replace(`${path}?${params.toString()}`);
    }, 700);
  }, [isLoggedIn, returnTo, router, searchParams]);

  return null;
};

export default PostLoginRedirectHandler;
