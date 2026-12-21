/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { proxyForumRequest } from '@/services/forum/forum-nodebb.server';

jest.mock('server-only', () => ({}));
jest.mock('next/headers', () => ({ cookies: jest.fn(async () => ({ get: () => undefined })) }));
jest.mock('@/services/auth.service', () => ({ renewAccessToken: jest.fn() }));

const segments = ['api', 'v3', 'topics'];
const post = (headers: Record<string, string>) =>
  new NextRequest('https://os.pl.xyz/api/forum/nodebb/api/v3/topics', { method: 'POST', headers });

describe('proxyForumRequest write origin check', () => {
  it('rejects a write with no Origin', async () => {
    expect((await proxyForumRequest(post({}), segments)).status).toBe(403);
  });

  it('rejects a write from another origin', async () => {
    expect((await proxyForumRequest(post({ origin: 'https://app.pl.xyz', host: 'os.pl.xyz' }), segments)).status).toBe(403);
  });

  it('lets a same-origin write reach the session check', async () => {
    expect((await proxyForumRequest(post({ origin: 'https://os.pl.xyz', host: 'os.pl.xyz' }), segments)).status).toBe(401);
  });
});
