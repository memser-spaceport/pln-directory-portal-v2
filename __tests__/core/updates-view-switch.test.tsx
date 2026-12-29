import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { ViewSwitch } from '@/components/core/UpdatesPanel/ViewSwitch/ViewSwitch';

/* LAB-3481: All / Unread / Read is a PillSwitch. One white pill sits in the selected tab and slides to the next. */

const pills = () => document.querySelectorAll('[role="tab"] > span[aria-hidden]');

it('keeps the tablist, the tabs and the unread count', () => {
  render(<ViewSwitch view="unread" unreadCount={3} onChange={() => {}} />);
  expect(screen.getByRole('tablist', { name: 'Filter updates' })).toBeInTheDocument();
  expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['All', 'Unread3', 'Read']);
  expect(screen.getByRole('tab', { name: /^Unread\s?3$/ })).toHaveAttribute('aria-selected', 'true');
});

it('shows no count when nothing is unread', () => {
  render(<ViewSwitch view="all" unreadCount={0} onChange={() => {}} />);
  expect(screen.getByRole('tab', { name: 'Unread' })).toHaveTextContent(/^Unread$/);
});

it('draws one pill, in the selected tab, and moves it with the view', () => {
  const { rerender } = render(<ViewSwitch view="all" unreadCount={2} onChange={() => {}} />);
  expect(pills()).toHaveLength(1);
  expect(pills()[0].parentElement).toBe(screen.getByRole('tab', { name: 'All' }));
  rerender(<ViewSwitch view="read" unreadCount={2} onChange={() => {}} />);
  expect(pills()).toHaveLength(1);
  expect(pills()[0].parentElement).toBe(screen.getByRole('tab', { name: 'Read' }));
});

it('calls onChange on every press, the selected tab too', () => {
  const onChange = jest.fn();
  render(<ViewSwitch view="all" unreadCount={0} onChange={onChange} />);
  fireEvent.click(screen.getByRole('tab', { name: 'Read' }));
  fireEvent.click(screen.getByRole('tab', { name: 'All' }));
  expect(onChange.mock.calls).toEqual([['read'], ['all']]);
});
