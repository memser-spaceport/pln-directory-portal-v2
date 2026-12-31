/** @jest-environment node */
import { decode, sign } from 'jsonwebtoken';

import { readTokenPayload } from '@/utils/readTokenPayload';

/* LAB-3835: the browser reads a token's end date without the jsonwebtoken library. */

it.each([
  ['plain', { exp: 2_000_000_000, uid: 'm1' }],
  ['non-Latin letters', { exp: 1, name: 'Zoë Łukasz 東京 🚀' }],
  ['characters that base64url writes as - and _', { a: '???>>>~~~ÿÿÿ' }],
])('reads the same payload as jsonwebtoken: %s', (_, payload) => {
  const token = sign(payload, 'test-only', { noTimestamp: true });
  expect(readTokenPayload(token)).toEqual(decode(token));
  expect(readTokenPayload(token)).toEqual(payload);
});

it.each([['', 'abc', 'a.b.c', undefined, null]])('gives null for something that is not a token', (...values) => {
  for (const value of values) expect(readTokenPayload(value as string)).toBeNull();
});
