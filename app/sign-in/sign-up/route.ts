import { NextRequest, NextResponse } from 'next/server';

import { signInApp } from '@/utils/sign-in-callback';

export const dynamic = 'force-dynamic';

const json = (body: Record<string, unknown>, status: number) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } });

/**
 * Creates a LabOS account for a reader who came from a partner app and has none (LAB-3563). The partner is read
 * from the backlink the sign-in page already carries, never from the form, so an account gets a partner's policy
 * only on a sign-in that partner started. The reader proves the email afterwards, at sign-in.
 */
export async function POST(request: NextRequest) {
  let body: { name?: unknown; email?: unknown; agreed?: unknown; backlink?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_request' }, 400);
  }

  const partner = signInApp(typeof body.backlink === 'string' ? body.backlink : null)?.partner;
  if (!partner) return json({ error: 'not_a_partner_sign_in' }, 400);

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!name || !email || body.agreed !== true) return json({ error: 'invalid_request' }, 400);

  try {
    const res = await fetch(`${process.env.DIRECTORY_API_URL}/v1/partner-sign-up`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partner, name, email, agreed: true }),
      cache: 'no-store',
    });
    if (res.ok) return json({ ok: true }, 201);
    if (res.status === 409) return json({ error: 'email_taken' }, 409);
    if (res.status === 400 || res.status === 422) return json({ error: 'invalid_request' }, 400);
    return json({ error: 'sign_up_failed' }, 502);
  } catch {
    return json({ error: 'sign_up_failed' }, 502);
  }
}
