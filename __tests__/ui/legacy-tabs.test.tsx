import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { Tabs } from '@/components/ui/tabs/Tabs';

/* LAB-3481: the legacy view tabs are a PillSwitch. One 2px underline sits under the active tab and slides. */

const TABS = [{ name: 'Open' }, { name: 'Archived', count: 4, endAdornment: <span data-testid="adornment">!</span> }];
const underlines = () => document.querySelectorAll('button > span[aria-hidden]');

function renderTabs(props: Partial<React.ComponentProps<typeof Tabs>> = {}) {
  const onTabClick = jest.fn();
  const view = render(
    <Tabs variant="secondary" label="Asks to show" tabs={TABS} activeTab="Open" onTabClick={onTabClick} {...props}>
      <button type="button">Submit an ask</button>
    </Tabs>,
  );
  return { onTabClick, ...view };
}

it('is a named group of toggle buttons with the count, the adornment and the children', () => {
  renderTabs();
  const group = screen.getByRole('group', { name: 'Asks to show' });
  expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: /Archived \(4\)/ })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByTestId('adornment').closest('button')).toBe(screen.getByRole('button', { name: /Archived/ }));
  expect(group).not.toContainElement(screen.getByRole('button', { name: 'Submit an ask' }));
});

it('draws one underline, under the active tab, and moves it with the tab', () => {
  const { rerender, onTabClick } = renderTabs();
  expect(underlines()).toHaveLength(1);
  expect(underlines()[0].parentElement).toBe(screen.getByRole('button', { name: 'Open' }));
  rerender(<Tabs variant="secondary" label="Asks to show" tabs={TABS} activeTab="Archived" onTabClick={onTabClick} />);
  expect(underlines()).toHaveLength(1);
  expect(underlines()[0].parentElement).toBe(screen.getByRole('button', { name: /Archived/ }));
});

it('calls onTabClick on every press, the active tab too', () => {
  const { onTabClick } = renderTabs();
  fireEvent.click(screen.getByRole('button', { name: /Archived/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(onTabClick.mock.calls).toEqual([['Archived'], ['Open']]);
});

it('marks the active tab with an error, and only the active one', () => {
  renderTabs({ errorInfo: { Open: true, Archived: true } });
  expect(screen.getByRole('button', { name: 'Open' })).toHaveClass('error');
  expect(screen.getByRole('button', { name: /Archived/ })).not.toHaveClass('error');
});

it('writes "(count)" after the name only in the secondary variant; the badge is CSS-hidden there', () => {
  const { rerender, onTabClick } = renderTabs();
  const archived = () => screen.getByRole('button', { name: /Archived/ });
  expect(archived().querySelector('.text')).toHaveTextContent(/^Archived \(4\)$/);
  expect(archived().querySelector('.count')).toHaveTextContent('4');
  rerender(<Tabs variant="primary" label="Asks to show" tabs={TABS} activeTab="Open" onTabClick={onTabClick} />);
  expect(archived().querySelector('.text')).toHaveTextContent(/^Archived$/);
  expect(archived().querySelector('.count')).toHaveTextContent('4');
});
