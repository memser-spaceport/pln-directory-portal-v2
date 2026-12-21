import { customFetch, getUserCredentialsInfo } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';
import { useReportAnalyticsEvent } from '@/services/demo-day/hooks/useReportAnalyticsEvent';
import { useReportAnalyticsEventsBatch } from '@/services/demo-day/hooks/useReportAnalyticsEventsBatch';

jest.mock('@tanstack/react-query', () => ({
  useMutation: ({ mutationFn }: { mutationFn: (...args: any[]) => any }) => ({
    mutateAsync: mutationFn,
  }),
}));

jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: jest.fn(),
  getUserCredentialsInfo: jest.fn(),
}));

jest.mock('@/utils/third-party.helper', () => ({
  hasSession: jest.fn(),
}));

describe('Demo Day analytics hooks optional auth header', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.DIRECTORY_API_URL = 'https://api.example.test/v1';
    (customFetch as jest.Mock).mockResolvedValue({ ok: true });
  });

  it('attaches Authorization Bearer header on single-event track for signed-in users', async () => {
    (hasSession as jest.Mock).mockReturnValue(true);
    (getUserCredentialsInfo as jest.Mock).mockResolvedValue({ newAuthToken: 'jwt-token-123' });
    const { mutateAsync } = useReportAnalyticsEvent();

    await mutateAsync({
      name: 'demo-day-viewed',
      distinctId: 'member-1',
      properties: {},
    });

    expect(customFetch).toHaveBeenCalledWith(
      'https://api.example.test/v1/analytics/track',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer jwt-token-123',
        },
      }),
      false,
    );
  });

  it('omits Authorization header on single-event track for guests without calling getUserCredentialsInfo', async () => {
    (hasSession as jest.Mock).mockReturnValue(false);
    const { mutateAsync } = useReportAnalyticsEvent();

    await mutateAsync({
      name: 'demo-day-viewed',
      distinctId: 'anon-1',
      properties: {},
    });

    expect(getUserCredentialsInfo).not.toHaveBeenCalled();
    expect(customFetch).toHaveBeenCalledWith(
      'https://api.example.test/v1/analytics/track',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }),
      false,
    );
  });

  it('attaches Authorization Bearer header on batch track for signed-in users', async () => {
    (hasSession as jest.Mock).mockReturnValue(true);
    (getUserCredentialsInfo as jest.Mock).mockResolvedValue({ newAuthToken: 'refreshed-jwt' });
    const { mutateAsync } = useReportAnalyticsEventsBatch();

    await mutateAsync({
      events: [{ name: 'demo-day-viewed', distinctId: 'member-1', properties: {} }],
    });

    expect(customFetch).toHaveBeenCalledWith(
      'https://api.example.test/v1/analytics/batch',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer refreshed-jwt',
        },
      }),
      false,
    );
  });

  it('omits Authorization header on batch track for guests without triggering sign-out', async () => {
    (hasSession as jest.Mock).mockReturnValue(false);
    const { mutateAsync } = useReportAnalyticsEventsBatch();

    await mutateAsync({
      events: [{ name: 'demo-day-viewed', distinctId: 'anon-1', properties: {} }],
    });

    expect(getUserCredentialsInfo).not.toHaveBeenCalled();
    expect(customFetch).toHaveBeenCalledWith(
      'https://api.example.test/v1/analytics/batch',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }),
      false,
    );
  });
});
