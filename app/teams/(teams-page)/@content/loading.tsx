import { TeamsPageSkeleton } from '@/components/page/teams/TeamsSkeleton';

// The page-shaped skeleton (LAB-3658): the same one the list shows on a slow filter change and below the cards on
// scroll.
const Loading = () => {
  return <TeamsPageSkeleton />;
};

export default Loading;
