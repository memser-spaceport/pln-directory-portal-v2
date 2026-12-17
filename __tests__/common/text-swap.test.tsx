import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useState } from 'react';

import { TextSwap } from '@/components/common/TextSwap';
import { FollowButton } from '@/components/ui/FollowButton';

/* LAB-3481: label swaps keep the control's width. The styles are read in text-swap-styles.test.ts. */
describe('TextSwap', () => {
  it('keeps every label in one cell, with only the active one as text', () => {
    const { container } = render(<TextSwap labels={['Follow', 'Following', 'Unfollow']} active={1} />);
    const labels = Array.from(container.querySelectorAll('[data-pos]'));
    expect(labels.map((l) => l.getAttribute('data-pos'))).toEqual(['before', 'active', 'after']);
    expect(container.textContent).toBe('Following');
    expect(labels[0]).toHaveAttribute('data-text', 'Follow');
    expect(labels[0]).toHaveAttribute('aria-hidden', 'true');
    expect(labels[1]).not.toHaveAttribute('aria-hidden');
  });
});

function Harness({ size }: { size?: 'default' | 'compact' }) {
  const [following, setFollowing] = useState(false);
  return <FollowButton name="Mock Team" following={following} size={size} onClick={() => setFollowing((f) => !f)} />;
}

describe.each([undefined, 'compact' as const])('FollowButton (%s)', (size) => {
  it('shows Unfollow on hover only after the pointer left once since the press', () => {
    render(<Harness size={size} />);
    const button = screen.getByRole('button', { name: 'Follow Mock Team' });
    expect(button).toHaveTextContent(/^Follow$/);

    fireEvent.pointerEnter(button);
    fireEvent.click(button);
    expect(button).toHaveTextContent(/^Following$/);
    // Still over the button that was just pressed: no offer to undo it.
    fireEvent.pointerMove(button);
    expect(button).toHaveTextContent(/^Following$/);

    fireEvent.pointerLeave(button);
    fireEvent.pointerEnter(button);
    expect(button).toHaveTextContent(/^Unfollow$/);
    expect(button).toHaveAccessibleName('Following Mock Team');

    fireEvent.click(button);
    expect(button).toHaveTextContent(/^Follow$/);
  });

  it('offers Unfollow on the first hover of a team already followed', () => {
    render(<FollowButton name="Mock Team" following size={size} onClick={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Following Mock Team' });
    fireEvent.pointerEnter(button);
    expect(button).toHaveTextContent(/^Unfollow$/);
    fireEvent.pointerLeave(button);
    expect(button).toHaveTextContent(/^Following$/);
  });
});

describe('TextSwap with icons', () => {
  it('keeps the icon of each label in the same cell, hidden from assistive technology', () => {
    const { container } = render(
      <TextSwap labels={["I'm interested", 'Interested']} icons={[undefined, <svg key="i" />]} active={0} />,
    );
    const labels = Array.from(container.querySelectorAll('[data-pos]'));
    expect(labels.map((l) => l.getAttribute('data-pos'))).toEqual(['active', 'after']);
    expect(container.textContent).toBe("I'm interested");
    expect(labels[1]).toHaveAttribute('aria-hidden', 'true');
    expect(labels[1].querySelector('svg')).toBeInTheDocument();
    expect(labels[1].querySelector('[data-text="Interested"]')).toBeInTheDocument();
  });
});
