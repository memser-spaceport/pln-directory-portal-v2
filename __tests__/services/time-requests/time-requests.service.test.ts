import { createTimeRequest } from '@/services/time-requests/time-requests.service';

const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));

function response(status: number, body: unknown) {
  return { ok: status < 400, status, json: () => Promise.resolve(body) };
}

describe('createTimeRequest (LAB-3400)', () => {
  beforeEach(() => mockCustomFetch.mockReset());

  it('posts the target and message to /v1/time-requests with the user token', async () => {
    mockCustomFetch.mockResolvedValue(response(201, { uid: 'tr1' }));

    await expect(createTimeRequest({ targetMemberUid: 'm1', message: 'Hi' })).resolves.toEqual({ uid: 'tr1' });

    const [url, options, withToken] = mockCustomFetch.mock.calls[0];
    expect(url).toMatch(/\/v1\/time-requests$/);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ targetMemberUid: 'm1', message: 'Hi' });
    expect(withToken).toBe(true);
  });

  it('throws the server message on a failed send', async () => {
    mockCustomFetch.mockResolvedValue(response(409, { message: 'This member has office hours.' }));

    await expect(createTimeRequest({ targetMemberUid: 'm1', message: 'Hi' })).rejects.toThrow(
      'This member has office hours.',
    );
  });

  it('throws the fallback message when the body has none', async () => {
    mockCustomFetch.mockResolvedValue({ ok: false, status: 500, json: () => Promise.reject(new Error('no body')) });

    await expect(createTimeRequest({ targetMemberUid: 'm1', message: 'Hi' })).rejects.toThrow(
      'The request could not be sent. Try again.',
    );
  });
});
