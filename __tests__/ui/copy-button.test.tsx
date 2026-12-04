import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { CopyButton } from '@/components/ui/CopyButton';
import { COPIED_MS } from '@/hooks/useCopyToClipboard';

function setClipboard(writeText?: jest.Mock) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });
}

async function press(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
}

describe('CopyButton (LAB-3480)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    setClipboard(undefined);
  });

  it('icon only: swaps the icon to a tick, says "Copied" in the name and tooltip, then returns after 2 s', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    const onCopy = jest.fn();
    setClipboard(writeText);
    const { container } = render(<CopyButton text="hello" onCopy={onCopy} />);
    const before = container.querySelector('button svg')?.innerHTML;

    await press('Copy');
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(onCopy).toHaveBeenCalledTimes(1);
    const button = screen.getByRole('button', { name: 'Copied' });
    expect(button).toHaveAttribute('title', 'Copied');
    expect(container.querySelector('button svg')?.innerHTML).not.toBe(before);
    expect(document.querySelector('[data-copy-status]')).toHaveTextContent('Copied');

    act(() => jest.advanceTimersByTime(COPIED_MS));
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveAttribute('title', 'Copy');
    expect(container.querySelector('button svg')?.innerHTML).toBe(before);
    expect(document.querySelector('[data-copy-status]')).toHaveTextContent('');
  });

  it('icon and text: the icon becomes a tick and the text says the copied label', async () => {
    setClipboard(jest.fn().mockResolvedValue(undefined));
    const { container } = render(<CopyButton text="a@b.c" label="Copy email" copiedLabel="Email copied" />);
    expect(screen.getByRole('button', { name: 'Copy email' })).not.toHaveAttribute('title');
    await press('Copy email');
    expect(screen.getByRole('button', { name: 'Email copied' })).not.toHaveAttribute('title');
    expect(container.querySelectorAll('button svg')).toHaveLength(1);
    expect(container.querySelector('button polyline')).not.toBeNull();
  });

  it('text only (icon={null}): only the text changes, no tick appears', async () => {
    setClipboard(jest.fn().mockResolvedValue(undefined));
    const { container } = render(<CopyButton text="x" label="Copy invite link" icon={null} />);
    expect(container.querySelector('button svg')).toBeNull();

    await press('Copy invite link');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(container.querySelector('button svg')).toBeNull();
  });

  it('a refused copy says "Copy failed" and does not call onCopy', async () => {
    setClipboard(jest.fn().mockRejectedValue(new Error('denied')));
    const onCopy = jest.fn();
    render(<CopyButton text="x" label="Copy" onCopy={onCopy} />);

    await press('Copy');
    expect(screen.getByRole('button', { name: 'Copy failed' })).toBeInTheDocument();
    expect(document.querySelector('[data-copy-status]')).toHaveTextContent('Copy failed');
    expect(onCopy).not.toHaveBeenCalled();
  });
});
