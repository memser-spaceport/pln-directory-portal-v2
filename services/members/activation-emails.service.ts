/**
 * "Stop these emails" in an activation email (LAB-3506). The token in the email
 * link is the credential, so these calls are PUBLIC: they run on a page a
 * signed-out member lands on, and must not go through `customFetch` — that path
 * reloads the page when there is no session.
 */
export type ActivationEmailsAction = 'stop' | 'resume';

export type ActivationEmailsResult =
  | { ok: true; email: string }
  /**
   * `invalid`: the backend refused the token (missing, bad, expired, wrong purpose)
   * or its member is gone (404). Trying again can't help either, so no "Try again".
   */
  | { ok: false; reason: 'invalid' | 'failed' };

const INVALID_STATUSES = [400, 401, 404];

export async function changeActivationEmails(
  action: ActivationEmailsAction,
  token: string,
): Promise<ActivationEmailsResult> {
  try {
    const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/activation-emails/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      return { ok: false, reason: INVALID_STATUSES.includes(response.status) ? 'invalid' : 'failed' };
    }

    const body = await response.json().catch(() => null);

    return { ok: true, email: typeof body?.email === 'string' ? body.email : '' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
