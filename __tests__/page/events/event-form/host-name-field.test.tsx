import '@testing-library/jest-dom';
import { act, fireEvent, screen, within } from '@testing-library/react';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { renderSection } from '@/components/page/events/event-form/EventForm.fixtures';
import { HostSection } from '@/components/page/events/event-form/HostSection';
import { searchHosts } from '@/services/events/event-submission.service';
import type { HostSuggestion } from '@/services/events/event-submission.types';

/*
 * LAB-3655: directory members and teams suggested for the host and co-host names. The lookup is mocked and runs
 * through the real react-query; the timers are fake, so the 300 ms pause before a lookup is stepped by hand.
 */

jest.unmock('@tanstack/react-query');
jest.mock('@/app/actions/events.actions', () => ({ revalidateAllEvents: jest.fn() }));
jest.mock('@/services/events/event-submission.service', () => ({
  ...jest.requireActual('@/services/events/event-submission.service'),
  searchHosts: jest.fn(),
}));

const search = searchHosts as jest.MockedFunction<typeof searchHosts>;

const ADA: HostSuggestion = {
  kind: 'member',
  uid: 'm1',
  name: 'Ada Lovelace',
  image: 'https://img.test/ada.png',
  team: 'Protocol Labs',
};
const GRACE: HostSuggestion = { kind: 'member', uid: 'm2', name: 'Grace Hopper', image: null, team: null };
const PL: HostSuggestion = { kind: 'team', uid: 't1', name: 'Protocol Labs', image: null, team: null };

function deferred<T>() {
  let resolvePromise!: (value: T) => void;
  let rejectPromise!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolvePromise = res;
    rejectPromise = rej;
  });
  return { promise, resolve: resolvePromise, reject: rejectPromise };
}

/** Lets timers and pending promises run: the pause before a lookup, the lookup itself and what follows it. */
async function settle(ms = 0) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
    // react-query hands an answer to its observers on a timer of its own.
    await jest.advanceTimersByTimeAsync(0);
    await jest.advanceTimersByTimeAsync(0);
  });
}

const hostInput = () => screen.getByRole('combobox', { name: 'Host name' });
const coHostInput = (n: number) => screen.getByRole('combobox', { name: `Co-host ${n} name` });
const options = () => screen.queryAllByRole('option').map((option) => option.textContent);

async function typeAndWait(input: HTMLElement, text: string) {
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  await settle(300);
  await settle();
}

