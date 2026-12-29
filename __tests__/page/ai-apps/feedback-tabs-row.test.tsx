import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'fs';
import path from 'path';

import { FeedbackTabs } from '@/components/page/ai-apps/AiAppFeedbackPage/components/FeedbackTabs';

/* LAB-3481: Received | Given is the shared Tabs row, so its indicator slides and the keyboard path is the same. */
describe('AI Apps feedback Received | Given', () => {
  const tabs = [
    { name: 'Received', count: 3 },
    { name: 'Given', count: 1 },
  ];

  it('is a tab list with one indicator, built on common/Tabs', () => {
    const { container } = render(<FeedbackTabs tabs={tabs} activeTab="Received" onTabClick={jest.fn()} />);
    expect(screen.getByRole('tablist', { name: 'Feedback' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Received 3' })).toHaveAttribute('aria-selected', 'true');
    expect(container.querySelectorAll('[class*="activeIndicator"]')).toHaveLength(1);
  });

  it('keeps only the selected tab in the Tab order, and focus alone does not select', () => {
    const onTabClick = jest.fn();
    render(<FeedbackTabs tabs={tabs} activeTab="Received" onTabClick={onTabClick} />);
    const received = screen.getByRole('tab', { name: 'Received 3' });
    const given = screen.getByRole('tab', { name: 'Given 1' });
    expect([received.tabIndex, given.tabIndex]).toEqual([0, -1]);
    given.focus();
    expect(given).toHaveFocus();
    expect(onTabClick).not.toHaveBeenCalled();
    fireEvent.click(given);
    expect(onTabClick).toHaveBeenCalledWith('Given');
  });

  it('has no hand-made framer indicator left', () => {
    const src = readFileSync(
      path.join(process.cwd(), 'components/page/ai-apps/AiAppFeedbackPage/components/FeedbackTabs/FeedbackTabs.tsx'),
      'utf8',
    );
    expect(src).toContain("from '@/components/common/Tabs'");
    expect(src).not.toContain('framer-motion');
  });
});
