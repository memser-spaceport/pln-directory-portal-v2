import Error from '@/components/core/error';
import { ContributorsPage } from '@/components/page/events/contributors/ContributorsPage';
import { readContributorsTab } from '@/services/events/contributors';
import { getEventContributors } from '@/services/events/contributors.service';
import type { ContributorsResponse } from '@/services/events/contributors.types';

/**
 * `/events/contributors` (LAB-3646): the Event contributors page, People by default and Teams on `?tab=teams`. Public,
 * as before. When the list can't load, the page shows the app's error state, as the old page did.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  let data: ContributorsResponse;
  try {
    data = await getEventContributors();
  } catch (error) {
    console.error('[events] contributors failed to load', error);
    return <Error />;
  }

  // The server's clock, as All Events reads it, so "Next" vs "Last" is the same in the HTML and after hydration.
  const now = new Date();
  return (
    <ContributorsPage
      people={data.people}
      teams={data.teams}
      initialTab={readContributorsTab(typeof query.tab === 'string' ? query.tab : null)}
      now={now.getTime()}
    />
  );
}
