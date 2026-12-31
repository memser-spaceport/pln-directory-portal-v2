import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { ContactSupportOnDemand, useContactSupportButton } from '@/components/ContactSupport/ContactSupportOnDemand';
import { useContactSupportStore } from '@/services/contact-support/store';

/* LAB-3835: every page mounts this gate; the dialog's code comes with the first open. */

let mockLoaded = 0;
let mockGone = false;
const mockToastError = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: (text: string) => mockToastError(text) } }));
jest.mock('@/components/ContactSupport/ContactSupport', () => {
  mockLoaded += 1;
  if (mockGone) throw new Error('chunk is gone');

  const { useContactSupportStore: store } = require('@/services/contact-support/store');
  return {
    ContactSupport: ({ userInfo }: { userInfo?: { name: string } }) => (
      <p>
        support for {userInfo?.name}: {store((s: { open: boolean }) => s.open) ? 'open' : 'closed'}
      </p>
    ),
  };
});
jest.mock('@/components/ui/RichTextEditor/RichTextEditor', () => ({ __esModule: true, default: () => null }));

function HelpButton() {
  const { openModal } = useContactSupportStore((state) => state.actions);
  return (
    <button {...useContactSupportButton()} onClick={() => openModal()}>
      Help
    </button>
  );
}

// The failing tests come first: a download that worked stays for the rest of the file.
it('after three failed tries closes, does what a close does, and says that it did not load', async () => {
  jest.useFakeTimers();
  mockGone = true;
  const onCancel = jest.fn();
  render(
    <>
      <HelpButton />
      <ContactSupportOnDemand />
    </>,
  );
  const button = screen.getByRole('button', { name: 'Help' });
  expect(button).not.toHaveAttribute('aria-busy');

  act(() => useContactSupportStore.getState().actions.openModal({ onCancel } as never));
  expect(button).toHaveAttribute('aria-busy', 'true');
  await act(() => jest.advanceTimersByTimeAsync(3500));
  expect(mockToastError).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTimeAsync(60_000));

  expect(mockLoaded).toBe(3);
  expect(mockToastError.mock.calls).toEqual([['This did not load. Refresh the page to try again.']]);
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(useContactSupportStore.getState().open).toBe(false);
  expect(button).not.toHaveAttribute('aria-busy');
  jest.useRealTimers();
});

it.each([
  ['pointer', fireEvent.pointerEnter],
  ['focus', fireEvent.focus],
  ['touch', fireEvent.touchStart],
])('starts the download when the %s reaches the button, and stays silent if that fails', async (_name, reach) => {
  mockGone = true;
  mockLoaded = 0;
  mockToastError.mockClear();
  render(<HelpButton />);
  reach(screen.getByRole('button', { name: 'Help' }));
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));
  expect(mockLoaded).toBe(1);
  expect(mockToastError).not.toHaveBeenCalled();
});

it('loads the dialog on the first open, and leaves it mounted after a close so that it can animate out', async () => {
  mockGone = false;
  mockLoaded = 0;
  const { openModal, closeModal } = useContactSupportStore.getState().actions;
  render(
    <>
      <HelpButton />
      <ContactSupportOnDemand userInfo={{ name: 'Ada' } as never} />
    </>,
  );
  await act(async () => undefined);
  expect(mockLoaded).toBe(0);

  act(() => openModal());
  expect(screen.getByRole('button', { name: 'Help' })).toHaveAttribute('aria-busy', 'true');
  expect(await screen.findByText('support for Ada: open')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Help' })).not.toHaveAttribute('aria-busy');
  act(() => closeModal());
  expect(screen.getByText('support for Ada: closed')).toBeInTheDocument();
});
