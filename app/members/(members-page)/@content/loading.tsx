import { MembersPageSkeleton } from '@/components/page/members/MembersSkeleton';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

// The page-shaped skeleton (LAB-3658): the same one the list shows on a slow filter change and below the cards on
// scroll. Signed in, the cards have a location row, so the tiles are taller.
const Loading = async () => {
  const { isLoggedIn } = await getCookiesFromHeaders();
  return <MembersPageSkeleton isUserLoggedIn={isLoggedIn} />;
};

export default Loading;
