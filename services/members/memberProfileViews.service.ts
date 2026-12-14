import Cookies from 'js-cookie';
import { getUserCredentialsInfo } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';
import { VISITOR_ID_HEADER, getVisitorId } from '@/utils/visitor-id';

/** The signed-in member's uid from the `userInfo` cookie, or undefined when it is missing or unreadable. */
function ownMemberUid(): string | undefined {
  try {
    const raw = Cookies.get('userInfo');
    return raw ? (JSON.parse(raw) as { uid?: string }).uid : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Record that someone opened a member's profile (LAB-3546, LAB-3554): `POST /v1/members/:uid/views`, 204. A signed-in
 * member sends their token; a signed-out visitor sends the `plVisitorId` cookie as `X-Visitor-Id`.
 * Fire-and-forget: a member on their own profile sends nothing, and the call never throws,
 * retries or signs anyone out. A plain `fetch` rather than `customFetch(…, true)`, whose 401 path logs the member
 * out and reloads the page. An expired access token is renewed first (`getUserCredentialsInfo`), which only
 * refreshes and never logs out. The API also drops a view of the own profile.
 */
export async function recordMemberProfileView(profileUid: string): Promise<void> {
  if (!profileUid) return;
  try {
    const url = `${process.env.DIRECTORY_API_URL}/v1/members/${encodeURIComponent(profileUid)}/views`;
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
    if (ownMemberUid() === profileUid) return;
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
