/**
 * LAB-3400: "Request time" opens a dialog with one required message. A successful send closes it, toasts, and
 * the button becomes "Time requested". A failed send toasts the error and keeps the dialog open.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';

import { RequestTimeSection } from '@/components/page/member-details/OfficeHoursDetails/components/RequestTimeSection';

const mockMutate = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();
jest.mock('@/services/access-control/hooks/useOfficeHoursAccess', () => ({
  useOfficeHoursAccess: () => ({ canRequestDemand: true, isLoading: false }),
}));
jest.mock('@/services/intro-requests/hooks/useIntroRequestEligibility', () => ({
  useIntroRequestEligibility: () => ({ canRequest: false, isResolved: true }),
}));
jest.mock('@/services/time-requests/hooks/useCreateTimeRequest', () => ({
  useCreateTimeRequest: () => ({ mutate: mockMutate, isPending: false }),
}));
jest.mock('@/components/core/ToastContainer', () => ({
  toast: { success: (m: string) => mockToastSuccess(m), error: (m: string) => mockToastError(m) },
}));

const member = { id: 'm1', name: 'Maya Chen', officeHours: null } as unknown as IMember;
const visitor = { uid: 'viewer-uid' } as IUserInfo;

async function openAndType(text: string) {
  render(<RequestTimeSection member={member} userInfo={visitor} />);
  fireEvent.click(screen.getByRole('button', { name: /Request time/ }));
  const field = await screen.findByPlaceholderText('The topic, why Maya, and roughly when suits you');
  fireEvent.change(field, { target: { value: text } });
}

describe('RequestTimeSection send', () => {
  beforeEach(() => {
    mockMutate.mockReset();
    mockToastSuccess.mockReset();
    mockToastError.mockReset();
  });

  it('opens the dialog with the title and description', async () => {
    render(<RequestTimeSection member={member} userInfo={visitor} />);
    fireEvent.click(screen.getByRole('button', { name: /Request time/ }));

    expect(await screen.findByText('Request time with Maya Chen')).toBeInTheDocument();
    expect(screen.getByText(/Maya hasn't set up office hours. We'll email Maya your note/)).toBeInTheDocument();
    expect(screen.getByText('What would you like to talk about?')).toBeInTheDocument();
  });

  it('keeps Send request disabled while the message is blank', async () => {
    await openAndType('   ');

    expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
  });

  it('sends the trimmed message, toasts, and shows Time requested', async () => {
    mockMutate.mockImplementation((_vars, options) => options.onSuccess({ uid: 'tr1' }));
    await openAndType('  A quick chat about storage  ');
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    expect(await screen.findByText('Time requested')).toBeInTheDocument();
    expect(mockMutate.mock.calls[0][0]).toEqual({ targetMemberUid: 'm1', message: 'A quick chat about storage' });
    expect(mockToastSuccess).toHaveBeenCalledWith("Request sent. We emailed Maya — they'll reply to you directly.");
    expect(screen.getByText("We emailed Maya your request. They'll reply to you directly.")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Request time/ })).not.toBeInTheDocument();
  });

  it('toasts the error and keeps the dialog open when the send fails', async () => {
    mockMutate.mockImplementation((_vars, options) => options.onError(new Error('Member not found')));
    await openAndType('A quick chat');
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('Member not found'));
    expect(screen.getByText('Request time with Maya Chen')).toBeInTheDocument();
    expect(screen.getByDisplayValue('A quick chat')).toBeInTheDocument();
    expect(screen.queryByText('Time requested')).not.toBeInTheDocument();
  });
});
