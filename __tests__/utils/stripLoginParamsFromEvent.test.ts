import type { CaptureResult } from 'posthog-js';
import { stripLoginParamsFromEvent } from '@/utils/stripLoginParamsFromEvent';

const INVITE_URL = 'https://os.pl.xyz/spv-spotlight/acme?prefillEmail=a%40b.com&loginToken=eyJ.abc.def';
const CLEAN_URL = 'https://os.pl.xyz/spv-spotlight/acme';

const makeEvent = (overrides: Partial<CaptureResult> = {}): CaptureResult => ({
  uuid: 'uuid-1',
  event: '$pageview',
  properties: {},
  ...overrides,
});

describe('stripLoginParamsFromEvent', () => {
  it('passes a dropped event through', () => {
    expect(stripLoginParamsFromEvent(null)).toBeNull();
  });

  it('strips login params from URL properties', () => {
    const result = stripLoginParamsFromEvent(
      makeEvent({
        properties: {
          $current_url: INVITE_URL,
          $referrer: INVITE_URL,
          $session_entry_url: INVITE_URL,
          $session_entry_referrer: INVITE_URL,
        },
      }),
    );

    expect(result?.properties).toEqual({
      $current_url: CLEAN_URL,
      $referrer: CLEAN_URL,
      $session_entry_url: CLEAN_URL,
      $session_entry_referrer: CLEAN_URL,
    });
  });

  it('strips login params from the stored initial person info', () => {
    const result = stripLoginParamsFromEvent(
      makeEvent({ properties: { $initial_person_info: { r: INVITE_URL, u: INVITE_URL } } }),
    );

    expect(result?.properties.$initial_person_info).toEqual({ r: CLEAN_URL, u: CLEAN_URL });
  });

  it('strips login params from $set and $set_once', () => {
    const result = stripLoginParamsFromEvent(
      makeEvent({
        event: '$identify',
        $set: { $current_url: INVITE_URL },
        $set_once: { $initial_current_url: INVITE_URL, $initial_referrer: INVITE_URL },
      }),
    );

    expect(result?.$set).toEqual({ $current_url: CLEAN_URL });
    expect(result?.$set_once).toEqual({ $initial_current_url: CLEAN_URL, $initial_referrer: CLEAN_URL });
  });

  it('keeps other query params and the hash', () => {
    const result = stripLoginParamsFromEvent(
      makeEvent({
        properties: { $current_url: 'https://os.pl.xyz/x?utm_source=email&loginToken=t&tab=deals#login' },
      }),
    );

    expect(result?.properties.$current_url).toBe('https://os.pl.xyz/x?utm_source=email&tab=deals#login');
  });

  it('leaves URLs without login params untouched', () => {
    const url = 'https://os.pl.xyz/x?q=a%20b';
    const result = stripLoginParamsFromEvent(makeEvent({ properties: { $current_url: url, $referrer: '$direct' } }));

    expect(result?.properties).toEqual({ $current_url: url, $referrer: '$direct' });
  });

  it('removes the digest link token t, keeping the hash (LAB-3264)', () => {
    const result = stripLoginParamsFromEvent(
      makeEvent({
        properties: {
          $current_url: 'https://os.pl.xyz/digest?t=v1.abc.sig&link_type=more&story=n1&choice=more#story-n1',
        },
      }),
    );

    expect(result?.properties.$current_url).toBe(
      'https://os.pl.xyz/digest?link_type=more&story=n1&choice=more#story-n1',
    );
  });

  it('leaves a URL alone when "t=" is only part of another param name', () => {
    const url = 'https://os.pl.xyz/x?format=a%20b&limit=5';
    const result = stripLoginParamsFromEvent(makeEvent({ properties: { $current_url: url } }));

    expect(result?.properties.$current_url).toBe(url);
  });

  it('keeps non-string values', () => {
    const time = new Date();
    const result = stripLoginParamsFromEvent(
      makeEvent({ properties: { count: 2, flag: true, empty: null, time, list: [INVITE_URL] } }),
    );

    expect(result?.properties).toEqual({ count: 2, flag: true, empty: null, time, list: [CLEAN_URL] });
  });
});

