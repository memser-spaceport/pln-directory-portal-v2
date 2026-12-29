import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';

import { FeedbackTabs, type FeedbackTab } from '@/components/page/ai-apps/components/FeedbackTabs/FeedbackTabs';

it('moves one pill to Comments and keeps its count and focus', () => {
  function Harness() {
    const [active, setActive] = useState<FeedbackTab>('feedback');
    return <FeedbackTabs active={active} commentCount={3} onSelect={setActive} />;
  }

  render(<Harness />);
  const tabs = screen.getByRole('tablist', { name: 'Feedback on this app' });
  const feedback = within(tabs).getByRole('tab', { name: 'Feedback', selected: true });
  const comments = within(tabs).getByRole('tab', { name: /Comments\s*3/, selected: false });
  expect(feedback.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();

  comments.focus();
  fireEvent.click(comments);
  expect(comments).toHaveFocus();
  expect(comments).toHaveAttribute('aria-selected', 'true');
  expect(comments.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();
  expect(feedback.querySelector('span[aria-hidden="true"]')).not.toBeInTheDocument();
});
