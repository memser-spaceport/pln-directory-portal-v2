import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { SubmissionsMenu } from '@/components/page/events/all-events/SubmissionsMenu';

/* LAB-3823: the Submissions menu by itself. Where it shows, and its items, are in all-events-page.test.tsx. */

// The real Link prefetches in the browser unless told not to; here `prefetch` is readable on the anchor.
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ prefetch, ...rest }: { prefetch?: boolean }) => <a data-prefetch={String(prefetch)} {...rest} />,
}));
const analytics = {
  onEventsSubmissionsMenuOpened: jest.fn(),
  onEventsMySubmissionsClicked: jest.fn(),
  onSubmitEventButtonClicked: jest.fn(),
};
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => analytics }));

beforeEach(() => jest.clearAllMocks());

function openMenu() {
  render(<SubmissionsMenu submitHref="/events/submit" />);
  fireEvent.click(screen.getByRole('button', { name: 'Submissions' }));
}

it.each([
  ['Submit an event', 'onSubmitEventButtonClicked'],
  ['My submissions', 'onEventsMySubmissionsClicked'],
] as const)('Space on "%s" follows the link, records one press and closes the menu', (name, event) => {
  openMenu();
  const item = screen.getByRole('menuitem', { name });
  // A real click is what opens the page. jsdom does not navigate.
  const followed = jest.fn((e: Event) => e.preventDefault());
  item.addEventListener('click', followed);
  fireEvent.keyDown(item, { key: ' ' });
  fireEvent.keyUp(item, { key: ' ' });
  expect(followed).toHaveBeenCalledTimes(1);
  expect(analytics[event]).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('menu')).toBeNull();
});

it('keeps its name below 430px, where the word is hidden', () => {
  render(<SubmissionsMenu submitHref="/events/submit" />);
  // CSS hides the word, which jsdom does not see: the name has to be the button's own.
  expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Submissions');
});

it('records an opening, not a closing', () => {
  openMenu();
  fireEvent.click(screen.getByRole('button', { name: 'Submissions' }));
  expect(screen.queryByRole('menu')).toBeNull();
  expect(analytics.onEventsSubmissionsMenuOpened).toHaveBeenCalledTimes(1);
});

it('asks for My submissions only on a press', () => {
  openMenu();
  expect(screen.getByRole('menuitem', { name: 'My submissions' })).toHaveAttribute('data-prefetch', 'false');
});
