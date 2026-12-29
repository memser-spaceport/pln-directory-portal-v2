import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import type { PillSwitch as PillSwitchComponent } from '@/components/ui/PillSwitch';

/* LAB-3648: the pill slides only when the selected option changes. Real framer-motion; jsdom has no layout, so the
   rects are made up: options are 100px wide, after a sibling whose width moves the whole switch.
   LAB-3676: the spring runs on a fake clock. framer-motion keeps the requestAnimationFrame it finds when it loads, so
   the fake timers go in first and the switch is imported after them; on jsdom's own frames the pill's place after
   "60ms" depended on how busy the machine was (a stalled worker saw the spring already over). queueMicrotask stays
   real: framer clears its frame time on a microtask. */

let PillSwitch: typeof PillSwitchComponent;
beforeAll(async () => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
  ({ PillSwitch } = await import('@/components/ui/PillSwitch'));
});
afterAll(() => jest.useRealTimers());

const rect = (x: number, width: number) =>
  ({ x, y: 0, left: x, top: 0, width, height: 30, right: x + width, bottom: 30, toJSON: () => ({}) }) as DOMRect;

beforeEach(() => {
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const button = this.closest('button');
    const sibling = document.querySelector<HTMLElement>('[data-sibling]');
    if (!button?.parentElement || !sibling) return rect(0, 0);
    const index = Array.from(button.parentElement!.children).indexOf(button);
    return rect(parseFloat(sibling.style.width) + index * 100, 100);
  });
});
afterEach(() => jest.restoreAllMocks());

function Page({ sibling, value }: { sibling: number; value: 'a' | 'b' }) {
  return (
    <>
      <div data-sibling style={{ width: sibling }} />
      <PillSwitch
        kind="toggle"
        label="View"
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        value={value}
        onChange={() => {}}
      />
    </>
  );
}

const pill = () => document.querySelector<HTMLElement>('button > span[aria-hidden]')!;
/** A few animation frames: well inside the pill's 200ms slide. */
const frames = () => act(() => jest.advanceTimersByTimeAsync(60));
/** How far left or right of its option the pill is drawn. */
const offset = () => Number(/translate(?:3d|X)?\((-?[\d.]+)px/.exec(pill().style.transform)?.[1] ?? 0);

it('stays on its option when the switch moves and the value does not', async () => {
  const { rerender } = render(<Page sibling={0} value="a" />);
  await frames();
  rerender(<Page sibling={24} value="a" />);
  await frames();
  expect(pill().style.transform).toMatch(/^(none)?$/);
});

it('slides from the old option to the new one, from where the switch is now', async () => {
  const { rerender } = render(<Page sibling={0} value="a" />);
  await frames();
  rerender(<Page sibling={24} value="a" />);
  await frames();
  rerender(<Page sibling={24} value="b" />);
  await frames();
  expect(offset()).toBeLessThan(0);
  expect(offset()).toBeGreaterThan(-100);
});

it('names the switch by a visible label and keeps a disabled option from being pressed', () => {
  const onChange = jest.fn();
  render(
    <>
      <span id="how-often">How often</span>
      <PillSwitch
        kind="toggle"
        labelledBy="how-often"
        options={[
          { value: 'daily', label: 'Daily', disabled: true },
          { value: 'weekly', label: 'Weekly', disabled: true },
        ]}
        value="daily"
        onChange={onChange}
      />
    </>,
  );
  const group = screen.getByRole('group', { name: 'How often' });
  expect(group).not.toHaveAttribute('aria-label');
  expect(screen.getByRole('button', { name: 'Daily' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Daily' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));
  expect(onChange).not.toHaveBeenCalled();
  expect(group.querySelectorAll('button > span[aria-hidden]')).toHaveLength(1);
});
