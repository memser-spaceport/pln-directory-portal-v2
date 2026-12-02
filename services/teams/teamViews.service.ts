import { getUserCredentialsInfo } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';

/**
 * Record that the signed-in member opened a team's profile (LAB-3507): `POST /v1/teams/:uid/views`, 204.
 * Fire-and-forget: a signed-out visitor sends nothing, and the call never throws, retries or signs anyone out.
 * A plain `fetch` rather than `customFetch(…, true)`, whose 401 path logs the member out and reloads the page.
 * An expired access token is renewed first (`getUserCredentialsInfo`), which only refreshes and never logs out.
 */
export async function recordTeamView(teamUid: string): Promise<void> {
  if (!teamUid || !hasSession()) return;
  try {
    const { newAuthToken } = await getUserCredentialsInfo();
    if (!newAuthToken) return;
    await fetch(`${process.env.DIRECTORY_API_URL}/v1/teams/${encodeURIComponent(teamUid)}/views`, {
      method: 'POST',
      // The API answers any POST without a Content-Type with 415 before routing, even with no body.
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${newAuthToken}` },
      keepalive: true,
    });
  } catch {
    // View counts are best-effort; never surface this to the member.
  }
}
