import { unstable_cache } from 'next/cache';

import { ALL_EVENTS_CACHE_TAG } from './all-events.service';
import { parseContributorsResponse } from './contributors';
import type { ContributorsResponse } from './contributors.types';

/*
 * Event contributors (LAB-3646) from `GET /v1/irl/contributors` (LAB-3645). Public and the same for everyone, so it is
 * read signed out and kept for five minutes, as the All Events list is: the page and the All Events tiles share one
 * cached copy. Fetched with `no-store` inside the cache, as All Events does, so only `unstable_cache` keeps it.
 */

async function loadEventContributors(): Promise<ContributorsResponse> {
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/irl/contributors`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Contributors responded with ${response.status}`);
  return parseContributorsResponse(await response.json());
}

/** Throws when the API fails or answers with an unexpected body; a failure is never cached. */
export const getEventContributors = unstable_cache(loadEventContributors, ['event-contributors'], {
  revalidate: 300,
  tags: [ALL_EVENTS_CACHE_TAG],
});
