import '@testing-library/jest-dom';
import React, { StrictMode } from 'react';
import Cookies from 'js-cookie';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { CandidatesAnnouncement } from '@/components/page/jobs/CandidatesAnnouncement/CandidatesAnnouncement';
import { toast } from '@/components/core/ToastContainer';
import { Drawer } from '@/components/common/Drawer/Drawer';
import { MobileDrawer } from '@/components/ui/MobileDrawer/MobileDrawer';
import { useCurrentUserStore } from '@/services/auth/store';
import { lockBodyScroll } from '@/utils/body-scroll-lock';
import { SESSION_MARKER_COOKIE } from '@/utils/sessionCookies';
import { getUiFlag, setUiFlag } from '@/utils/uiFlags';

// The real React Query: these tests count the requests that leave the browser.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/utils/uiFlags', () => ({ getUiFlag: jest.fn(), setUiFlag: jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

// jsdom has no AbortSignal.timeout.
const mockTimeout = jest.fn((_ms: number) => new AbortController().signal);
AbortSignal.timeout = mockTimeout as never;

const mockPush = jest.fn();
let mockPathname = '/teams';
let mockSearch = '';
jest.mock('next/navigation', () => {
  const router = { push: (...args: unknown[]) => mockPush(...args) };
  return {
    useRouter: () => router,
    usePathname: () => mockPathname,
    useSearchParams: () => new URLSearchParams(mockSearch),
  };
});

const API = process.env.DIRECTORY_API_URL;
const LINK = '/jobs/candidates?utm_source=job_candidates_announcement_modal&utm_medium=modal';

type Reply = { status?: number; body?: unknown } | 'network-error' | 'never';
let announcementReply: Reply;
let serverFlags: Record<string, true>;
const mockFetch = jest.fn();

const json = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

const callsTo = (path: string, method: string) =>
  mockFetch.mock.calls.filter(([url, init]) => String(url).endsWith(path) && (init?.method ?? 'GET') === method);
const announcementReads = () => callsTo('/v1/candidate-pool/announcement', 'GET');
const flagWrites = () => callsTo('/ui-flags', 'PATCH');
const flagReads = () => callsTo('/ui-flags', 'GET');

/** Lets every pending promise, 0 ms timer and lazy import land. */
const settle = async () => {
  for (let i = 0; i < 5; i += 1) await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
};

const newClient = () => new QueryClient();
const tree = (client: QueryClient, strict = false) => {
  const app = (
    <QueryClientProvider client={client}>
      <CandidatesAnnouncement />
    </QueryClientProvider>
  );
  return strict ? <StrictMode>{app}</StrictMode> : app;
};

const show = async (strict = false) => {
  const client = newClient();
  const view = render(tree(client, strict));
  await settle();
  return { ...view, again: () => view.rerender(tree(client, strict)) };
};

const dialog = () => screen.queryByRole('dialog', { name: 'Find candidates for your roles' });
const button = (name: string) => within(dialog()!).getByRole('button', { name });

const signIn = (uid = 'lead-1') => {
  Cookies.set('authToken', '"token-1"');
  Cookies.set(SESSION_MARKER_COOKIE, '1');
  useCurrentUserStore.setState({ currentUser: { uid } as never, isHydrated: true });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockPathname = '/teams';
  mockSearch = '';
  announcementReply = { body: { show: true } };
  serverFlags = {};
  (getUiFlag as jest.Mock).mockResolvedValue(false);
  (setUiFlag as jest.Mock).mockResolvedValue(undefined);
  mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/v1/candidate-pool/announcement')) {
      if (announcementReply === 'never') return new Promise(() => {});
      if (announcementReply === 'network-error') throw new TypeError('Failed to fetch');
      return json(announcementReply.status ?? 200, announcementReply.body);
    }
    if (url.endsWith('/ui-flags')) {
      if (init?.method === 'PATCH') serverFlags = { ...serverFlags, ...JSON.parse(String(init.body)) };
      return json(200, serverFlags);
    }
    return json(500, {});
  });
  global.fetch = mockFetch as never;
  signIn();
});

