import { TeamViewersSkeleton } from '@/components/page/team-details/TeamViewers';

/** Its own skeleton: without one this route inherits the team profile's, which promises a different page. */
export default function Loading() {
  return <TeamViewersSkeleton />;
}
