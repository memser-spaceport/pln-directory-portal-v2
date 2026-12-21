/*
 * "Profiles you might like" / "Teams you might like" on the profile pages (LAB-3731), against BE LAB-3730.
 *
 * Server-side read: plain `fetch`, no cookies and no token, so every visitor gets the same list.
 */

/** One suggested member or team, already ranked by the API. */
export interface SuggestedItem {
  uid: string;
  name: string;
  image: string | null;
  subtitle: string;
}

const MAX_ITEMS = 3;

/** The page waits for this read, so a slow answer costs the card, not the profile. */
export const SUGGESTIONS_TIMEOUT_MS = 1500;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function toItem(value: unknown): SuggestedItem | null {
  if (!isRecord(value)) return null;
  const uid = text(value.uid);
  const name = text(value.name);
  if (!uid || !name) return null;
  return { uid, name, image: text(value.image) || null, subtitle: text(value.subtitle) };
}

/**
 * Never throws: an error status, a timeout or a body of another shape is an empty list, and the page renders without
 * the card. On the team page a throw would turn the whole profile into the error page. Never cached either, so one
 * failure can't hide the card from later visitors.
 */
async function getSuggestions(path: 'members' | 'teams', uid: string): Promise<SuggestedItem[]> {
  try {
    const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/${path}/${encodeURIComponent(uid)}/suggestions`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(SUGGESTIONS_TIMEOUT_MS),
    });
    if (!response.ok) return [];
    const json: unknown = await response.json();
    if (!isRecord(json) || !Array.isArray(json.items)) return [];
    return json.items
      .map(toItem)
      .filter((item): item is SuggestedItem => !!item)
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export const getMemberSuggestions = (memberUid: string) => getSuggestions('members', memberUid);

export const getTeamSuggestions = (teamUid: string) => getSuggestions('teams', teamUid);
