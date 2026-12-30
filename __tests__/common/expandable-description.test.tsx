import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server.node';

import { ExpandableDescription } from '@/components/common/ExpandableDescription';

let measure: () => void = () => {};
const realResizeObserver = global.ResizeObserver;

const description = <ExpandableDescription>A bio</ExpandableDescription>;
const box = () => document.querySelector('.root');

/** The browser's first measure, with the text this tall. */
const measureAt = (height: number) => {
  jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(height);
  act(() => measure());
};

describe('ExpandableDescription', () => {
  beforeEach(() => {
    global.ResizeObserver = class {
      constructor(callback: () => void) {
        measure = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    jest.restoreAllMocks();
    global.ResizeObserver = realResizeObserver;
  });

  it('LAB-3835: is folded in the server HTML, with the whole text and no button yet', () => {
    document.body.innerHTML = renderToString(description);

    expect(box()).toHaveClass('collapsed');
    expect(box()).toHaveTextContent('A bio');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    document.body.innerHTML = '';
  });

  it('keeps a long text folded and opens it on Show more', () => {
    render(description);
    measureAt(121);
    expect(box()).toHaveClass('collapsed');

    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(box()).not.toHaveClass('collapsed');
    expect(screen.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
  });

  it('unfolds a short text once it is measured, with no button', () => {
    render(description);
    measureAt(120);

    expect(box()).not.toHaveClass('collapsed');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
