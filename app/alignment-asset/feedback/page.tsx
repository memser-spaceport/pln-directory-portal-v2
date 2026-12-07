import { Metadata } from 'next';
import { Suspense } from 'react';
import FeedbackPage from '@/components/page/aligement-assets/feedback/feedback-page';

export const metadata: Metadata = {
  title: 'Feedback | PL Alignment Asset',
  description: 'Suggest features, report bugs, and follow what the PLAA team is building.',
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FeedbackPage />
    </Suspense>
  );
}
