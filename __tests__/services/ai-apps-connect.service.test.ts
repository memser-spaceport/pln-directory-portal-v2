jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: jest.fn(),
}));

import { customFetch } from '@/utils/fetch-wrapper';
import { approveConnectSession } from '@/services/ai-apps/ai-apps.service';

describe('approveConnectSession', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends userCode in the JSON request body and returns approved status on 200', async () => {
    (customFetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'approved' }),
    });

    const result = await approveConnectSession('session-123', 'ABCD-EFGH');

    expect(customFetch).toHaveBeenCalledWith(
      expect.stringContaining('/connect/session-123/approve'),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userCode: 'ABCD-EFGH' }),
      }),
      true,
    );
    expect(result).toEqual({ status: 'approved' });
  });

  it('returns invalidCode with server message on HTTP 400', async () => {
    (customFetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ message: 'The confirmation code does not match.' }),
    });

    const result = await approveConnectSession('session-123', 'WRONG');

    expect(result).toEqual({
      status: 'invalidCode',
      message: 'The confirmation code does not match.',
    });
  });

  it('returns invalidCode with fallback message when HTTP 400 body has no message', async () => {
    (customFetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({}),
    });

    const result = await approveConnectSession('session-123', 'WRONG');

    expect(result).toEqual({
      status: 'invalidCode',
      message: 'The code does not match the one your agent showed.',
    });
  });

  it('returns denied status on HTTP 403', async () => {
    (customFetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden' }),
    });

    const result = await approveConnectSession('session-123', 'ABCD-EFGH');

    expect(result).toEqual({ status: 'denied' });
  });
});
