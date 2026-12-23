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

/** How long a page may wait for suggestions once everything else it reads is there. */
export const SUGGESTIONS_EXTRA_WAIT_MS = 1500;

/** The longest the request may run, however slow the page's other reads are. */
export const SUGGESTIONS_MAX_WAIT_MS = 8000;

/** A suggestions request that runs beside the page's other reads. */
export interface SuggestionsRead {
  /**
   * Call when the other reads are done: the list, or an empty one after the extra wait. Never rejects.
   * `take(0)` gives the list only if it is already there.
   */
  take: (extraWaitMs?: number) => Promise<SuggestedItem[]>;
  /** Ends the request when nobody will read it. No effect once the list is taken. */
  drop: () => void;
}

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
async function fetchSuggestions(path: 'members' | 'teams', uid: string, signal: AbortSignal): Promise<SuggestedItem[]> {
  try {
    const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/${path}/${encodeURIComponent(uid)}/suggestions`, {
      method: 'GET',
      cache: 'no-store',
      signal,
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

/**
 * Starts the read without waiting for it. When the servers are busy the page's other reads are slow too, so the
 * suggestions may use that time; a limit from the start of the page cost half the profiles their card in a crawl.
 */
function startSuggestions(path: 'members' | 'teams', uid: string): SuggestionsRead {
  const controller = new AbortController();
  /* `setImmediate` lets the server read its sockets once more before it gives up. After a long render of other pages
     the timer is the first thing to run, ahead of an answer that arrived in the meantime.
     It does not help a compressed answer, which is unpacked on another thread; the API sends none today. */
  const stopAfter = (ms: number) => setTimeout(() => setImmediate(() => controller.abort()), ms);

  const maxWait = stopAfter(SUGGESTIONS_MAX_WAIT_MS);
  const list = fetchSuggestions(path, uid, controller.signal).finally(() => clearTimeout(maxWait));

  return {
    take: async (extraWaitMs = SUGGESTIONS_EXTRA_WAIT_MS) => {
      const extraWait = stopAfter(extraWaitMs);
      try {
        return await list;
      } finally {
        clearTimeout(extraWait);
      }
    },
    drop: () => controller.abort(),
  };
}

export const startMemberSuggestions = (memberUid: string) => startSuggestions('members', memberUid);

export const startTeamSuggestions = (teamUid: string) => startSuggestions('teams', teamUid);