afterEach(() => {
  Object.keys(Cookies.get()).forEach((name) => Cookies.remove(name));
  document.querySelectorAll('[data-test-layer]').forEach((el) => el.remove());
});

describe('who sees the Candidates announcement', () => {
  it('shows once to a member in the audience who has not seen it', async () => {
    await show();
    expect(dialog()).toBeInTheDocument();
    expect(announcementReads()).toHaveLength(1);
    expect(announcementReads()[0][0]).toBe(`${API}/v1/candidate-pool/announcement`);
    expect(announcementReads()[0][1].headers.Authorization).toBe('Bearer token-1');
    // Showing it is not seeing it: only the member's own press is.
    expect(flagWrites()).toHaveLength(0);
  });

  it('has the copy of the prototype', async () => {
    await show();
    expect(dialog()!.querySelector('p')!.textContent).toBe(
      'The Job Board has a new Candidates page. It lists people from outside the network who are looking for work and open to hearing from portfolio teams. You can filter by your open roles, read their CVs and reach out with one message.',
    );
    const rows = Array.from(dialog()!.querySelectorAll('li')).map((row) => row.textContent);
    expect(rows).toEqual([
      'Lena HoffmannSenior Backend Engineer · Berlin, GermanyCV',
      'Arjun MehtaSmart Contract Engineer · Bengaluru, IndiaCV',
      'María GonzálezProduct Designer · Barcelona, SpainCV',
    ]);
    dialog()!
      .querySelectorAll('img')
      .forEach((img) => expect(img.getAttribute('src')).toMatch(/^\/images\/jobs\//));
  });

  it('never shows to a member outside the audience, and saves nothing for them', async () => {
    announcementReply = { body: { show: false } };
    await show();
    expect(announcementReads()).toHaveLength(1);
    expect(dialog()).toBeNull();
    expect(flagWrites()).toHaveLength(0);
  });

  it.each(['no token', 'a token left over'])('makes no request for a signed-out visitor with %s', async (token) => {
    if (token === 'no token') Cookies.remove('authToken');
    useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
    await show();
    expect(mockFetch).not.toHaveBeenCalled();
    expect(dialog()).toBeNull();
  });

  it('does not ask for a member who saw it on another device', async () => {
    serverFlags = { candidates_announcement: true };
    await show();
    expect(flagReads()).toHaveLength(1);
    expect(announcementReads()).toHaveLength(0);
    expect(dialog()).toBeNull();
  });

  it('does not ask for a member who saw it in this browser', async () => {
    (getUiFlag as jest.Mock).mockResolvedValue(true);
    serverFlags = { candidates_announcement: true };
    await show();
    expect(announcementReads()).toHaveLength(0);
    expect(dialog()).toBeNull();
  });

  it('stays out of the pages with no site chrome', async () => {
    mockPathname = '/spv-spotlight/team-1';
    await show();
    expect(announcementReads()).toHaveLength(0);
    expect(dialog()).toBeNull();
  });
});

describe('one answer per member', () => {
  it('asks again when another member signs in to the same page', async () => {
    const view = await show();
    expect(dialog()).toBeInTheDocument();
    expect(announcementReads()).toHaveLength(1);

    // The second member is outside the audience. The first member's cached answer must not be handed to them.
    announcementReply = { body: { show: false } };
    act(() => {
      Cookies.set('authToken', '"token-2"');
      useCurrentUserStore.setState({ currentUser: { uid: 'lead-2' } as never, isHydrated: true });
    });
    view.again();
    await settle();

    expect(announcementReads()).toHaveLength(2);
    expect(announcementReads()[1][1].headers.Authorization).toBe('Bearer token-2');
    await waitFor(() => expect(dialog()).toBeNull());
  });
});

describe('when the read fails', () => {
  it.each<[string, Reply]>([
    ['401', { status: 401, body: {} }],
    ['404', { status: 404, body: {} }],
    ['500', { status: 500, body: {} }],
    ['another shape', { body: { show: 'yes' } }],
    ['a network error', 'network-error'],
    ['no answer', 'never'],
  ])('shows nothing, asks once and leaves the session alone on %s', async (_, reply) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    announcementReply = reply;
    await show();
    // Back to this tab, which is what makes React Query read again.
    act(() => void window.dispatchEvent(new Event('visibilitychange')));
    await settle();

    expect(announcementReads()).toHaveLength(1);
    expect(dialog()).toBeNull();
    expect(flagWrites()).toHaveLength(0);
    // No token refresh, no sign-out, no toast.
    expect(mockFetch.mock.calls.filter(([url]) => String(url).startsWith('/api/auth'))).toEqual([]);
    expect(Cookies.get('authToken')).toBe('"token-1"');
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('asks again on the next page load, after the member leaves the site and comes back', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    announcementReply = { status: 500, body: {} };
    const first = await show();
    expect(announcementReads()).toHaveLength(1);
    expect(dialog()).toBeNull();
    first.unmount();

    // A new page load has a new query cache.
    announcementReply = { body: { show: true } };
    await show();
    expect(announcementReads()).toHaveLength(2);
    expect(dialog()).toBeInTheDocument();
    jest.restoreAllMocks();
  });

  it('gives the read five seconds', async () => {
    await show();
    expect(mockTimeout.mock.calls).toEqual([[5000]]);
    expect(announcementReads()[0][1].signal).toBe(mockTimeout.mock.results[0].value);
  });
});

describe('closing it', () => {
  const ways: [string, () => void][] = [
    ['Not now', () => fireEvent.click(button('Not now'))],
    ['the X', () => fireEvent.click(button('Close'))],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
    ['the backdrop', () => fireEvent.click(document.querySelector('[data-modal]')!)],
  ];

  it.each(ways)('counts as seen, once, with %s', async (_, close) => {
    await show();
    close();
    await settle();
    expect(flagWrites()).toHaveLength(1);
    expect(flagWrites()[0][0]).toBe(`${API}/v1/members/lead-1/ui-flags`);
    expect(JSON.parse(flagWrites()[0][1].body)).toEqual({ candidates_announcement: true });
    expect(mockPush).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it('counts as seen with Browse candidates, which opens the page', async () => {
    await show();
    fireEvent.click(button('Browse candidates'));
    await settle();
    expect(flagWrites()).toHaveLength(1);
    expect(mockPush.mock.calls).toEqual([[LINK]]);
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it.each(['Not now', 'Close', 'Browse candidates'])('takes a double click on %s as one', async (name) => {
    await show();
    const target = button(name);
    fireEvent.click(target);
    await settle();
    // Still on screen, playing its exit.
    expect(target).toBeInTheDocument();
    fireEvent.click(target);
    fireEvent.click(button('Browse candidates'));
    await settle();
    expect(flagWrites()).toHaveLength(1);
    expect(mockPush).toHaveBeenCalledTimes(name === 'Browse candidates' ? 1 : 0);
  });

  it('works the same under React strict mode', async () => {
    await show(true);
    expect(dialog()).toBeInTheDocument();
    expect(announcementReads()).toHaveLength(1);
    fireEvent.click(button('Not now'));
    await settle();
    expect(flagWrites()).toHaveLength(1);
  });

  it('stays closed on the next pages', async () => {
    const view = await show();
    fireEvent.click(button('Not now'));
    await waitFor(() => expect(dialog()).toBeNull());
    mockPathname = '/members';
    view.again();
    await settle();
    expect(dialog()).toBeNull();
    expect(announcementReads()).toHaveLength(1);
  });
});

describe('on a client navigation', () => {
  it('stays open, the same dialog, and is not seen', async () => {
    const view = await show();
    const before = dialog();
    mockPathname = '/members';
    view.again();
    await settle();
    expect(dialog()).toBe(before);
    expect(flagWrites()).toHaveLength(0);
  });
});

describe('on the Candidates page', () => {
  it.each([false, true])('is seen, once, and not shown (strict mode: %s)', async (strict) => {
    mockPathname = '/jobs/candidates';
    await show(strict);
    expect(dialog()).toBeNull();
    expect(flagWrites()).toHaveLength(1);
    expect(JSON.parse(flagWrites()[0][1].body)).toEqual({ candidates_announcement: true });
  });

  it('is seen when the member goes there from another page', async () => {
    const view = await show();
    mockPathname = '/jobs/candidates';
    view.again();
    await settle();
    expect(flagWrites()).toHaveLength(1);
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it('saves nothing for a member outside the audience', async () => {
    mockPathname = '/jobs/candidates';
    announcementReply = { body: { show: false } };
    await show();
    expect(announcementReads()).toHaveLength(1);
    expect(flagWrites()).toHaveLength(0);
  });

  it('is not seen on the job board next to it', async () => {
    mockPathname = '/jobs';
    await show();
    expect(dialog()).toBeInTheDocument();
    expect(flagWrites()).toHaveLength(0);
  });
});

describe('with other dialogs', () => {
  const layer = (html: string) => {
    const host = document.createElement('div');
    host.setAttribute('data-test-layer', '');
    host.innerHTML = html;
    document.body.appendChild(host);
    return host;
  };

  it.each([
    ['a native dialog', '<dialog open></dialog>'],
    ['a labelled dialog', '<div role="dialog"></div>'],
    ['an alert dialog', '<div role="alertdialog"></div>'],
    ['the shared Modal', '<div data-modal></div>'],
  ])('waits until %s closes', async (_, html) => {
    const host = layer(html);
    await show();
    expect(announcementReads()).toHaveLength(1);
    expect(dialog()).toBeNull();

    act(() => host.remove());
    await settle();
    expect(dialog()).toBeInTheDocument();
    expect(flagWrites()).toHaveLength(0);
  });

  it.each([
    ['Drawer', (open: boolean) => <Drawer isOpen={open} onClose={() => {}} />],
    [
      'MobileDrawer',
      (open: boolean) => (
        <MobileDrawer isOpen={open} onClose={() => {}}>
          {null}
        </MobileDrawer>
      ),
    ],
  ])('waits for the shared %s', async (_, drawer) => {
    const other = render(drawer(true));
    await show();
    expect(dialog()).toBeNull();
    other.unmount();
    await settle();
    expect(dialog()).toBeInTheDocument();
  });

  it('steps aside for a native dialog that opens later, unseen, and comes back', async () => {
    const host = layer('<dialog></dialog>');
    await show();
    expect(dialog()).toBeInTheDocument();

    const native = host.querySelector('dialog')!;
    act(() => native.setAttribute('open', ''));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(host.inert).toBeFalsy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(flagWrites()).toHaveLength(0);

    act(() => native.removeAttribute('open'));
    await settle();
    expect(dialog()).toBeInTheDocument();
  });

  it.each([
    'news=n1',
    'post=p1',
    'event=e1',
    'job=j1',
    'dialog=giveFeedback',
    'submit=open',
    'agent=profile',
    'itemId=g1',
    'applyTo=r1',
    'interestIn=t1',
    // Edit criteria on the applicants page, the digest's topics and post composer.
    'edit=criteria',
    'topics=open',
    'postnews=open',
    // The AI app's Deployment settings, and the MCP connections drawer.
    'settings=deployment',
    'request=a1',
    'connection=c1',
  ])('waits while the address (?%s) is about to open a dialog', async (search) => {
    mockSearch = search;
    const view = await show();
    expect(announcementReads()).toHaveLength(1);
    expect(dialog()).toBeNull();
    mockSearch = 'utm_source=x';
    view.again();
    await settle();
    expect(dialog()).toBeInTheDocument();
  });

  // The same names do other work on other pages: a filter, a form that is not a dialog.
  it.each(['topics=ai', 'edit=profile', 'settings=profile', 'postnews=closed'])(
    'does not wait for ?%s, which opens no dialog',
    async (search) => {
      mockSearch = search;
      await show();
      expect(dialog()).toBeInTheDocument();
    },
  );

  it.each(['the announcement', 'the other dialog'])('leaves the page scrolling when %s closes first', async (first) => {
    await show();
    expect(document.body.style.overflow).toBe('hidden');
    const unlockOther = lockBodyScroll();
    if (first === 'the other dialog') unlockOther();
    fireEvent.click(button('Not now'));
    await settle();
    if (first === 'the announcement') {
      expect(document.body.style.overflow).toBe('hidden');
      unlockOther();
    }
    expect(document.body.style.overflow).toBe('');
  });
});

describe('focus', () => {
  // jsdom ignores `inert`. In a browser, an element that turns inert loses focus to the body, and takes none.
  const nativeFocus = HTMLElement.prototype.focus;
  beforeEach(() => {
    const inert = new WeakSet<HTMLElement>();
    Object.defineProperty(HTMLElement.prototype, 'inert', {
      configurable: true,
      get(this: HTMLElement) {
        return inert.has(this);
      },
      set(this: HTMLElement, value: boolean) {
        if (!value) return void inert.delete(this);
        inert.add(this);
        if (this.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      },
    });
    HTMLElement.prototype.focus = function (options) {
      let el: HTMLElement | null = this;
      while (el && !inert.has(el)) el = el.parentElement;
      if (!el) nativeFocus.call(this, options);
    };
  });
  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).inert;
    HTMLElement.prototype.focus = nativeFocus;
  });

  const pageButton = () => {
    const el = document.createElement('button');
    el.setAttribute('data-test-layer', '');
    document.body.appendChild(el);
    el.focus();
    return el;
  };

  it('moves into the dialog, on no button, and back on close', async () => {
    const before = pageButton();
    await show();
    expect(dialog()!.contains(document.activeElement)).toBe(true);
    expect(document.activeElement!.tagName).toBe('DIV');
    expect(before.inert).toBe(true);
    fireEvent.click(button('Not now'));
    await settle();
    expect(before).toHaveFocus();
  });

  it('goes back under strict mode too', async () => {
    const before = pageButton();
    await show(true);
    expect(dialog()!.contains(document.activeElement)).toBe(true);
    fireEvent.click(button('Close'));
    await settle();
    expect(before).toHaveFocus();
  });

  it('goes back to the page after it stepped aside and came back', async () => {
    const before = pageButton();
    await show();
    const other = document.createElement('div');
    other.setAttribute('data-test-layer', '');
    other.setAttribute('role', 'dialog');
    other.innerHTML = '<button>Inside</button>';
    await act(async () => {
      document.body.appendChild(other);
      other.querySelector('button')!.focus();
    });
    await waitFor(() => expect(dialog()).toBeNull());

    // The member is somewhere else on the page when the other dialog closes and the modal comes back.
    const elsewhere = document.createElement('button');
    elsewhere.setAttribute('data-test-layer', '');
    document.body.appendChild(elsewhere);
    act(() => {
      other.remove();
      elsewhere.focus();
    });
    await settle();
    expect(dialog()).toBeInTheDocument();
    expect(dialog()!.contains(document.activeElement)).toBe(true);

    // Back to where the member was when it returned, not where it first opened and not the card itself.
    fireEvent.click(button('Not now'));
    await settle();
    expect(elsewhere).toHaveFocus();
    expect(before).not.toHaveFocus();
  });

  it('stays in another dialog that made it step aside', async () => {
    pageButton();
    await show();
    const other = document.createElement('div');
    other.setAttribute('data-test-layer', '');
    other.setAttribute('role', 'dialog');
    other.innerHTML = '<button>Inside</button>';
    await act(async () => {
      document.body.appendChild(other);
      other.querySelector('button')!.focus();
    });
    await waitFor(() => expect(dialog()).toBeNull());
    expect(other.querySelector('button')).toHaveFocus();
  });
});
