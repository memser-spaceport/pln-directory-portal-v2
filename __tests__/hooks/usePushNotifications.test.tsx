import { act, renderHook, waitFor } from '@testing-library/react';

/* LAB-3835: the socket's code is downloaded for a signed-in member only, and nothing is lost while it loads. */

const mockSocket = { on: jest.fn(), io: { on: jest.fn() }, emit: jest.fn(), connect: jest.fn(), disconnect: jest.fn() };
const mockIo = jest.fn((..._args: unknown[]) => mockSocket);
let mockLoaded = 0;
let mockGone = false;
jest.mock('socket.io-client', () => {
  mockLoaded += 1;
  if (mockGone) throw new Error('offline');
  return { io: mockIo };
});

process.env.DIRECTORY_API_URL = 'http://api.test';

const { usePushNotifications } = require('@/hooks/usePushNotifications');

const flush = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))));

beforeEach(() => jest.clearAllMocks());

// First: the module registry keeps the download for the tests after it.
it('downloads nothing for a signed-out visitor', async () => {
  const { result } = renderHook(() => usePushNotifications({ token: undefined, enabled: false }));
  act(() => result.current.markAsRead('n0'));
  await flush();
  expect(mockLoaded).toBe(0);
  expect(mockIo).not.toHaveBeenCalled();
});

// Before the first download that works, for the same reason.
it('tries again at the next health check when the download failed, and keeps the marks', async () => {
  jest.useFakeTimers();
  mockGone = true;
  const { result, unmount } = renderHook(() =>
    usePushNotifications({ token: 't1', enabled: true, healthCheckInterval: 1000 }),
  );
  act(() => result.current.markAsRead('n1'));
  await act(() => jest.advanceTimersByTimeAsync(10));
  expect(mockLoaded).toBe(1);
  expect(mockIo).not.toHaveBeenCalled();

  mockGone = false;
  await act(() => jest.advanceTimersByTimeAsync(1000));
  expect(mockIo).toHaveBeenCalledTimes(1);
  expect(mockSocket.emit.mock.calls).toEqual([['notification:markRead', { id: 'n1' }]]);
  unmount();
  jest.useRealTimers();
});

it('opens one connection when a health check comes while the code is still on its way', async () => {
  jest.useFakeTimers();
  const { unmount } = renderHook(() => usePushNotifications({ token: 't1', enabled: true, healthCheckInterval: 1000 }));
  // Not awaited, so the first download has not ended when the check starts another.
  act(() => void jest.advanceTimersByTime(1000));
  await act(() => jest.advanceTimersByTimeAsync(10));
  expect(mockIo).toHaveBeenCalledTimes(1);
  unmount();
  jest.useRealTimers();
});

it('connects a member with the token, and sends the marks made before the connection', async () => {
  const { result, unmount } = renderHook(() => usePushNotifications({ token: 't1', enabled: true }));
  act(() => {
    result.current.markAsRead('n1');
    result.current.markAllAsRead();
  });
  await waitFor(() => expect(mockIo).toHaveBeenCalledTimes(1));
  expect(mockIo.mock.calls[0]).toEqual([
    'http://api.test/notifications',
    expect.objectContaining({ auth: { token: 't1' } }),
  ]);
  expect(mockSocket.emit.mock.calls).toEqual([['notification:markRead', { id: 'n1' }], ['notification:markAllRead']]);

  act(() => result.current.markAsRead('n2'));
  expect(mockSocket.emit).toHaveBeenLastCalledWith('notification:markRead', { id: 'n2' });
  unmount();
  expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
});

it('does not connect when the member leaves before the download ends', async () => {
  const { unmount } = renderHook(() => usePushNotifications({ token: 't1', enabled: true }));
  unmount();
  await flush();
  expect(mockIo).not.toHaveBeenCalled();
});

it('a new token gets one new connection, and marks for the old one are not sent on it', async () => {
  const { result, rerender } = renderHook(({ token }) => usePushNotifications({ token, enabled: true }), {
    initialProps: { token: 't1' },
  });
  act(() => result.current.markAsRead('old'));
  rerender({ token: 't2' });
  await flush();
  expect(mockIo).toHaveBeenCalledTimes(1);
  expect(mockIo.mock.calls[0][1]).toMatchObject({ auth: { token: 't2' } });
  expect(mockSocket.emit).not.toHaveBeenCalled();
});
