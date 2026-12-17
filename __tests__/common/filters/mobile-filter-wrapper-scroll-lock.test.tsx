import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { Modal } from '@/components/common/Modal/Modal';

/**
 * body is the page's scroller, so Base UI's own modal scroll lock (on html) left
 * the page free to scroll behind the filter sheet (a wheel over body's
 * scrollbar). The sheet takes the shared counted body lock and leaves html
 * alone; Base UI still traps focus and closes on Escape and on a backdrop press.
 */

const html = document.documentElement;

const sortOptions = [
  { value: 'name,asc', label: 'A-Z' },
  { value: 'name,desc', label: 'Z-A' },
] as const;

function Sheet({ onFilterClose }: { onFilterClose?: () => void }) {
  return (
    <MobileFilterWrapper
      filterCount={0}
      currentSort="name,asc"
      sortOptions={sortOptions}
      onSortChange={() => {}}
      onFilterClose={onFilterClose}
      renderFilter={() => (
        <>
          <input aria-label="first filter" />
          <input aria-label="last filter" />
        </>
      )}
    />
  );
}

const openSheet = () => fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
const sheet = () => screen.queryByRole('dialog');

/** Base UI's html lock (modal={true}) writes these; the sheet must not. */
const expectHtmlUntouched = () => {
  expect(html.style.overflow).toBe('');
  expect(html.style.overflowY).toBe('');
  expect(html.style.scrollbarGutter).toBeFalsy();
  expect(html).not.toHaveAttribute('data-base-ui-scroll-locked');
};

/** Base UI takes and releases its own lock on a 0 ms timeout. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

const originalCSS = (window as unknown as { CSS?: unknown }).CSS;

beforeEach(() => {
  Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: { supports: () => true } });
  document.body.style.overflow = 'auto';
});

afterEach(async () => {
  await settle();
  Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: originalCSS });
  document.body.removeAttribute('style');
  html.removeAttribute('style');
  html.removeAttribute('data-base-ui-scroll-locked');
  // jsdom has no scrollbarGutter: a write is a plain property.
  delete (document.body.style as unknown as Record<string, unknown>).scrollbarGutter;
  delete (html.style as unknown as Record<string, unknown>).scrollbarGutter;
});

describe('MobileFilterWrapper scroll lock', () => {
  it('locks body through the counted lock while open and leaves html alone', async () => {
    render(<Sheet />);
    openSheet();
    await settle();

    expect(sheet()).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.scrollbarGutter).toBe('stable');
    expectHtmlUntouched();
  });

  it.each([
    ['the X button', () => fireEvent.click(within(sheet()!).getAllByRole('button')[0])],
    ['Apply filters', () => fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }))],
    ['Escape', () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })],
  ])('%s closes the sheet and the page scrolls again', async (_, close) => {
    render(<Sheet />);
    openSheet();
    expect(document.body.style.overflow).toBe('hidden');

    close();

    await waitFor(() => expect(sheet()).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.scrollbarGutter).toBeFalsy();
    expectHtmlUntouched();
  });

  it('a press on the backdrop closes the sheet and the page scrolls again', async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    await user.click(screen.getByRole('button', { name: /Filters/ }));
    // jest maps SCSS module class names to themselves.
    const backdrop = document.querySelector('.dialogBackdrop') as HTMLElement;
    expect(backdrop).toBeInTheDocument();

    await user.click(backdrop);

    await waitFor(() => expect(sheet()).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('auto');
  });

  it('a press inside the sheet does not close it', async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    await user.click(screen.getByRole('button', { name: /Filters/ }));

    await user.click(screen.getByRole('textbox', { name: 'last filter' }));

    expect(sheet()).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('keeps focus trapped inside the sheet', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>page behind</button>
        <Sheet />
      </>,
    );
    const pageBehind = screen.getByText('page behind');
    await user.click(screen.getByRole('button', { name: /Filters/ }));
    await waitFor(() => expect(sheet()).toContainElement(document.activeElement as HTMLElement));

    // Tab through more stops than the sheet holds, both ways. The focus guards
    // hand focus back into the sheet a tick later, so settle after each press.
    const visited = new Set<Element | null>();
    for (const shift of [false, true]) {
      for (let i = 0; i < 8; i += 1) {
        await user.tab({ shift });
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        expect(pageBehind).not.toHaveFocus();
        expect(sheet()).toContainElement(document.activeElement as HTMLElement);
        visited.add(document.activeElement);
      }
    }
    expect(visited).toContain(screen.getByLabelText('first filter'));
    expect(visited).toContain(screen.getByRole('button', { name: 'Apply filters' }));
  });

  it('unmounting while open restores the page', () => {
    const { unmount } = render(<Sheet />);
    openSheet();
    unmount();

    expect(document.body.style.overflow).toBe('auto');
  });
});

/**
 * The sheet and a lockScroll Modal share one counted lock: whichever closes
 * first, the page scrolls again only after the last one closes.
 */
describe('MobileFilterWrapper stacked with a lockScroll Modal', () => {
  const Stack = ({ modal }: { modal: boolean }) => (
    <>
      <Sheet />
      <Modal isOpen={modal} lockScroll>
        <p>modal</p>
      </Modal>
    </>
  );

  it('sheet opens first and closes first: locked until the modal closes', async () => {
    const { rerender } = render(<Stack modal={false} />);
    openSheet();
    rerender(<Stack modal />);
    await settle();
    expectHtmlUntouched();

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    await waitFor(() => expect(sheet()).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<Stack modal={false} />);
    expect(document.body.style.overflow).toBe('auto');
    expectHtmlUntouched();
  });

  it('modal opens first and closes first: locked until the sheet closes', async () => {
    const { rerender } = render(<Stack modal />);
    openSheet();
    await settle();
    expectHtmlUntouched();

    rerender(<Stack modal={false} />);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    await waitFor(() => expect(sheet()).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('auto');
    expectHtmlUntouched();
  });
});
