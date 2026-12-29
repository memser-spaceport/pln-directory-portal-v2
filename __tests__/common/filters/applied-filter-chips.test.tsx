import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { AppliedFilterChips } from '@/components/common/filters/AppliedFilterChips';

function Harness({ labels, clearAllFrom }: { labels: string[]; clearAllFrom?: number }) {
  const [shown, setShown] = useState(labels);

  return (
    <>
      <input aria-label="Other field" />
      <button type="button" onClick={() => setShown((now) => now.slice(1))}>
        Drop first
      </button>
      <AppliedFilterChips
        chips={shown.map((label) => ({
          id: label,
          label,
          onRemove: () => setShown((now) => now.filter((item) => item !== label)),
        }))}
        onClearAll={() => setShown([])}
        clearAllFrom={clearAllFrom}
      />
    </>
  );
}

const chip = (label: string) => screen.getByRole('button', { name: `Remove filter ${label}` });
const press = (label: string) => {
  chip(label).focus();
  fireEvent.click(chip(label));
};

describe('AppliedFilterChips', () => {
  it('moves the focus to the next chip, and to the previous one after the last', () => {
    render(<Harness labels={['AI', 'DeFi', 'Web3']} />);
    press('DeFi');
    expect(chip('Web3')).toHaveFocus();
    press('Web3');
    expect(chip('AI')).toHaveFocus();
  });

  it('leaves the focus alone when a filter goes some other way', () => {
    render(<Harness labels={['AI', 'DeFi']} />);
    const field = screen.getByRole('textbox', { name: 'Other field' });
    field.focus();
    fireEvent.click(screen.getByRole('button', { name: 'Drop first' }));
    expect(field).toHaveFocus();
  });

  it('takes no focus on load, or when a viewer who pressed nothing sees a filter go', () => {
    render(<Harness labels={['AI', 'DeFi']} />);
    expect(document.body).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Drop first' }));
    expect(document.body).toHaveFocus();
  });

  // A page that removes the filter only when its new list lands.
  const slowChips = () => ['AI', 'DeFi'].map((label) => ({ id: label, label, onRemove: jest.fn() }));
  const row = (shown: ReturnType<typeof slowChips>) => (
    <>
      <input aria-label="Other field" />
      <AppliedFilterChips chips={shown} onClearAll={jest.fn()} />
    </>
  );

  it('moves the focus when the filter goes later, after a render that still has it', () => {
    const chips = slowChips();
    const { rerender } = render(row(chips));
    press('AI');
    rerender(row([...chips]));
    expect(chip('AI')).toHaveFocus();
    rerender(row(chips.slice(1)));
    expect(chip('DeFi')).toHaveFocus();
  });

  it('leaves the viewer where they went while the page was still removing the filter', () => {
    const chips = slowChips();
    const { rerender } = render(row(chips));
    press('AI');
    const field = screen.getByRole('textbox', { name: 'Other field' });
    field.focus();
    rerender(row(chips.slice(1)));
    expect(field).toHaveFocus();
  });

  it('shows "Clear all" from the number of chips the page asks for', () => {
    const { unmount } = render(<Harness labels={['AI']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByRole('group', { name: 'Applied filters' })).not.toBeInTheDocument();
    unmount();

    render(<Harness labels={['AI', 'DeFi']} clearAllFrom={2} />);
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    press('AI');
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
  });
});
