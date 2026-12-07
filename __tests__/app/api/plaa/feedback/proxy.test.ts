/** @jest-environment node */
import { NextRequest } from 'next/server';
import { DELETE, GET, PATCH, POST, PUT } from '@/app/api/plaa/feedback/[...path]/route';

const UPSTREAM = 'https://plaa.test';

function makeRequest(url: string, init: RequestInit = {}) {
  return new NextRequest(new Request(url, init));
}

function context(path: string[]) {
  return { params: Promise.resolve({ path }) };
}

const AUTH = { authorization: 'Bearer member-token' };

beforeEach(() => {
  process.env.PLAA_API_URL = UPSTREAM;
  process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD = 'true';
  global.fetch = jest.fn();
});

afterEach(() => jest.resetAllMocks());

function upstreamReplies(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  (global.fetch as jest.Mock).mockResolvedValue(
    new Response(body === null ? null : JSON.stringify(body), {
      status: init.status ?? 200,
      headers: init.headers,
    }),
  );
}

function fetchCall() {
  return (global.fetch as jest.Mock).mock.calls[0];
}

describe('the feature flag', () => {
  it.each([undefined, '', 'false'])('404s with the board flag %p, before calling upstream', async (flag) => {
    if (flag === undefined) delete process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD;
    else process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD = flag;

    const response = await GET(
      makeRequest(`http://portal/api/plaa/feedback/items`, { headers: AUTH }),
      context(['items']),
    );

    expect(response.status).toBe(404);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('auth and configuration', () => {
  it('401s without an Authorization header, before calling upstream', async () => {
    const response = await GET(makeRequest(`http://portal/api/plaa/feedback/items`), context(['items']));
    expect(response.status).toBe(401);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('sends board calls to PLAA_API_URL', async () => {
    upstreamReplies({ items: [] });

    await GET(makeRequest('http://portal/api/plaa/feedback/items', { headers: AUTH }), context(['items']));
    expect(fetchCall()[0]).toBe(`${UPSTREAM}/api/v1/feedback/items`);
  });

  it('500s when neither upstream is configured', async () => {
    delete process.env.PLAA_API_URL;
    const response = await GET(
      makeRequest('http://portal/api/plaa/feedback/items', { headers: AUTH }),
      context(['items']),
    );
    expect(response.status).toBe(500);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('forwards the caller’s token and never a server secret', async () => {
    upstreamReplies({ items: [] });
    await GET(makeRequest('http://portal/api/plaa/feedback/items', { headers: AUTH }), context(['items']));

    const [, init] = fetchCall();
    expect(init.headers.Authorization).toBe('Bearer member-token');
  });
});

describe('responses pass through unchanged', () => {
  it('returns 404 for a private item', async () => {
    upstreamReplies({ error: 'Feedback item not found' }, { status: 404 });
    const response = await GET(
      makeRequest('http://portal/api/plaa/feedback/items/abc', { headers: AUTH }),
      context(['items', 'abc']),
    );
    expect(response.status).toBe(404);
  });

  it.each([
    [409, "You've used all 5 of your upvotes. Remove one to vote for this instead."],
    [403, 'This is available to PL Alignment Asset members only'],
    [422, 'Screenshot 2 is larger than 5 MB'],
    [429, "You've posted a lot of comments in the last hour. Try again later."],
  ])('passes a %i through with the message the member needs', async (status, message) => {
    upstreamReplies({ message, statusCode: status }, { status });
    const response = await PUT(
      makeRequest('http://portal/api/plaa/feedback/items/abc/vote', { method: 'PUT', headers: AUTH }),
      context(['items', 'abc', 'vote']),
    );
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ message });
  });

  it('replaces a 4xx message that is not meant for members with a plain one', async () => {
    upstreamReplies({ message: 'Problem validating token. Please try again later.', statusCode: 400 }, { status: 400 });
    const response = await PUT(
      makeRequest('http://portal/api/plaa/feedback/items/abc/vote', { method: 'PUT', headers: AUTH }),
      context(['items', 'abc', 'vote']),
    );
    expect(response.status).toBe(400);
    expect(JSON.stringify(await response.json())).not.toMatch(/validating token/);
  });

  it.each([500, 503])('hides the details of a %i from the browser', async (status) => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    upstreamReplies({ message: 'relation "feedback_vote" does not exist', stack: 'at Prisma...' }, { status });
    const response = await PUT(
      makeRequest('http://portal/api/plaa/feedback/items/abc/vote', { method: 'PUT', headers: AUTH }),
      context(['items', 'abc', 'vote']),
    );
    expect(response.status).toBe(502);
    const body = JSON.stringify(await response.json());
    expect(body).not.toMatch(/relation|Prisma/);
  });

  it('keeps Retry-After on a 429 so the UI can say when to come back', async () => {
    upstreamReplies({ error: 'limit' }, { status: 429, headers: { 'Retry-After': '3600' } });
    const response = await POST(
      makeRequest('http://portal/api/plaa/feedback/items', { method: 'POST', headers: AUTH }),
      context(['items']),
    );
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('3600');
  });

  it('handles a 204 with no body', async () => {
    upstreamReplies(null, { status: 204 });
    const response = await DELETE(
      makeRequest('http://portal/api/plaa/feedback/comments/c1', { method: 'DELETE', headers: AUTH }),
      context(['comments', 'c1']),
    );
    expect(response.status).toBe(204);
  });
});

describe('viewer-specific responses are never shared', () => {
  it.each([['me'], ['triage'], ['items']])('marks /%s private and no-store', async (segment) => {
    upstreamReplies({ ok: true });
    const response = await GET(
      makeRequest(`http://portal/api/plaa/feedback/${segment}`, { headers: AUTH }),
      context([segment]),
    );
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('asks fetch not to cache the upstream read', async () => {
    upstreamReplies({ ok: true });
    await GET(makeRequest('http://portal/api/plaa/feedback/me', { headers: AUTH }), context(['me']));
    expect(fetchCall()[1].cache).toBe('no-store');
  });
});

describe('multipart passes through', () => {
  it('keeps the browser’s Content-Type boundary and the body bytes', async () => {
    upstreamReplies({ id: 'new' }, { status: 201 });
    const boundary = 'multipart/form-data; boundary=----abc123';

    await POST(
      makeRequest('http://portal/api/plaa/feedback/items', {
        method: 'POST',
        headers: { ...AUTH, 'content-type': boundary },
        body: 'payload-bytes',
      }),
      context(['items']),
    );

    const [, init] = fetchCall();
    expect(init.headers['Content-Type']).toBe(boundary);
    expect(Buffer.from(init.body).toString()).toBe('payload-bytes');
  });
});

describe('path and query handling', () => {
  it('forwards an edit as a PATCH, with its body', async () => {
    upstreamReplies({ id: 'i1' });
    await PATCH(
      makeRequest('http://portal/api/plaa/feedback/items/i1', {
        method: 'PATCH',
        headers: { ...AUTH, 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'A better title', importance: null }),
      }),
      context(['items', 'i1']),
    );
    const [url, init] = fetchCall();
    expect(url).toBe(`${UPSTREAM}/api/v1/feedback/items/i1`);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(new TextDecoder().decode(init.body))).toEqual({ title: 'A better title', importance: null });
  });

  it('sends no body with a read, and sends the body of a write', async () => {
    upstreamReplies({ items: [] });
    await GET(makeRequest('http://portal/api/plaa/feedback/items', { headers: AUTH }), context(['items']));
    expect(fetchCall()[1].body).toBeUndefined();

    (global.fetch as jest.Mock).mockClear();
    upstreamReplies({ id: 'c1' });
    await POST(
      makeRequest('http://portal/api/plaa/feedback/items/i1/comments', {
        method: 'POST',
        headers: { ...AUTH, 'content-type': 'application/json' },
        body: JSON.stringify({ body: 'A comment.' }),
      }),
      context(['items', 'i1', 'comments']),
    );
    expect(new TextDecoder().decode(fetchCall()[1].body)).toBe(JSON.stringify({ body: 'A comment.' }));
  });

  it('builds the upstream path from the catch-all segments', async () => {
    upstreamReplies({ items: [] });
    await GET(
      makeRequest('http://portal/api/plaa/feedback/items/abc/comments', { headers: AUTH }),
      context(['items', 'abc', 'comments']),
    );
    expect(fetchCall()[0]).toBe(`${UPSTREAM}/api/v1/feedback/items/abc/comments`);
  });

  it('forwards only the documented query params', async () => {
    upstreamReplies({ items: [] });
    await GET(
      makeRequest('http://portal/api/plaa/feedback/items?sort=new&type=bug&evil=1', { headers: AUTH }),
      context(['items']),
    );
    const url = fetchCall()[0] as string;
    expect(url).toContain('sort=new');
    expect(url).toContain('type=bug');
    expect(url).not.toContain('evil');
  });

  it('rejects a path segment that tries to escape the feedback namespace', async () => {
    const response = await GET(
      makeRequest('http://portal/api/plaa/feedback/items', { headers: AUTH }),
      context(['..', 'admin']),
    );
    expect(response.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('never puts a member identifier in the upstream URL', async () => {
    upstreamReplies({ is_admin: false });
    await GET(makeRequest('http://portal/api/plaa/feedback/me', { headers: AUTH }), context(['me']));
    const url = fetchCall()[0] as string;
    expect(url).not.toMatch(/@/);
    expect(url).not.toContain('member-token');
  });
});
