import { getUserCredentialsInfo } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';
import { VISITOR_ID_HEADER, getVisitorId } from '@/utils/visitor-id';

/**
 * Record that someone opened a team's profile (LAB-3507, LAB-3554): `POST /v1/teams/:uid/views`, 204. A signed-in
 * member sends their token; a signed-out visitor sends the `plVisitorId` cookie as `X-Visitor-Id`.
 * Fire-and-forget: the call never throws, retries or signs anyone out.
 * A plain `fetch` rather than `customFetch(…, true)`, whose 401 path logs the member out and reloads the page.
 * An expired access token is renewed first (`getUserCredentialsInfo`), which only refreshes and never logs out.
 */
export async function recordTeamView(teamUid: string): Promise<void> {
  if (!teamUid) return;
  try {
    const url = `${process.env.DIRECTORY_API_URL}/v1/teams/${encodeURIComponent(teamUid)}/views`;
    if (!hasSession()) {
      const visitorId = getVisitorId();
      if (!visitorId) return;
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [VISITOR_ID_HEADER]: visitorId },
        keepalive: true,
      });
      return;
    }
    const { newAuthToken } = await getUserCredentialsInfo();
    if (!newAuthToken) return;
    await fetch(url, {
      method: 'POST',
      // The API answers any POST without a Content-Type with 415 before routing, even with no body.
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${newAuthToken}` },
      keepalive: true,
    });
  } catch {
    // View counts are best-effort; never surface this to the member.
  }
}
