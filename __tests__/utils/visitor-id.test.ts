import Cookies from 'js-cookie';
import { VISITOR_ID_COOKIE, getVisitorId } from '@/utils/visitor-id';

// LAB-3554: the first-party cookie that tells one signed-out visitor from another.

const ID = '3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23';
const setUuid = (value: unknown) => Object.defineProperty(global.crypto, 'randomUUID', { value, configurable: true });

/** A browser that blocks cookies: reads work, writes are dropped without an error (LAB-3572). */
function blockCookieWrites() {
  const native = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
  Object.defineProperty(document, 'cookie', {
    get: () => native.get!.call(document),
    set: () => {},
    configurable: true,
  });
  return () => {
    delete (document as { cookie?: string }).cookie;
  };
}

beforeEach(() => {
  Cookies.remove(VISITOR_ID_COOKIE, { path: '/' });
});

describe('getVisitorId', () => {
  it('creates a UUID cookie on first use and returns the same id afterwards', () => {
    const randomUUID = jest.fn(() => ID);
    setUuid(randomUUID);

    expect(getVisitorId()).toBe(ID);
    expect(Cookies.get(VISITOR_ID_COOKIE)).toBe(ID);
    expect(getVisitorId()).toBe(ID);
    expect(randomUUID).toHaveBeenCalledTimes(1);
  });

  it('keeps a valid id that is already stored', () => {
    setUuid(() => 'ffffffff-ffff-4fff-8fff-ffffffffffff');
    Cookies.set(VISITOR_ID_COOKIE, ID, { path: '/' });

    expect(getVisitorId()).toBe(ID);
  });

  it('replaces a stored value that is not a UUID', () => {
    setUuid(() => ID);
    Cookies.set(VISITOR_ID_COOKIE, 'not-a-uuid', { path: '/' });

    expect(getVisitorId()).toBe(ID);
  });

  it('returns undefined when the browser cannot make a UUID', () => {
    setUuid(undefined);

    expect(getVisitorId()).toBeUndefined();
  });

  it('returns undefined when the browser drops the cookie write, so each load does not make a new visitor', () => {
    const randomUUID = jest.fn(() => ID);
    setUuid(randomUUID);
    const restore = blockCookieWrites();
    try {
      expect(getVisitorId()).toBeUndefined();
      expect(getVisitorId()).toBeUndefined();
      expect(randomUUID).toHaveBeenCalledTimes(2);
    } finally {
      restore();
    }
    // Once cookies work again, the next call stores and returns an id.
    expect(getVisitorId()).toBe(ID);
    expect(Cookies.get(VISITOR_ID_COOKIE)).toBe(ID);
  });
});
