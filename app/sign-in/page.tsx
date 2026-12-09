import type { Metadata } from 'next';

import { SignInPanel } from '@/components/page/sign-in/SignInPanel';
import { getSafeBacklinkTarget } from '@/components/core/login/utils/safeBacklink';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import { signInApp } from '@/utils/sign-in-callback';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in | LabOS',
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ backlink?: string | string[] }> };

/**
 * Sign-in for a visitor another app sent here (LAB-3563): `/sign-in/authorize` redirects a signed-out visitor to
 * `/sign-in?backlink=…#login`. The `#login` hash opens the sign-in dialog, as on any page, and a successful sign-in
 * follows the backlink. The page itself shows no directory content, and it fits a small pop-up window.
 */
export default async function Page({ searchParams }: PageProps) {
  const { backlink } = await searchParams;
  const raw = typeof backlink === 'string' ? backlink : '';
  const { isLoggedIn } = await getCookiesFromHeaders();

  const app = signInApp(raw);

  return (
    <SignInPanel
      isLoggedIn={!!isLoggedIn}
      continueTo={(raw && getSafeBacklinkTarget(raw)) || '/'}
      backlink={raw}
      appHost={app?.host ?? null}
      canSignUp={!!app?.partner}
    />
  );
}
