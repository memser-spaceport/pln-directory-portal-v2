import { notFound } from 'next/navigation';
import FeedbackGuestCta from '@/components/page/aligement-assets/feedback/feedback-guest-cta';
import { isFeedbackBoardEnabled } from '@/components/page/aligement-assets/feedback/feedback.utils';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import './feedback.css';

export default async function FeedbackLayout({ children }: { children: React.ReactNode }) {
  if (!isFeedbackBoardEnabled()) {
    notFound();
  }
  const { isLoggedIn } = await getCookiesFromHeaders();
  if (!isLoggedIn) {
    return <FeedbackGuestCta />;
  }
  return <>{children}</>;
}
