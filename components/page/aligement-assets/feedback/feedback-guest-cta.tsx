'use client';

import { useRouter } from 'next/navigation';
import FeedbackStyles from './feedback-styles';

export default function FeedbackGuestCta() {
  const router = useRouter();

  return (
    <div className="fb-page">
      <div className="fb-empty">
        <h1 className="fb-page__title">Sign in to see the Feedback board</h1>
        <p className="fb-empty__text">
          Sign in with your LabOS account to suggest features, upvote ideas, and follow what the PLAA team is building.
        </p>
        <button
          type="button"
          className="fb-btn fb-btn--primary"
          onClick={() => router.push(`${window.location.pathname}${window.location.search}#login`, { scroll: false })}
        >
          Sign in
        </button>
      </div>
      <FeedbackStyles />
    </div>
  );
}
