import { ProjectsPageSkeleton } from '@/components/page/projects/ProjectsSkeleton';

// The page-shaped skeleton (LAB-3658): the same one the list shows on a slow filter change and below the cards on
// scroll.
const Loading = () => {
  return <ProjectsPageSkeleton />;
};

export default Loading;
