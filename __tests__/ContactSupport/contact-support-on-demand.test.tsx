import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { ContactSupportOnDemand } from '@/components/ContactSupport/ContactSupportOnDemand';
import { useContactSupportStore } from '@/services/contact-support/store';

/* LAB-3835: every page mounts this gate; the dialog's code comes with the first open. */

let mockLoaded = 0;
jest.mock('@/components/ContactSupport/ContactSupport', () => {
  mockLoaded += 1;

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

it('loads the dialog on the first open, and leaves it mounted after a close so that it can animate out', async () => {
  const { openModal, closeModal } = useContactSupportStore.getState().actions;
  render(<ContactSupportOnDemand userInfo={{ name: 'Ada' } as never} />);
  await act(async () => undefined);
  expect(mockLoaded).toBe(0);

  act(() => openModal());
  expect(await screen.findByText('support for Ada: open')).toBeInTheDocument();
  act(() => closeModal());
  expect(screen.getByText('support for Ada: closed')).toBeInTheDocument();
});
