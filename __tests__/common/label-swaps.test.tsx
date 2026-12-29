import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { DigestCopyLink } from '@/components/page/digest/DigestCopyLink';
import { OpenRoleRow } from '@/components/page/jobs/TeamGroupCard/component/OpenRoleRow/OpenRoleRow';
import { CopyButton } from '@/components/ui/CopyButton';

/* LAB-3481: every label of a control sits in one TextSwap cell, so the control keeps its width. */
const setClipboard = (writeText?: jest.Mock) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText && { writeText } });
const positions = (el: Element) => Array.from(el.querySelectorAll('[data-pos]')).map((l) => l.getAttribute('data-pos'));

afterEach(() => setClipboard(undefined));

it('CopyButton with a label keeps the label, Copied and Copy failed in one cell', async () => {
  setClipboard(jest.fn().mockResolvedValue(undefined));
  render(<CopyButton text="a@b.c" label="Copy email" copiedLabel="Email copied" />);
  const button = screen.getByRole('button', { name: 'Copy email' });
  expect(positions(button)).toEqual(['active', 'after', 'after']);
  await act(async () => fireEvent.click(button));
  expect(button).toHaveTextContent(/^Email copied$/);
  expect(positions(button)).toEqual(['before', 'active', 'after']);
  expect(document.querySelector('[data-copy-status]')).toHaveTextContent('Email copied');
});

it('the digest Copy link keeps both labels in one cell and announces "Link copied"', async () => {
  setClipboard(jest.fn().mockResolvedValue(undefined));
  render(<DigestCopyLink url="https://labos.example/digest?issue=1" />);
  const button = screen.getByRole('button');
  expect(button).toHaveTextContent(/^Copy link$/);
  expect(positions(button)).toEqual(['active', 'after']);
  await act(async () => fireEvent.click(button));
  expect(button).toHaveTextContent(/^Copied$/);
  expect(positions(button)).toEqual(['before', 'active']);
  expect(screen.getByRole('status')).toHaveTextContent('Link copied');
});

it("I'm interested and Interested are one button with one cell", () => {
  const props = { teamName: 'Mock Team', onExpressInterest: jest.fn() };
  const { rerender } = render(<OpenRoleRow {...props} isInterested={false} />);
  const button = screen.getByRole('button', { name: "Tell Mock Team you're interested" });
  expect(positions(button)).toEqual(['active', 'after']);
  rerender(<OpenRoleRow {...props} isInterested />);
  // The same element: the label slides in place, and nothing beside it moves.
  expect(screen.getByRole('button', { name: 'Interested' })).toBe(button);
  expect(button).toBeDisabled();
  expect(positions(button)).toEqual(['before', 'active']);
});
