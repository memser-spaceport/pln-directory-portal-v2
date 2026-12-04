import { act, renderHook } from '@testing-library/react';

import { COPIED_MS, copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';

function setClipboard(writeText?: jest.Mock) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });
}

describe('useCopyToClipboard (LAB-3480)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    setClipboard(undefined);
  });

  it('goes copied for 2 s, and a new copy restarts the timer', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => expect(await result.current.copy('hello')).toBe('copied'));
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(result.current.state).toBe('copied');
    act(() => jest.advanceTimersByTime(1500));
    await act(async () => void (await result.current.copy('again')));
    act(() => jest.advanceTimersByTime(COPIED_MS - 1));
    expect(result.current.state).toBe('copied');
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.state).toBe('idle');
    expect(COPIED_MS).toBe(2000);
  });

  it.each([
    ['refuses the write', jest.fn().mockRejectedValue(new Error('denied'))],
    ['is missing', undefined],
  ])('goes failed for 2 s when the clipboard %s', async (_, writeText) => {
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => expect(await result.current.copy('hello')).toBe('failed'));
    expect(result.current.state).toBe('failed');
    act(() => jest.advanceTimersByTime(COPIED_MS));
    expect(result.current.state).toBe('idle');
  });

  it('keeps the newest feedback when an older write settles late', async () => {
    let refuseFirst: (e: Error) => void = () => {};
    setClipboard(
      jest
        .fn()
        .mockImplementationOnce(() => new Promise((_, reject) => (refuseFirst = reject)))
        .mockResolvedValueOnce(undefined),
    );
    const { result } = renderHook(() => useCopyToClipboard());
    let first: Promise<string> = Promise.resolve('');
    act(() => void (first = result.current.copy('old')));
    await act(async () => void (await result.current.copy('new')));
    await act(async () => {
      refuseFirst(new Error('late'));
      await first;
    });
    expect(result.current.state).toBe('copied');
  });

  it('clears the timer on unmount', async () => {
    setClipboard(jest.fn().mockResolvedValue(undefined));
    const { result, unmount } = renderHook(() => useCopyToClipboard());
    const setSpy = jest.spyOn(global, 'setTimeout');
    const clearSpy = jest.spyOn(global, 'clearTimeout');
    await act(async () => void (await result.current.copy('a')));
    const timer = setSpy.mock.results.find((_, i) => setSpy.mock.calls[i][1] === COPIED_MS)?.value;
    expect(timer).toBeDefined();
    unmount();
    expect(clearSpy).toHaveBeenCalledWith(timer);
    setSpy.mockRestore();
    clearSpy.mockRestore();
  });

  it('labels each state, without "!"', () => {
    expect(copyStateLabel('idle', 'Copy link', 'Link copied')).toBe('Copy link');
    expect(copyStateLabel('copied', 'Copy link', 'Link copied')).toBe('Link copied');
    expect(copyStateLabel('copied', 'Copy')).toBe('Copied');
    expect(copyStateLabel('failed', 'Copy link', 'Link copied')).toBe('Copy failed');
  });
});
