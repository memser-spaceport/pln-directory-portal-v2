import { ContributorsPageSkeleton } from '@/components/page/events/contributors/ContributorsSkeleton';

/**
 * The Event contributors page while the list loads (LAB-3646): the page's own frame, with the rail, the heading and the
 * cards where the page puts them (LAB-3668).
 */
export default function Loading() {
  return <ContributorsPageSkeleton />;
}
