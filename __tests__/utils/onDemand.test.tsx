import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { onDemand } from '@/utils/onDemand';

/* LAB-3835: code that a page downloads only when it is needed. */

const Dialog = ({ name }: { name: string }) => <p>dialog for {name}</p>;

function setup(load: jest.Mock) {
  const part = onDemand<{ name: string }>(load);
  const Host = ({ open, onGiveUp }: { open: boolean; onGiveUp?: () => void }) =>
    part.useReady(open, onGiveUp) ? <part.Component name="Ada" /> : null;
  return { part, Host };
}

const settle = (ms = 0) => act(() => jest.advanceTimersByTimeAsync(ms));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('downloads nothing before it is needed, then shows the component with its props', async () => {
  const load = jest.fn().mockResolvedValue(Dialog);
  const { Host } = setup(load);
  const view = render(<Host open={false} />);
  await settle();
  expect(load).not.toHaveBeenCalled();

  view.rerender(<Host open />);
  await settle();
  expect(screen.getByText('dialog for Ada')).toBeInTheDocument();
});

it('keeps the press when the download fails, and tries again', async () => {
  const load = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(Dialog);
  const { Host } = setup(load);
  render(<Host open />);
  await settle();
  expect(screen.queryByText(/dialog/)).not.toBeInTheDocument();

  await settle(1000);
  expect(load).toHaveBeenCalledTimes(2);
  expect(screen.getByText('dialog for Ada')).toBeInTheDocument();
});

it('gives up once after the third failed try, and the next press starts again', async () => {
  const load = jest.fn().mockRejectedValue(new Error('gone'));
  const onGiveUp = jest.fn();
  const { Host } = setup(load);
  const view = render(<Host open onGiveUp={onGiveUp} />);
  await settle(3999);
  expect(load).toHaveBeenCalledTimes(2);
  expect(onGiveUp).not.toHaveBeenCalled();
  await settle(60_000);
  expect(load).toHaveBeenCalledTimes(3);
  expect(onGiveUp).toHaveBeenCalledTimes(1);

  load.mockResolvedValue(Dialog);
  view.rerender(<Host open={false} onGiveUp={onGiveUp} />);
  view.rerender(<Host open onGiveUp={onGiveUp} />);
  await settle();
  expect(screen.getByText('dialog for Ada')).toBeInTheDocument();
});

it('stops trying when it is not needed any more', async () => {
  const load = jest.fn().mockRejectedValue(new Error('offline'));
  const { Host } = setup(load);
  const view = render(<Host open />);
  await settle();
  view.rerender(<Host open={false} />);
  await settle(60_000);
  expect(load).toHaveBeenCalledTimes(1);
});

it('downloads once for an early preload and the press, and a failed preload does not block the press', async () => {
  const load = jest.fn().mockResolvedValue(Dialog);
  const first = setup(load);
  first.part.preload();
  first.part.preload();
  render(<first.Host open />);
  await settle();
  expect(load).toHaveBeenCalledTimes(1);

  const flaky = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(Dialog);
  const second = setup(flaky);
  second.part.preload();
  await settle();
  render(<second.Host open />);
  await settle();
  expect(flaky).toHaveBeenCalledTimes(2);
});
