import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ItemDetailContainer from '@/components/page/aligement-assets/feedback/item-detail-container';
import FeedbackGuestCta from '@/components/page/aligement-assets/feedback/feedback-guest-cta';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import { isFeedbackBoardEnabled } from '@/components/page/aligement-assets/feedback/feedback.utils';

export const metadata: Metadata = {
  title: 'Feedback | PL Alignment Asset',
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!isFeedbackBoardEnabled()) {
    notFound();
  }
  const { isLoggedIn } = await getCookiesFromHeaders();
  if (!isLoggedIn) {
    return <FeedbackGuestCta />;
  }
  const { id } = await params;
  return <ItemDetailContainer id={id} />;
}
