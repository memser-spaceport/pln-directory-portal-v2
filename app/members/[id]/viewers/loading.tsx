import { MemberViewersSkeleton } from '@/components/page/member-details/MemberViewers';

/** Its own skeleton: without one this route inherits the member profile's, which promises a different page. */
export default function Loading() {
  return <MemberViewersSkeleton />;
}
