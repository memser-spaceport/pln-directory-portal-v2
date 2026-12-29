import '@testing-library/jest-dom';
import { act, fireEvent, screen, within } from '@testing-library/react';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { renderSection } from '@/components/page/events/event-form/EventForm.fixtures';
import { HostSection } from '@/components/page/events/event-form/HostSection';
import { searchHosts } from '@/services/events/event-submission.service';
import { toEventBody } from '@/services/events/event-form';
import type { EventFormValues, HostSuggestion } from '@/services/events/event-submission.types';

/*
 * LAB-3655 step 2: a picked host or co-host stays linked to that member or team. The pick sets the row's link with its
 * name, any edit of the name clears it, and the field shows the linked picture with a "Linked to …" description. The
 * lookup is mocked and runs through the real react-query on fake timers, as in host-name-field.test.tsx.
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
/** A namesake: another member with the same name, told apart by the team line. */
const ADA_FIL: HostSuggestion = { kind: 'member', uid: 'm3', name: 'Ada Lovelace', image: null, team: 'Filecoin' };
const GRACE: HostSuggestion = { kind: 'member', uid: 'm2', name: 'Grace Hopper', image: null, team: null };
const PL: HostSuggestion = {
  kind: 'team',
  uid: 't1',
  name: 'Protocol Labs',
  image: 'https://img.test/pl.png',
  team: null,
};

const ADA_LINK = { kind: 'member' as const, uid: 'm1', image: 'https://img.test/ada.png' };
const PL_LINK = { kind: 'team' as const, uid: 't1', image: 'https://img.test/pl.png' };

/** The request body for the form's values, with dates filled in (the sections under test have none). */
const bodyOf = (values: EventFormValues) =>
  toEventBody({ ...values, startDay: '2030-01-28', startTime: '09:00', endDay: '2030-01-28', endTime: '10:00' }, null);

async function settle(ms = 0) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
    await jest.advanceTimersByTimeAsync(0);
    await jest.advanceTimersByTimeAsync(0);
  });
}

const hostInput = () => screen.getByRole('combobox', { name: 'Host name' });
const coHostInput = (n: number) => screen.getByRole('combobox', { name: `Co-host ${n} name` });
const options = () => screen.queryAllByRole('option').map((option) => option.textContent);
/** The linked picture in the field of `input`, if any. */
const pictureOf = (input: HTMLElement) =>
  (input.closest('[class~="box"]') as HTMLElement).querySelector<HTMLImageElement>('img[data-linked]');

async function typeAndWait(input: HTMLElement, text: string) {
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  await settle(300);
  await settle();
}