// The email stop pages carry the member's signed link token as `token`: activation emails (LAB-3506) and calendar
// emails (LAB-3751). Anyone holding it can stop or resume that member's emails.
describe('stripLoginParamsFromEvent: email link tokens', () => {
  const PAGES = [
    ['activation emails', 'https://os.pl.xyz/settings/email/stop?token=eyJ.sig&utm_source=email#top'],
    ['calendar emails', 'https://os.pl.xyz/settings/email/calendar-updates/stop?token=eyJ.sig&utm_source=email#top'],
  ];

  it.each(PAGES)('%s: removes token from every URL the $pageview sends', (_name, url) => {
    const clean = url.replace('token=eyJ.sig&', '');
    const result = stripLoginParamsFromEvent(
      makeEvent({
        properties: {
          $current_url: url,
          $referrer: url,
          $initial_referrer: url,
          $session_entry_url: url,
          $session_entry_referrer: url,
          $initial_person_info: { r: url, u: url },
        },
        $set_once: { $initial_current_url: url, $initial_referrer: url },
      }),
    );
    expect(JSON.stringify(result)).not.toContain('eyJ.sig');
    expect(result?.properties).toEqual({
      $current_url: clean,
      $referrer: clean,
      $initial_referrer: clean,
      $session_entry_url: clean,
      $session_entry_referrer: clean,
      $initial_person_info: { r: clean, u: clean },
    });
    expect(result?.$set_once).toEqual({ $initial_current_url: clean, $initial_referrer: clean });
  });

  it('keeps params that only end in "token"', () => {
    const url = 'https://os.pl.xyz/x?access_token_hint=1&mytoken=2';
    expect(stripLoginParamsFromEvent(makeEvent({ properties: { $current_url: url } }))?.properties.$current_url).toBe(
      url,
    );
  });
});

describe('stripLoginParamsFromUrl', () => {
  it('removes the link tokens and keeps the rest', () => {
    const { stripLoginParamsFromUrl } = jest.requireActual('@/utils/stripLoginParamsFromEvent');
    expect(stripLoginParamsFromUrl('https://os.pl.xyz/settings/email/stop?token=s&a=1#h')).toBe(
      'https://os.pl.xyz/settings/email/stop?a=1#h',
    );
    expect(stripLoginParamsFromUrl('https://os.pl.xyz/members')).toBe('https://os.pl.xyz/members');
  });
});

