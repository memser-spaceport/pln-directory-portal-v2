import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import FeedbackPage from '@/components/page/aligement-assets/feedback/feedback-page';
import FeedbackGuestCta from '@/components/page/aligement-assets/feedback/feedback-guest-cta';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import { isFeedbackBoardEnabled } from '@/components/page/aligement-assets/feedback/feedback.utils';

export const metadata: Metadata = {
  title: 'Feedback | PL Alignment Asset',
  description: 'Suggest features, report bugs, and follow what the PLAA team is building.',
};

export default async function Page() {
  if (!isFeedbackBoardEnabled()) {
    notFound();
  }
  const { isLoggedIn } = await getCookiesFromHeaders();
  if (!isLoggedIn) {
    return <FeedbackGuestCta />;
  }
  return (
    <Suspense fallback={null}>
      <FeedbackPage />
    </Suspense>
  );
}