/** An edit of a name that ends with the field left (its list closed), so the next pick has the only open list. */
function retype(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

async function pick(input: HTMLElement, text: string, option: string) {
  await typeAndWait(input, text);
  fireEvent.click(screen.getByRole('option', { name: option }));
  await settle();
  fireEvent.blur(input);
}

beforeEach(() => {
  jest.useFakeTimers();
  search.mockReset();
  search.mockResolvedValue([ADA, ADA_FIL, PL, GRACE]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('HostSection: links', () => {
  it('links the host to the picked member, with its picture and description in the field', async () => {
    const { form } = renderSection(<HostSection />);
    expect(pictureOf(hostInput())).toBeNull();
    expect(hostInput()).not.toHaveAttribute('aria-describedby');

    await pick(hostInput(), 'Ada', 'Ada Lovelace Protocol Labs');

    expect(form.current.getValues()).toMatchObject({ hostName: 'Ada Lovelace', hostLink: ADA_LINK });
    const picture = pictureOf(hostInput())!;
    expect(picture).toHaveAttribute('src', 'https://img.test/ada.png');
    expect(picture).toHaveAttribute('alt', '');
    expect(picture).toHaveAttribute('width', '20');
    expect(picture).toHaveClass('linkedPicture', 'pictureMember');
    // Inside the host's input box, before the input: FormField's icon slot.
    expect(picture.compareDocumentPosition(hostInput()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hostInput()).toHaveAccessibleDescription("Linked to Ada Lovelace's profile");
  });

  it('links a co-host row to the picked team; a team logo keeps the square', async () => {
    const { form } = renderSection(<HostSection />, {
      values: { coHosts: [{ name: '', email: 'keep@pl.xyz', link: null }] },
    });

    await pick(coHostInput(1), 'Pro', 'Protocol Labs Team');

    expect(form.current.getValues('coHosts')).toEqual([
      {
        name: 'Protocol Labs',
        email: 'keep@pl.xyz',
        link: PL_LINK,
        linkRestore: { name: 'Protocol Labs', link: PL_LINK },
      },
    ]);
    // The host row was not touched: its link stays unknown, so nothing is sent for it.
    expect(form.current.getValues('hostLink')).toBeUndefined();
    const picture = pictureOf(coHostInput(1))!;
    expect(picture).toHaveAttribute('src', 'https://img.test/pl.png');
    expect(picture).not.toHaveClass('pictureMember');
    expect(picture.parentElement).toHaveClass('picture');
    // The text moves over for the picture.
    expect(coHostInput(1)).toHaveClass('inputLinked');
    expect(coHostInput(1)).toHaveAccessibleDescription("Linked to Protocol Labs's profile");
  });

  it('shows the generated mark for a linked profile with no picture', async () => {
    renderSection(<HostSection />);
    await pick(hostInput(), 'Gra', 'Grace Hopper Member');

    expect(pictureOf(hostInput())).toHaveAttribute('src', getDefaultAvatar('Grace Hopper'));
  });

  it('clears the host link on an edit of the name: typed text is free text again', async () => {
    const { form } = renderSection(<HostSection />);
    await pick(hostInput(), 'Ada', 'Ada Lovelace Protocol Labs');

    fireEvent.change(hostInput(), { target: { value: 'Ada Lovelac' } });

    expect(form.current.getValues()).toMatchObject({ hostName: 'Ada Lovelac', hostLink: null });
    expect(pictureOf(hostInput())).toBeNull();
    expect(hostInput()).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText(/Linked to/)).toBeNull();
    expect(bodyOf(form.current.getValues()).hostLink).toBeNull();
  });

  it('brings the picked host link and picture back when an edit ends on the picked name', async () => {
    const { form } = renderSection(<HostSection />);
    await pick(hostInput(), 'Ada', 'Ada Lovelace Protocol Labs');

    fireEvent.change(hostInput(), { target: { value: 'Ada Lovelacex' } });
    expect(form.current.getValues('hostLink')).toBeNull();
    fireEvent.change(hostInput(), { target: { value: 'Ada Lovelace' } });

    expect(form.current.getValues('hostLink')).toEqual(ADA_LINK);
    expect(pictureOf(hostInput())).toHaveAttribute('src', 'https://img.test/ada.png');
    expect(hostInput()).toHaveAccessibleDescription("Linked to Ada Lovelace's profile");
    expect(bodyOf(form.current.getValues()).hostLink).toEqual({ kind: 'member', uid: 'm1' });
    // Trimmed and in any case, as the backend compares names.
    fireEvent.change(hostInput(), { target: { value: ' ada lovelace ' } });
    expect(form.current.getValues('hostLink')).toEqual(ADA_LINK);
    // A different name is free text.
    fireEvent.change(hostInput(), { target: { value: 'Grace Hopper' } });
    expect(form.current.getValues('hostLink')).toBeNull();
  });

  it('brings a loaded host link back after a typed-and-reverted edit, and an unknown one back to unknown', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        hostName: 'Ada Lovelace',
        hostLink: ADA_LINK,
        hostLinkRestore: { name: 'Ada Lovelace', link: ADA_LINK },
        coHosts: [
          {
            name: 'Hidden Member',
            email: '',
            link: undefined,
            linkRestore: { name: 'Hidden Member', link: undefined },
          },
        ],
      },
    });

    fireEvent.change(hostInput(), { target: { value: 'Ada Lovelacex' } });
    fireEvent.change(hostInput(), { target: { value: 'Ada Lovelace' } });
    fireEvent.change(coHostInput(1), { target: { value: 'Hidden Membe' } });
    expect(form.current.getValues('coHosts')[0].link).toBeNull();
    fireEvent.change(coHostInput(1), { target: { value: 'Hidden Member' } });

    expect(pictureOf(hostInput())).toHaveAttribute('src', 'https://img.test/ada.png');
    const body = bodyOf(form.current.getValues());
    expect(body.hostLink).toEqual({ kind: 'member', uid: 'm1' });
    // The hidden profile's link was never known: the reverted row sends no key, so the backend keeps it.
    expect('link' in body.coHosts![0]).toBe(false);
  });

  it('keeps each linked picture and its input inside one field root, so the busy rule dims both', async () => {
    renderSection(<HostSection />, { values: { coHosts: [{ name: '', email: '', link: null }] } });
    await pick(hostInput(), 'Ada', 'Ada Lovelace Protocol Labs');
    await pick(coHostInput(1), 'Pro', 'Protocol Labs Team');

    for (const input of [hostInput(), coHostInput(1)]) {
      const field = pictureOf(input)!.closest('[class~="field"]');
      expect(field).not.toBeNull();
      expect(field).toContainElement(input);
    }
  });

  it('does not bring a host link back once a co-host holds that profile', async () => {
    const { form } = renderSection(<HostSection />, { values: { coHosts: [{ name: '', email: '', link: null }] } });
    await pick(hostInput(), 'Ada', 'Ada Lovelace Protocol Labs');
    retype(hostInput(), 'Ada Lovelacex');
    await pick(coHostInput(1), 'Ada', 'Ada Lovelace Protocol Labs');

    retype(hostInput(), 'Ada Lovelace');

    expect(form.current.getValues('hostLink')).toBeNull();
    expect(form.current.getValues('coHosts')[0].link).toEqual(ADA_LINK);
    expect(pictureOf(hostInput())).toBeNull();
    expect(pictureOf(coHostInput(1))).toHaveAttribute('src', 'https://img.test/ada.png');
    const body = bodyOf(form.current.getValues());
    expect(body.hostLink).toBeNull();
    expect(body.coHosts![0].link).toEqual({ kind: 'member', uid: 'm1' });
  });

  it('does not bring a co-host link back once the host or another co-host holds that profile', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        coHosts: [
          { name: '', email: '', link: null },
          { name: '', email: '', link: null },
        ],
      },
    });
    await pick(coHostInput(2), 'Ada', 'Ada Lovelace Protocol Labs');
    retype(coHostInput(2), 'Ada Lovelacex');
    await pick(hostInput(), 'Ada', 'Ada Lovelace Protocol Labs');
    retype(coHostInput(2), 'Ada Lovelace');
    expect(form.current.getValues('coHosts')[1].link).toBeNull();

    // Another co-host holding it blocks the same way.
    retype(hostInput(), 'Grace');
    await pick(coHostInput(1), 'Pro', 'Protocol Labs Team');
    retype(coHostInput(1), 'Protocol Labsx');
    await pick(coHostInput(2), 'Pro', 'Protocol Labs Team');
    retype(coHostInput(1), 'Protocol Labs');

    expect(form.current.getValues('coHosts').map((row) => row.link)).toEqual([null, PL_LINK]);
  });

  it('keeps a co-host link on a spacing-only edit, and tells a member from a team with the same uid', () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        // A member whose uid equals the team's: another profile, so it does not hold the team.
        hostName: 'Tee One',
        hostLink: { kind: 'member', uid: 't1', image: null },
        hostLinkRestore: { name: 'Tee One', link: { kind: 'member', uid: 't1', image: null } },
        coHosts: [
          { name: 'Protocol Labs', email: '', link: PL_LINK, linkRestore: { name: 'Protocol Labs', link: PL_LINK } },
        ],
      },
    });

    // The row's own link does not count as another row holding it.
    retype(coHostInput(1), ' Protocol Labs ');
    expect(form.current.getValues('coHosts')[0].link).toEqual(PL_LINK);

    retype(coHostInput(1), 'Protocol Labsx');
    retype(coHostInput(1), 'Protocol Labs');
    expect(form.current.getValues('coHosts')[0].link).toEqual(PL_LINK);
    expect(form.current.getValues('hostLink')).toEqual({ kind: 'member', uid: 't1', image: null });
  });

  it('brings a picked co-host link back when an edit ends on the picked name, and not on another row', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        coHosts: [
          { name: '', email: '', link: null },
          { name: 'Protocol La', email: '', link: null },
        ],
      },
    });
    await pick(coHostInput(1), 'Pro', 'Protocol Labs Team');

    fireEvent.change(coHostInput(1), { target: { value: 'Protocol Lab' } });
    fireEvent.change(coHostInput(1), { target: { value: 'Protocol Labs' } });
    // Row 2 was never linked: the name picked in row 1 gives it nothing.
    fireEvent.change(coHostInput(2), { target: { value: 'Protocol Labs' } });

    expect(form.current.getValues('coHosts').map((row) => row.link)).toEqual([PL_LINK, null]);
    expect(pictureOf(coHostInput(1))).toHaveAttribute('src', 'https://img.test/pl.png');
    expect(pictureOf(coHostInput(2))).toBeNull();
  });

  it('clears only the edited co-host row’s link', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        hostName: 'Ada Lovelace',
        hostLink: ADA_LINK,
        coHosts: [
          { name: 'Protocol Labs', email: '', link: PL_LINK },
          { name: 'Grace Hopper', email: '', link: { kind: 'member', uid: 'm2', image: null } },
        ],
      },
    });

    fireEvent.change(coHostInput(1), { target: { value: 'Protocol Lab' } });

    expect(form.current.getValues()).toMatchObject({
      hostLink: ADA_LINK,
      coHosts: [
        { name: 'Protocol Lab', email: '', link: null },
        { name: 'Grace Hopper', email: '', link: { kind: 'member', uid: 'm2', image: null } },
      ],
    });
    expect(pictureOf(coHostInput(1))).toBeNull();
    expect(coHostInput(1)).not.toHaveClass('inputLinked');
    expect(pictureOf(coHostInput(2))).not.toBeNull();
  });

  it('keeps a co-host link when only its email changes', async () => {
    const { form } = renderSection(<HostSection />, {
      values: { coHosts: [{ name: 'Protocol Labs', email: '', link: PL_LINK }] },
    });

    fireEvent.change(screen.getByLabelText('Co-host 1 email'), { target: { value: 'hi@pl.xyz' } });

    expect(form.current.getValues('coHosts')).toEqual([{ name: 'Protocol Labs', email: 'hi@pl.xyz', link: PL_LINK }]);
  });

  it('removes a co-host’s link with its row, and the next row keeps its own', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        coHosts: [
          { name: 'Protocol Labs', email: '', link: PL_LINK },
          { name: 'Grace Hopper', email: '', link: null },
        ],
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove co-host 1' }));

    expect(form.current.getValues('coHosts')).toEqual([{ name: 'Grace Hopper', email: '', link: null }]);
    expect(pictureOf(coHostInput(1))).toBeNull();
    expect(coHostInput(1)).not.toHaveAttribute('aria-describedby');
  });

  it('starts an added co-host row with no link', () => {
    const { form } = renderSection(<HostSection />, { values: { hostName: 'Ada Lovelace', hostLink: ADA_LINK } });

    fireEvent.click(screen.getByRole('button', { name: 'Add Co-Host' }));

    expect(form.current.getValues('coHosts')).toEqual([{ name: '', email: '', link: null }]);
    expect(pictureOf(coHostInput(1))).toBeNull();
  });

  it('shows a loaded link (an edit) with its picture from the start', () => {
    renderSection(<HostSection />, { values: { hostName: 'Ada Lovelace', hostLink: ADA_LINK } });

    expect(pictureOf(hostInput())).toHaveAttribute('src', 'https://img.test/ada.png');
    expect(hostInput()).toHaveAccessibleDescription("Linked to Ada Lovelace's profile");
  });

  it('lists namesakes apart by their team line, and links the one picked', async () => {
    search.mockResolvedValue([ADA, ADA_FIL]);
    const { form } = renderSection(<HostSection />);
    await typeAndWait(hostInput(), 'Ada');

    expect(options()).toEqual(['Ada Lovelace Protocol Labs', 'Ada Lovelace Filecoin']);
    fireEvent.click(screen.getByRole('option', { name: 'Ada Lovelace Filecoin' }));
    await settle();

    expect(form.current.getValues()).toMatchObject({
      hostName: 'Ada Lovelace',
      hostLink: { kind: 'member', uid: 'm3', image: null },
    });
    expect(pictureOf(hostInput())).toHaveAttribute('src', getDefaultAvatar('Ada Lovelace'));
  });

  it('leaves out the profile linked in another row, but not its namesake', async () => {
    search.mockResolvedValue([ADA, ADA_FIL]);
    renderSection(<HostSection />, {
      values: { hostName: 'Ada Lovelace', hostLink: ADA_LINK, coHosts: [{ name: '', email: '', link: null }] },
    });

    await typeAndWait(coHostInput(1), 'Ada');

    expect(options()).toEqual(['Ada Lovelace Filecoin']);
  });

  it('leaves out, in the host list, the profile a co-host row is linked to', async () => {
    search.mockResolvedValue([ADA, ADA_FIL]);
    renderSection(<HostSection />, {
      values: { hostName: '', coHosts: [{ name: 'Ada Lovelace', email: '', link: ADA_LINK }] },
    });

    await typeAndWait(hostInput(), 'Ada');

    expect(options()).toEqual(['Ada Lovelace Filecoin']);
  });

  it('leaves out a profile linked in another row under a name typed differently', async () => {
    search.mockResolvedValue([GRACE, PL]);
    // The stored name can differ in case from the directory's; the link still says who it is.
    renderSection(<HostSection />, {
      values: { hostName: 'Grace', hostLink: { kind: 'member', uid: 'm2', image: null }, coHosts: [] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Co-Host' }));

    await typeAndWait(coHostInput(1), 'Gra');

    expect(options()).toEqual(['Protocol Labs Team']);
  });

  it('leaves out both namesakes for an unlinked row with that name, as typed names always did', async () => {
    search.mockResolvedValue([ADA, ADA_FIL, PL]);
    renderSection(<HostSection />, {
      values: { hostName: 'ada lovelace', hostLink: null, coHosts: [{ name: '', email: '', link: null }] },
    });

    await typeAndWait(coHostInput(1), 'Ada');

    expect(options()).toEqual(['Protocol Labs Team']);
  });

  it('leaves an unknown loaded link (a hidden profile) untouched until the name is edited, then clears it', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        hostName: 'Ada Lovelace',
        hostLink: undefined,
        coHosts: [
          { name: 'Grace Hopper', email: '', link: undefined },
          { name: 'Protocol Labs', email: '', link: undefined },
        ],
      },
    });

    fireEvent.change(screen.getByPlaceholderText('Enter Host Email'), { target: { value: 'ada@pl.xyz' } });
    fireEvent.change(screen.getByLabelText('Co-host 1 email'), { target: { value: 'g@pl.xyz' } });
    expect(form.current.getValues('hostLink')).toBeUndefined();
    expect(form.current.getValues('coHosts').map((row) => row.link)).toEqual([undefined, undefined]);

    fireEvent.change(hostInput(), { target: { value: 'Ada' } });
    fireEvent.change(coHostInput(1), { target: { value: 'Grace' } });
    expect(form.current.getValues('hostLink')).toBeNull();
    expect(form.current.getValues('coHosts').map((row) => row.link)).toEqual([null, undefined]);
  });

  it('reads both the host message and the "Linked to" hint on a linked host name', async () => {
    const { form } = renderSection(<HostSection />, { values: { hostName: 'Ada Lovelace', hostLink: ADA_LINK } });
    act(() => form.current.setError('hostName', { type: 'manual', message: 'Enter a valid host name' }));
    await screen.findByText('Enter a valid host name');

    expect(hostInput()).toHaveAccessibleDescription("Enter a valid host name Linked to Ada Lovelace's profile");
  });

  it('reads both a co-host message and its hint, and the message alone on an unlinked row', async () => {
    const { form } = renderSection(<HostSection />, {
      values: {
        coHosts: [
          { name: 'Protocol Labs', email: '', link: PL_LINK },
          { name: 'Typed', email: '', link: null },
        ],
      },
    });
    act(() => {
      form.current.setError('coHosts.0.name', { type: 'manual', message: 'Co-host name is required' });
      form.current.setError('coHosts.1.name', { type: 'manual', message: 'Co-host name is required' });
    });
    await screen.findAllByText('Co-host name is required');

    expect(coHostInput(1)).toHaveAccessibleDescription("Co-host name is required Linked to Protocol Labs's profile");
    expect(coHostInput(2)).toHaveAccessibleDescription('Co-host name is required');
    expect(coHostInput(1).getAttribute('aria-describedby')).not.toBe(coHostInput(2).getAttribute('aria-describedby'));
  });

  it('keeps the host name message as the input’s description while the row is not linked', async () => {
    const { form } = renderSection(<HostSection />);
    act(() => form.current.setError('hostName', { type: 'manual', message: 'Enter a valid host name' }));
    await screen.findByText('Enter a valid host name');

    expect(hostInput()).toHaveAccessibleDescription('Enter a valid host name');
  });

  it('gives each linked row its own description', async () => {
    renderSection(<HostSection />, {
      values: {
        hostName: 'Ada Lovelace',
        hostLink: ADA_LINK,
        coHosts: [{ name: 'Protocol Labs', email: '', link: PL_LINK }],
      },
    });

    expect(hostInput().getAttribute('aria-describedby')).not.toBe(coHostInput(1).getAttribute('aria-describedby'));
    expect(within(screen.getByRole('list', { name: 'Co-hosts' })).getByText("Linked to Protocol Labs's profile")).toBe(
      document.getElementById(coHostInput(1).getAttribute('aria-describedby')!),
    );
  });
});