// A link token can also ride inside another param's value: the navbar Sign up sends a visitor on a stop or digest page
// to `/sign-up?returnTo=<that address, encoded>`, and the pageview of the sign-up page records it (LAB-3751 review r2).
describe('stripLoginParamsFromEvent: tokens inside param values', () => {
  const { stripLoginParamsFromUrl } = jest.requireActual('@/utils/stripLoginParamsFromEvent');
  const NESTED = [
    [
      'token',
      '/settings/email/calendar-updates/stop?token=SECRET&keep=1',
      '/settings/email/calendar-updates/stop?keep=1',
    ],
    ['t', '/digest?t=SECRET&keep=1', '/digest?keep=1'],
    ['loginToken', '/spotlight/acme?prefillEmail=a%40b.com&loginToken=SECRET&keep=1', '/spotlight/acme?keep=1'],
  ] as const;
  const returnToOf = (url: string) => new URL(url).searchParams.get('returnTo');

  it.each(NESTED)('%s, encoded once in returnTo: removed, the rest of the return address kept', (_n, inner, clean) => {
    const url = `https://os.pl.xyz/sign-up?returnTo=${encodeURIComponent(inner)}&utm=x#h`;
    const result = stripLoginParamsFromUrl(url);
    expect(result).not.toContain('SECRET');
    expect(returnToOf(result)).toBe(clean);
    expect(result).toMatch(/&utm=x#h$/);
  });

  it.each(NESTED)('%s, encoded twice: removed', (_n, inner, clean) => {
    const url = `https://os.pl.xyz/sign-up?returnTo=${encodeURIComponent(encodeURIComponent(inner))}`;
    const result = stripLoginParamsFromUrl(url);
    expect(result).not.toContain('SECRET');
    // Still encoded twice, as it came: the page that reads it decodes it the same number of times.
    expect(returnToOf(result)).toBe(encodeURIComponent(clean));
  });

  it.each(NESTED)('%s, in any URL-valued param (backlink, a full address): removed', (_n, inner, clean) => {
    const url = `https://os.pl.xyz/members?backlink=${encodeURIComponent(`https://os.pl.xyz${inner}`)}#login`;
    const result = stripLoginParamsFromUrl(url);
    expect(result).not.toContain('SECRET');
    expect(new URL(result).searchParams.get('backlink')).toBe(`https://os.pl.xyz${clean}`);
  });

  it('a top-level token and a nested one in the same address both go', () => {
    const url = `https://os.pl.xyz/x?token=TOP&returnTo=${encodeURIComponent('/digest?t=SECRET')}`;
    const result = stripLoginParamsFromUrl(url);
    expect(result).not.toMatch(/TOP|SECRET/);
    expect(returnToOf(result)).toBe('/digest');
  });

  it('the $pageview of the sign-up page: every URL property loses the nested token', () => {
    const url = `https://os.pl.xyz/sign-up?returnTo=${encodeURIComponent('/settings/email/stop?token=SECRET')}`;
    const result = stripLoginParamsFromEvent(
      makeEvent({ properties: { $current_url: url, $referrer: url, $initial_person_info: { u: url } } }),
    );
    expect(JSON.stringify(result)).not.toContain('SECRET');
  });

  it('leaves an address with nothing to strip byte for byte as it was (no re-encoding)', () => {
    const urls = [
      `https://os.pl.xyz/sign-up?returnTo=${encodeURIComponent('/members?search=a b&format=x&mytoken=2')}&q=a%20b+c`,
      'https://os.pl.xyz/sign-up?returnTo=%2Fmembers%3Fsearch%3Da%2Bb',
      'https://os.pl.xyz/events?note=50%25',
    ];
    urls.forEach((url) => expect(stripLoginParamsFromUrl(url)).toBe(url));
  });

  it('when a nested token goes, the other params keep their exact bytes', () => {
    const url = `https://os.pl.xyz/sign-up?q=a%20b+c&returnTo=${encodeURIComponent('/digest?t=SECRET')}&next=%2Fmembers%3Fx%3D1#h`;
    expect(stripLoginParamsFromUrl(url)).toBe(
      'https://os.pl.xyz/sign-up?q=a%20b+c&returnTo=%2Fdigest&next=%2Fmembers%3Fx%3D1#h',
    );
  });

  it('a broken escape in a value does not throw and keeps the value', () => {
    const url = 'https://os.pl.xyz/x?returnTo=%E0%A4%A&token=s';
    expect(stripLoginParamsFromUrl(url)).toBe('https://os.pl.xyz/x?returnTo=%E0%A4%A');
  });
});

// The strip works on a copy of the analytics event only: the address the app reads and navigates with keeps its
// returnTo, so a visitor still lands back on the page (and its token) after signing in or up.
describe('stripLoginParamsFromEvent never changes navigation', () => {
  const { buildLoginTarget } = jest.requireActual('@/components/core/login/utils/loginRedirect');
  const inner = '/settings/email/calendar-updates/stop?token=SECRET';
  const signUp = `/sign-up?returnTo=${encodeURIComponent(inner)}`;

  afterEach(() => window.history.replaceState(null, '', '/'));

  it('the real returnTo keeps its value while the event loses it', () => {
    window.history.replaceState(null, '', signUp);
    const event = makeEvent({ properties: { $current_url: window.location.href } });
    const sent = stripLoginParamsFromEvent(event);

    expect(JSON.stringify(sent)).not.toContain('SECRET');
    // What the sign-up wizard reads and router.replace()s to after sign-up.
    expect(new URLSearchParams(window.location.search).get('returnTo')).toBe(inner);
    expect(window.location.href).toContain('token%3DSECRET');
    // The event passed in is not changed (PostHog gets the copy).
    expect(event.properties.$current_url).toBe(window.location.href);
  });

  it('a normal returnTo goes through the login gate unchanged', () => {
    expect(buildLoginTarget({ pathname: '/members', search: '' }, { returnTo: '/digest?t=SECRET&tab=news' }).href).toBe(
      '/digest?t=SECRET&tab=news#login',
    );
    const plain = `https://os.pl.xyz/sign-up?returnTo=${encodeURIComponent('/members?search=ana')}`;
    expect(stripLoginParamsFromEvent(makeEvent({ properties: { $current_url: plain } }))?.properties.$current_url).toBe(
      plain,
    );
  });
});
