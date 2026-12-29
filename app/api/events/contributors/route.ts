import { NextResponse } from 'next/server';

import { toContributorsSummary } from '@/services/events/contributors';
import { getEventContributors } from '@/services/events/contributors.service';

export const dynamic = 'force-dynamic';

/**
 * The All Events page's "Event contributors" tiles (LAB-3646): counts and the mosaic pictures only, never the whole
 * list. `private`: the service already keeps the list on the server for everyone, as `/api/events/past` does.
 */
export async function GET() {
  try {
    return NextResponse.json(toContributorsSummary(await getEventContributors()), {
      headers: { 'Cache-Control': 'private, max-age=300' },
    });
  } catch (error) {
    console.error('[events] contributors failed to load', error);
    return NextResponse.json(
      { error: 'Contributors are unavailable' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
