import { fireEvent, render, screen } from '@testing-library/react';

import { LabosAgentMentionPicker } from '@/components/core/labos-agent/LabosAgentMentionPicker/LabosAgentMentionPicker';
import { pickerGroups } from '@/services/labos-agent/labos-agent.mentions';

/**
 * LAB-3500 AC4: a wheel scroll over the picker moves a new row under the cursor, and its hover moves the highlight. The
 * picker must not scroll that row into view: that pulled the list back, the next row came under the cursor, and the list
 * ran back to the top. Up and Down still scroll the active row into view, and a row that scrolls under a still cursor
 * does not take the highlight back (QA: only a pointer that moved does).
 */
describe('LAB-3500: the picker keeps its scroll position', () => {
  const groups = pickerGroups({ query: '', response: null, taken: new Set(), currentPageLabel: null });
  const keys = groups.flatMap((g) => g.items.map((i) => i.key));
  const scrollIntoView = jest.fn();

  beforeAll(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterAll(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });
  beforeEach(() => scrollIntoView.mockClear());

  function Picker({ activeKey, onHover = jest.fn() }: { activeKey: string; onHover?: (key: string) => void }) {
    return (
      <LabosAgentMentionPicker
        mode="plus"
        query=""
        groups={groups}
        activeKey={activeKey}
        listboxId="lb"
        optionIdPrefix="opt"
        status="ready"
        limitReached={false}
        onQuery={jest.fn()}
        onKeyDown={() => false}
        onHover={onHover}
        onPick={jest.fn()}
      />
    );
  }

  it('AC4: a hover moves the highlight and does not scroll the list', () => {
    const onHover = jest.fn();
    const { rerender } = render(<Picker activeKey={keys[0]} onHover={onHover} />);
    scrollIntoView.mockClear();

    fireEvent.mouseMove(screen.getByRole('option', { name: /Jobs/ }), { screenX: 10, screenY: 20 });
    expect(onHover).toHaveBeenCalledWith('page:job');
    rerender(<Picker activeKey="page:job" onHover={onHover} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('a key that moves the highlight after a hover still scrolls the active row into view', () => {
    const { rerender } = render(<Picker activeKey={keys[0]} />);
    fireEvent.mouseMove(screen.getByRole('option', { name: /Jobs/ }), { screenX: 10, screenY: 20 });
    rerender(<Picker activeKey="page:job" />);
    scrollIntoView.mockClear();

    rerender(<Picker activeKey="page:profile" />);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });

  it('LAB-3500 QA: a row that scrolls under a still cursor does not take the highlight from Up and Down', () => {
    const onHover = jest.fn();
    const { rerender } = render(<Picker activeKey={keys[0]} onHover={onHover} />);
    fireEvent.mouseMove(screen.getByRole('option', { name: /Home/ }), { screenX: 10, screenY: 20 });
    onHover.mockClear();

    // Down moved the highlight and scrolled; the browser now reports Jobs under the cursor, at the same place.
    rerender(<Picker activeKey="page:profile" onHover={onHover} />);
    fireEvent.mouseEnter(screen.getByRole('option', { name: /Jobs/ }));
    fireEvent.mouseMove(screen.getByRole('option', { name: /Jobs/ }), { screenX: 10, screenY: 20 });
    expect(onHover).not.toHaveBeenCalled();

    // The member moves the pointer: now the row under it takes the highlight.
    fireEvent.mouseMove(screen.getByRole('option', { name: /Jobs/ }), { screenX: 10, screenY: 24 });
    expect(onHover).toHaveBeenCalledWith('page:job');
  });

  it('a hover on the row that is already active changes nothing, so the next key still scrolls', () => {
    const onHover = jest.fn();
    const { rerender } = render(<Picker activeKey="page:job" onHover={onHover} />);
    scrollIntoView.mockClear();

    fireEvent.mouseMove(screen.getByRole('option', { name: /Jobs/ }), { screenX: 10, screenY: 20 });
    expect(onHover).not.toHaveBeenCalled();
    rerender(<Picker activeKey="page:profile" onHover={onHover} />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
