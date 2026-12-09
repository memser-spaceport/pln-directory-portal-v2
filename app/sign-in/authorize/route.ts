import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

import { SIGN_IN_PAGE_PATH, signInCallback } from '@/utils/sign-in-callback';

export const dynamic = 'force-dynamic';

const STATE = /^[A-Za-z0-9_-]{20,100}$/;

const noStore = (response: NextResponse) => {
  response.headers.set('cache-control', 'no-store');
  return response;
};

/**
 * Sign-in for apps on other hosts: first-party ones (the ATS), which no longer receive `authToken` (LAB-2695), and
 * partner apps on their own domain (LAB-3563). proxy.ts renews a stale token before this runs; a signed-out member
 * logs in (on the Members page for a first-party app, on the sign-in page for a partner) and lands back here. The member's token stays here: the app gets a one-time code that
 * only its server can redeem, with its integration key.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const allowed = signInCallback(params.get('redirect_uri'));
  const state = params.get('state') ?? '';
  if (!allowed || !STATE.test(state)) {
    return noStore(NextResponse.redirect(new URL('/', request.url)));
  }
  const callback = allowed.url;
  // A first-party app (the ATS) keeps signing in over the Members page, as before. Only a partner app gets the
  // sign-in page with none of the directory around it.
  const loginPath = allowed.partner ? SIGN_IN_PAGE_PATH : '/members';

  const backlink = encodeURIComponent(`${request.nextUrl.pathname}${request.nextUrl.search}`);
  const login = () => noStore(NextResponse.redirect(new URL(`${loginPath}?backlink=${backlink}#login`, request.url)));
  const token = (await cookies()).get('authToken')?.value?.replace(/"/g, '');
  if (!token) return login();

  callback.searchParams.set('state', state);
  try {
    const res = await fetch(`${process.env.DIRECTORY_API_URL}/v1/member-sign-in/codes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
      cache: 'no-store',
    });
    if (res.status === 401) return login();
    const { code } = res.ok ? ((await res.json()) as { code?: string }) : {};
    if (code) callback.searchParams.set('code', code);
    else callback.searchParams.set('error', 'sign_in_failed');
  } catch {
    callback.searchParams.set('error', 'sign_in_failed');
  }
  return noStore(NextResponse.redirect(callback));
}
