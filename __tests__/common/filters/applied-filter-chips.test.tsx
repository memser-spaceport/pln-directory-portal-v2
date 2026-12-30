import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { AppliedFilterChips } from '@/components/common/filters/AppliedFilterChips';

function Harness({
  labels,
  ...rest
}: {
  labels: string[];
  clearAllFrom?: number;
  isFolding?: boolean;
  isTight?: boolean;
  isScrolling?: boolean;
  extra?: React.ReactNode;
}) {
  const [shown, setShown] = useState(labels);
  const [isExpanded, setIsExpanded] = useState(false);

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
        isExpanded={isExpanded}
        onExpandedChange={setIsExpanded}
        {...rest}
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
  it("scrolling, shows every chip and ends with the page's own control", () => {
    const labels = Array.from({ length: 12 }, (_, i) => `Filter ${i}`);
    render(<Harness labels={labels} isScrolling extra={<button type="button">Save</button>} />);
    const row = screen.getByRole('group', { name: 'Applied filters' });
    expect(row).toHaveClass('scrolling');
    expect(Array.from(row.children, (el) => el.textContent)).toEqual([...labels, 'Clear all', 'Save']);
  });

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

  it('moves the focus to the next chip still there when two go in one render', () => {
    const chips = ['AI', 'DeFi', 'Web3', 'IPFS'].map((label) => ({ id: label, label, onRemove: jest.fn() }));
    const { rerender } = render(row(chips));
    press('AI');
    press('DeFi');
    rerender(row(chips.slice(2)));
    expect(chip('Web3')).toHaveFocus();
  });

  it('shows "Clear all" from two chips, or from the number the page asks for', () => {
    const { unmount } = render(<Harness labels={['AI', 'DeFi']} />);
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    press('AI');
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    unmount();

    render(<Harness labels={['AI']} clearAllFrom={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByRole('group', { name: 'Applied filters' })).not.toBeInTheDocument();
  });

  describe('on one line', () => {
    // jsdom has no layout: 80px for a chip, 60 for "+N" and "Clear all", in a 310px row unless a test says otherwise.
    const setRoom = (width: number) => jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    beforeEach(() => {
      setRoom(310);
      jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.querySelector('svg') ? 80 : 60;
      });
    });
    afterEach(() => jest.restoreAllMocks());

    const names = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));

    it('folds the chips that do not fit into "+N", which unfolds them in place', () => {
      render(<Harness labels={['AI', 'DeFi', 'Web3', 'IPFS']} isFolding />);
      expect(names()).toEqual([null, 'Remove filter AI', 'Remove filter DeFi', 'Show 2 more filters', null]);
      // Clipping the row is for the server's HTML only: it would cut the focus ring.
      expect(screen.getByRole('group', { name: 'Applied filters' })).not.toHaveClass('unmeasured');

      fireEvent.click(screen.getByRole('button', { name: 'Show 2 more filters' }));
      expect(chip('IPFS')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Show fewer filters' }));
      expect(screen.queryByRole('button', { name: 'Remove filter IPFS' })).not.toBeInTheDocument();
    });

    it('uses the room of "+N" when the last chip fits in it', () => {
      render(<Harness labels={['AI', 'DeFi', 'Web3']} clearAllFrom={9} isFolding />);
      expect(names()).toEqual([null, 'Remove filter AI', 'Remove filter DeFi', 'Remove filter Web3']);
    });

    it('keeps room for "Clear all" before it takes another chip', () => {
      setRoom(260);
      render(<Harness labels={['AI', 'DeFi', 'Web3']} isFolding />);
      expect(names()).toEqual([null, 'Remove filter AI', 'Show 2 more filters', null]);
    });

    it.each<[string, number, string[], (string | null)[]]>([
      ['gives the room of "Clear all" to a chip', 260, ['AI', 'DeFi', 'Web3'], ['AI', 'DeFi', 'Web3']],
      ['shows "Clear all" where it fits', 330, ['AI', 'DeFi', 'Web3'], ['AI', 'DeFi', 'Web3', null]],
      ['shows only the number where no chip fits', 100, ['AI', 'DeFi', 'Web3'], ['Show 3 filters']],
      ['does so for one filter', 60, ['AI'], ['Show 1 filter']],
    ])('beside the count, %s', (_name, room, labels, expected) => {
      setRoom(room);
      render(<Harness labels={labels} isFolding isTight />);
      const [, ...row] = names();
      expect(row).toEqual(expected.map((name) => (name && !name.startsWith('Show') ? `Remove filter ${name}` : name)));
    });

    it('unfolds every chip and "Clear all" from the number alone', () => {
      setRoom(100);
      render(<Harness labels={['AI', 'DeFi', 'Web3']} isFolding isTight />);
      // Unfolded, the chips leave the count's line and have the whole row, where all of them fit.
      setRoom(600);
      fireEvent.click(screen.getByRole('button', { name: 'Show 3 filters' }));
      expect(chip('Web3')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
      setRoom(100);
      fireEvent.click(screen.getByRole('button', { name: 'Show fewer filters' }));
      expect(screen.queryByRole('button', { name: 'Remove filter Web3' })).not.toBeInTheDocument();
    });

    it('fades in only the chips that "+N" brought, once', () => {
      render(<Harness labels={['AI', 'DeFi', 'Web3', 'IPFS']} isFolding />);
      const fading = () => ['AI', 'DeFi', 'Web3', 'IPFS'].filter((label) => chip(label).classList.contains('unfolded'));
      fireEvent.click(screen.getByRole('button', { name: 'Show 2 more filters' }));
      expect(fading()).toEqual(['Web3', 'IPFS']);
    });

    it('drops "Show less" once every chip fits on the line', () => {
      render(<Harness labels={['AI', 'DeFi', 'Web3', 'IPFS']} isFolding />);
      fireEvent.click(screen.getByRole('button', { name: 'Show 2 more filters' }));
      press('AI');
      press('DeFi');
      expect(screen.queryByRole('button', { name: 'Show fewer filters' })).not.toBeInTheDocument();
    });

    // From 1024px the styles hide it, in the row and in the copy the fit is measured on.
    it('gives the chips the room of a hidden "Clear all"', () => {
      setRoom(260);
      jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        if (this.textContent === 'Clear all') return 0;
        return this.querySelector('svg') ? 80 : 60;
      });
      render(<Harness labels={['AI', 'DeFi', 'Web3']} isFolding />);
      expect(chip('Web3')).toBeInTheDocument();
    });

    it('waits for the new fit before it moves the focus, so not to a chip that folds away', () => {
      jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        if (!this.querySelector('svg')) return 60;
        return this.textContent === 'A long one' ? 200 : 80;
      });
      render(<Harness labels={['AI', 'DeFi', 'A long one', 'IPFS']} isFolding />);
      press('DeFi');
      expect(screen.queryByRole('button', { name: 'Remove filter A long one' })).not.toBeInTheDocument();
      expect(chip('AI')).toHaveFocus();
    });

    it('moves the focus to a chip that was folded, once it is on the row', () => {
      render(<Harness labels={['AI', 'DeFi', 'Web3', 'IPFS']} isFolding />);
      press('DeFi');
      expect(chip('Web3')).toHaveFocus();
    });
  });
});
