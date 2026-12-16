import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';

/*
 * LAB-3650: the filter sheet (Members, Teams, Deals, AI Apps, All Events, Jobs) slides back down on close. Base UI keeps
 * the sheet mounted until the popup's animations have finished (`getAnimations()`), so a close plays the exit. Under
 * reduced motion the CSS sets `transition: none`, the popup has no animations, and the sheet goes at once. jsdom has no
 * `getAnimations`, so these stub it with what the browser would report.
 */

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

const onClear = jest.fn();

function renderSheet() {
  render(
    <MobileFilterWrapper
      filterCount={0}
      currentSort="a"
      sortOptions={[{ value: 'a', label: 'A to Z' }]}
      onSortChange={jest.fn()}
      onClearFilters={onClear}
      renderFilter={() => <p>filter body</p>}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
}

const sheet = () => screen.queryByRole('dialog');

describe('MobileFilterWrapper sheet exit (LAB-3650)', () => {
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'getAnimations');

  afterEach(() => {
    if (original) Object.defineProperty(Element.prototype, 'getAnimations', original);
    else delete (Element.prototype as Partial<Element>).getAnimations;
  });

  const stubAnimations = (animations: () => Array<{ finished: Promise<void> }>) =>
    Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: animations });

  it('keeps the sheet mounted, marked as ending, until its exit has run', async () => {
    const exit = deferred();
    stubAnimations(() => [{ finished: exit.promise }]);
    renderSheet();
    expect(await screen.findByText('filter body')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    await act(async () => void (await new Promise((done) => setTimeout(done, 50))));

    expect(sheet()).toBeInTheDocument();
    expect(sheet()).toHaveAttribute('data-ending-style');

    await act(async () => exit.resolve());
    await waitFor(() => expect(sheet()).not.toBeInTheDocument());
  });

  it('removes the sheet at once when nothing animates (reduced motion)', async () => {
    stubAnimations(() => []);
    renderSheet();
    expect(await screen.findByText('filter body')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    await act(async () => void (await new Promise((done) => setTimeout(done, 50))));

    expect(sheet()).not.toBeInTheDocument();
  });

  it('keeps Clear filters working inside the sheet', async () => {
    renderSheet();
    fireEvent.click(await screen.findByRole('button', { name: 'Clear filters' }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(sheet()).toBeInTheDocument();
  });
});