beforeEach(() => {
  jest.useFakeTimers();
  search.mockReset();
  search.mockResolvedValue([ADA, PL, GRACE]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('HostSection: host name suggestions', () => {
  it('asks 300 ms after the last key and lists members and teams with their second line', async () => {
    renderSection(<HostSection />);

    fireEvent.focus(hostInput());
    fireEvent.change(hostInput(), { target: { value: 'Pro' } });
    await settle(299);
    expect(search).not.toHaveBeenCalled();
    expect(hostInput()).toHaveAttribute('aria-expanded', 'false');

    await settle(1);
    await settle();
    expect(search.mock.calls).toEqual([['Pro']]);
    expect(options()).toEqual(['Ada Lovelace Protocol Labs', 'Protocol Labs Team', 'Grace Hopper Member']);
    expect(hostInput()).toHaveAttribute('aria-expanded', 'true');
    expect(hostInput()).toHaveAttribute('aria-autocomplete', 'list');
    expect(hostInput()).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Host name suggestions');
  });

  it('shows the photo or logo, and a generated picture when there is none', async () => {
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');

    const [ada, pl, grace] = screen.getAllByRole('option');
    expect(ada.querySelector('img')).toHaveAttribute('src', 'https://img.test/ada.png');
    expect(ada).toHaveAttribute('data-kind', 'member');
    expect(pl).toHaveAttribute('data-kind', 'team');
    expect(pl.querySelector('img')).toHaveAttribute('src', getDefaultAvatar('Protocol Labs'));
    expect(grace.querySelector('img')).toHaveAttribute('src', getDefaultAvatar('Grace Hopper'));
    expect(ada.querySelector('img')).toHaveAttribute('alt', '');
    // A member's photo is round; a team's logo keeps the square.
    expect(ada.querySelector('img')).toHaveClass('pictureMember');
    expect(pl.querySelector('img')).not.toHaveClass('pictureMember');
  });

  it('asks once for keys typed less than 300 ms apart, with the last text', async () => {
    renderSection(<HostSection />);
    fireEvent.focus(hostInput());

    fireEvent.change(hostInput(), { target: { value: 'Pr' } });
    await settle(200);
    fireEvent.change(hostInput(), { target: { value: 'Pro' } });
    await settle(200);
    fireEvent.change(hostInput(), { target: { value: 'Prot' } });
    await settle(300);
    await settle();

    expect(search.mock.calls).toEqual([['Prot']]);
  });

  it('asks nothing for one character', async () => {
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'P');

    expect(search).not.toHaveBeenCalled();
    expect(options()).toEqual([]);
  });

  it('fills the name from a mouse pick, keeps the focus, and leaves the email alone', async () => {
    const { form } = renderSection(<HostSection />, { values: { hostEmail: 'me@pl.xyz' } });
    await typeAndWait(hostInput(), 'Pro');
    act(() => form.current.setError('hostName', { type: 'manual', message: 'Enter a valid host name' }));
    expect(await screen.findByText('Enter a valid host name')).toBeInTheDocument();

    const option = screen.getByRole('option', { name: 'Protocol Labs Team' });
    // The press does not take the focus from the field.
    expect(fireEvent.mouseDown(option)).toBe(false);
    fireEvent.click(option);
    await settle();

    expect(form.current.getValues()).toMatchObject({ hostName: 'Protocol Labs', hostEmail: 'me@pl.xyz' });
    expect(form.current.formState.dirtyFields.hostName).toBe(true);
    expect(screen.queryByText('Enter a valid host name')).not.toBeInTheDocument();
    expect(hostInput()).toHaveValue('Protocol Labs');
    expect(options()).toEqual([]);
    expect(hostInput()).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not ask again for the picked name', async () => {
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');
    fireEvent.click(screen.getByRole('option', { name: 'Ada Lovelace Protocol Labs' }));
    await settle(300);
    await settle();

    expect(search).toHaveBeenCalledTimes(1);
    expect(options()).toEqual([]);
  });

  it('shows no list for the picked name when the field is focused again', async () => {
    search.mockResolvedValue([PL]);
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Protocol Labs');
    fireEvent.click(screen.getByRole('option', { name: 'Protocol Labs Team' }));
    fireEvent.blur(hostInput());

    fireEvent.focus(hostInput());
    await settle(300);
    expect(options()).toEqual([]);
    expect(hostInput()).toHaveAttribute('aria-expanded', 'false');
  });

  it('leaves the field clean when a pick brings back the saved name', async () => {
    search.mockResolvedValue([PL]);
    const { form } = renderSection(<HostSection />, { values: { hostName: 'Protocol Labs' } });
    await typeAndWait(hostInput(), 'Proto');
    expect(form.current.formState.dirtyFields.hostName).toBe(true);

    fireEvent.click(screen.getByRole('option', { name: 'Protocol Labs Team' }));
    await settle();
    expect(form.current.getValues('hostName')).toBe('Protocol Labs');
    expect(form.current.formState.dirtyFields.hostName).toBeFalsy();
  });

  it('picks with the keyboard: arrows move, Enter picks and is not let through, Escape closes', async () => {
    const { form } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');
    const input = hostInput();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const team = screen.getByRole('option', { name: 'Protocol Labs Team' });
    expect(team).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', team.id);

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(screen.getByRole('option', { name: 'Ada Lovelace Protocol Labs' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(screen.getByRole('option', { name: 'Grace Hopper Member' })).toHaveAttribute('aria-selected', 'true');

    expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
    expect(options()).toEqual([]);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-activedescendant');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: 'Ada Lovelace Protocol Labs' })).toHaveAttribute('aria-selected', 'true');
    expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
    await settle();

    expect(form.current.getValues('hostName')).toBe('Ada Lovelace');
    expect(form.current.getValues('hostEmail')).toBe('');
    expect(options()).toEqual([]);
  });

  it('lets the pointer move the one highlight, which the arrows then go on from', async () => {
    const { form } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');
    const selected = () =>
      screen
        .getAllByRole('option')
        .filter((option) => option.getAttribute('aria-selected') === 'true')
        .map((option) => option.textContent);

    fireEvent.keyDown(hostInput(), { key: 'ArrowDown' });
    expect(selected()).toEqual(['Ada Lovelace Protocol Labs']);

    const team = screen.getByRole('option', { name: 'Protocol Labs Team' });
    fireEvent.mouseMove(team);
    expect(selected()).toEqual(['Protocol Labs Team']);
    expect(hostInput()).toHaveAttribute('aria-activedescendant', team.id);

    fireEvent.keyDown(hostInput(), { key: 'ArrowDown' });
    expect(selected()).toEqual(['Grace Hopper Member']);

    // The pointer still rests on the team row: moving it there takes the highlight back.
    fireEvent.mouseMove(team);
    expect(selected()).toEqual(['Protocol Labs Team']);

    fireEvent.keyDown(hostInput(), { key: 'Enter' });
    await settle();
    expect(form.current.getValues('hostName')).toBe('Protocol Labs');
  });

  it('keeps the keyboard row when a scroll brings a row under a resting pointer (mouseover with no move)', async () => {
    const { form } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');
    const selected = () =>
      screen
        .getAllByRole('option')
        .filter((option) => option.getAttribute('aria-selected') === 'true')
        .map((option) => option.textContent);

    fireEvent.keyDown(hostInput(), { key: 'ArrowDown' });
    const team = screen.getByRole('option', { name: 'Protocol Labs Team' });
    fireEvent.mouseOver(team);
    fireEvent.mouseEnter(team);
    expect(selected()).toEqual(['Ada Lovelace Protocol Labs']);

    fireEvent.keyDown(hostInput(), { key: 'Enter' });
    await settle();
    expect(form.current.getValues('hostName')).toBe('Ada Lovelace');
  });

  it('keeps the row the arrows reach in view, and never scrolls for the pointer', async () => {
    const original = Element.prototype.scrollIntoView;
    const scroll = jest.fn();
    Element.prototype.scrollIntoView = scroll;
    try {
      renderSection(<HostSection />);
      await typeAndWait(hostInput(), 'Pro');
      const scrolled = () => (scroll.mock.contexts as Element[]).map((option) => option.textContent);

      fireEvent.keyDown(hostInput(), { key: 'ArrowDown' });
      fireEvent.keyDown(hostInput(), { key: 'ArrowUp' });
      expect(scrolled()).toEqual(['Ada Lovelace Protocol Labs', 'Grace Hopper Member']);
      // Instant: the page's smooth scroll settles short of a tall row.
      expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest', behavior: 'instant' });

      fireEvent.mouseMove(screen.getByRole('option', { name: 'Protocol Labs Team' }));
      expect(scroll).toHaveBeenCalledTimes(2);

      // A key that opens the list again scrolls to its row too, though the list was not drawn when it was pressed.
      fireEvent.keyDown(hostInput(), { key: 'Escape' });
      expect(options()).toEqual([]);
      fireEvent.keyDown(hostInput(), { key: 'ArrowUp' });
      expect(scrolled()).toEqual(['Ada Lovelace Protocol Labs', 'Grace Hopper Member', 'Grace Hopper Member']);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('keeps the list out of the Tab order, so Tab from the field goes on to the next field', async () => {
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');

    // Chrome makes a list that scrolls a Tab stop of its own unless it says otherwise.
    expect(screen.getByRole('listbox')).toHaveAttribute('tabindex', '-1');
  });

  it('opens a new set of suggestions at the top, and keeps the scroll while the highlight moves', async () => {
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');
    // jsdom keeps no scroll position: the list's own scrollTop is stubbed.
    const listbox = screen.getByRole('listbox');
    let top = 0;
    Object.defineProperty(listbox, 'scrollTop', {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = value;
      },
    });
    top = 120;

    fireEvent.mouseMove(screen.getByRole('option', { name: 'Protocol Labs Team' }));
    fireEvent.keyDown(hostInput(), { key: 'ArrowDown' });
    expect(top).toBe(120);

    search.mockResolvedValue([GRACE, PL]);
    await typeAndWait(hostInput(), 'Prot');
    expect(options()).toEqual(['Grace Hopper Member', 'Protocol Labs Team']);
    expect(top).toBe(0);
  });

  it('keeps the focus in the field on a press on the list itself (its padding or scrollbar)', async () => {
    renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');

    expect(fireEvent.mouseDown(screen.getByRole('listbox'))).toBe(false);
    expect(options()).toHaveLength(3);
  });

  it('lets Enter through with no highlighted suggestion, and keeps the typed text', async () => {
    const { form } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');

    expect(fireEvent.keyDown(hostInput(), { key: 'Enter' })).toBe(true);
    expect(form.current.getValues('hostName')).toBe('Pro');
  });

  it('closes on leaving the field and on a press outside it', async () => {
    const { container } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Pro');

    fireEvent.blur(hostInput());
    expect(options()).toEqual([]);

    fireEvent.focus(hostInput());
    expect(options()).toHaveLength(3);
    fireEvent.mouseDown(container.querySelector('h2')!);
    expect(options()).toEqual([]);
    expect(hostInput()).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps free text: leaving the field picks nothing', async () => {
    const { form } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Protocol');
    fireEvent.blur(hostInput());

    expect(form.current.getValues('hostName')).toBe('Protocol');
  });

  it('shows only the answer for the latest text', async () => {
    const pro = deferred<HostSuggestion[]>();
    const proto = deferred<HostSuggestion[]>();
    search.mockImplementation((query) => (query === 'Pro' ? pro.promise : proto.promise));
    renderSection(<HostSection />);

    await typeAndWait(hostInput(), 'Pro');
    await typeAndWait(hostInput(), 'Proto');
    expect(search.mock.calls).toEqual([['Pro'], ['Proto']]);
    expect(options()).toEqual([]);

    proto.resolve([PL]);
    await settle();
    expect(options()).toEqual(['Protocol Labs Team']);

    pro.resolve([GRACE]);
    await settle();
    expect(options()).toEqual(['Protocol Labs Team']);
  });

  it('does not show the answer for an earlier text while the newer one is loading', async () => {
    const proto = deferred<HostSuggestion[]>();
    search.mockImplementation((query) => (query === 'Pro' ? Promise.resolve([GRACE]) : proto.promise));
    renderSection(<HostSection />);

    await typeAndWait(hostInput(), 'Pro');
    expect(options()).toEqual(['Grace Hopper Member']);

    fireEvent.change(hostInput(), { target: { value: 'Proto' } });
    expect(options()).toEqual([]);
    await settle(300);
    expect(options()).toEqual([]);

    proto.resolve([PL]);
    await settle();
    expect(options()).toEqual(['Protocol Labs Team']);
  });

  it('shows no list while the first lookup loads, when it finds nothing, or when it fails', async () => {
    const first = deferred<HostSuggestion[]>();
    search.mockReturnValueOnce(first.promise);
    renderSection(<HostSection />);

    await typeAndWait(hostInput(), 'Pro');
    expect(screen.getByRole('listbox', { hidden: true })).not.toBeVisible();
    expect(options()).toEqual([]);

    first.resolve([]);
    await settle();
    expect(options()).toEqual([]);
    expect(hostInput()).toHaveAttribute('aria-expanded', 'false');

    search.mockRejectedValueOnce(new Error('down'));
    await typeAndWait(hostInput(), 'Prot');
    expect(search).toHaveBeenCalledTimes(2);
    expect(options()).toEqual([]);
    expect(hostInput()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('HostSection: co-host name suggestions', () => {
  it('fills a co-host name from a pick, and leaves its email and the host alone', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        hostName: 'Someone',
        coHosts: [
          { name: 'Grace', email: '', link: null },
          { name: '', email: 'keep@pl.xyz', link: null },
        ],
      },
    });
    await typeAndWait(coHostInput(2), 'Pro');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Co-host 2 name suggestions');
    expect(coHostInput(1)).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(screen.getByRole('option', { name: 'Protocol Labs Team' }));
    await settle();

    expect(form.current.getValues()).toMatchObject({
      hostName: 'Someone',
      coHosts: [
        { name: 'Grace', email: '', link: null },
        { name: 'Protocol Labs', email: 'keep@pl.xyz', link: { kind: 'team', uid: 't1', image: null } },
      ],
    });
    expect(options()).toEqual([]);
  });

  it('picks with Enter in a co-host row and clears that row’s message', async () => {
    const { form } = renderSection(<HostSection />, { values: { coHosts: [{ name: '', email: '', link: null }] } });
    await typeAndWait(coHostInput(1), 'Gra');
    act(() => form.current.setError('coHosts.0.name', { type: 'manual', message: 'Co-host name is required' }));
    expect(await screen.findByText('Co-host name is required')).toBeInTheDocument();

    fireEvent.keyDown(coHostInput(1), { key: 'ArrowUp' });
    expect(fireEvent.keyDown(coHostInput(1), { key: 'Enter' })).toBe(false);
    await settle();

    expect(form.current.getValues('coHosts')).toEqual([
      {
        name: 'Grace Hopper',
        email: '',
        link: { kind: 'member', uid: 'm2', image: null },
        linkRestore: { name: 'Grace Hopper', link: { kind: 'member', uid: 'm2', image: null } },
      },
    ]);
    expect(screen.queryByText('Co-host name is required')).not.toBeInTheDocument();
  });

  it('leaves out the names in the other rows, trimmed and in any case', async () => {
    renderSection(<HostSection />, {
      values: {
        hostName: '  ada LOVELACE ',
        coHosts: [
          { name: '', email: '', link: null },
          { name: 'protocol labs', email: '', link: null },
        ],
      },
    });

    await typeAndWait(coHostInput(1), 'Pro');
    expect(options()).toEqual(['Grace Hopper Member']);
  });

  it('leaves out a co-host name in the host list, and never a row’s own text', async () => {
    renderSection(<HostSection />, {
      values: { hostName: '', coHosts: [{ name: 'GRACE HOPPER', email: '', link: null }] },
    });

    await typeAndWait(hostInput(), 'Pro');
    expect(options()).toEqual(['Ada Lovelace Protocol Labs', 'Protocol Labs Team']);
    fireEvent.blur(hostInput());

    search.mockResolvedValue([PL, GRACE]);
    await typeAndWait(coHostInput(1), 'Protocol Labs');
    expect(options()).toEqual(['Protocol Labs Team', 'Grace Hopper Member']);
  });

  it('gives each row its own list ids', async () => {
    renderSection(<HostSection />, { values: { coHosts: [{ name: '', email: '', link: null }] } });
    const host = hostInput().getAttribute('aria-controls');
    const coHost = coHostInput(1).getAttribute('aria-controls');

    expect(host).toBeTruthy();
    expect(coHost).toBeTruthy();
    expect(host).not.toBe(coHost);
    expect(document.getElementById(host!)).toHaveAttribute('role', 'listbox');
    expect(within(screen.getByRole('list', { name: 'Co-hosts' })).getByRole('listbox', { hidden: true }).id).toBe(
      coHost,
    );
  });
});
