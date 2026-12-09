'use client';

import { usePathname } from 'next/navigation';

import { SIGN_IN_PAGE_PATH } from '@/utils/sign-in-callback';

/**
 * Leaves the site's navigation out of the sign-in page for other apps (LAB-3563). A reader who came from a partner
 * app to sign in sees the sign-in and nothing of the directory: no header, no mobile bar, no feedback button. A
 * client component because the root layout is a server component and cannot read the pathname; every other route
 * renders its children unchanged.
 */
export function SignInPageGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === SIGN_IN_PAGE_PATH) return null;
  return <>{children}</>;
}
