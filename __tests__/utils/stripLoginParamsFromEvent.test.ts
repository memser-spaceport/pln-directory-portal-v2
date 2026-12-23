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
