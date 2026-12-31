import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Signup } from '@/components/core/navbar/components/Signup/Signup';
import MemberRegisterDialog from '@/components/core/register/member-register-dialog';
import { EVENTS } from '@/utils/constants';

/* LAB-3835: the register form and the sign-up wizard are downloaded when their dialog opens. */

let mockGone = false;
let mockQuery = '';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(mockQuery),
  usePathname: () => '/members',
}));
const mockToastError = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: (text: string) => mockToastError(text) } }));
jest.mock('@/analytics/auth.analytics', () => ({ useAuthAnalytics: () => ({ onSignUpBtnClicked: jest.fn() }) }));
jest.mock('@/components/page/member-info/register-form', () => {
  if (mockGone) throw new Error('chunk is gone');
  return {
    __esModule: true,
    default: ({ onCloseForm }: { onCloseForm: () => void }) => <button onClick={onCloseForm}>register form</button>,
  };
});
jest.mock('@/components/page/sign-up/components/SignupWizard', () => {
  if (mockGone) throw new Error('chunk is gone');
  return { SignupWizard: () => <p>sign-up wizard</p> };
});

const MESSAGE = 'This did not load. Refresh the page to try again.';
const settle = (ms = 0) => act(() => jest.advanceTimersByTimeAsync(ms));
const openRegister = () => act(() => void document.dispatchEvent(new CustomEvent(EVENTS.OPEN_MEMBER_REGISTER_DIALOG)));

beforeEach(() => {
  jest.useFakeTimers();
  mockToastError.mockClear();
  // jsdom has no dialog methods.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => jest.useRealTimers());

// In each pair the failure comes first: a download that worked stays for the rest of the file.
it('register: closes the empty dialog and says so when the form cannot be loaded', async () => {
  mockGone = true;
  const { container } = render(<MemberRegisterDialog />);
  openRegister();
  expect(container.querySelector('dialog')).toHaveAttribute('open');
  await settle(5000);
  expect(container.querySelector('dialog')).not.toHaveAttribute('open');
  expect(mockToastError.mock.calls).toEqual([[MESSAGE]]);
});

it('register: Escape while the form loads ends the wait, with no message later', async () => {
  mockGone = true;
  const { container } = render(<MemberRegisterDialog />);
  openRegister();
  await settle(500);
  // What the browser does on Escape: it closes the dialog itself and sends `close`.
  const dialog = container.querySelector('dialog')!;
  dialog.open = false;
  fireEvent(dialog, new Event('close'));
  await settle(10_000);
  expect(mockToastError).not.toHaveBeenCalled();
});

it('register: shows the form in its open dialog, and the form can close it', async () => {
  mockGone = false;
  const { container } = render(<MemberRegisterDialog />);
  openRegister();
  await settle();
  expect(container.querySelector('dialog')).toHaveAttribute('open');
  fireEvent.click(screen.getByRole('button', { name: 'register form' }));
  expect(container.querySelector('dialog')).not.toHaveAttribute('open');
});

it('sign-up link: says so when the wizard cannot be loaded, and opens it when it can', async () => {
  mockQuery = 'dialog=signup';
  mockGone = true;
  const first = render(<Signup />);
  // The page drops the parameter once it is read.
  mockQuery = '';
  first.rerender(<Signup />);
  await settle(5000);
  expect(mockToastError.mock.calls).toEqual([[MESSAGE]]);
  first.unmount();

  mockGone = false;
  mockQuery = 'dialog=signup';
  render(<Signup />);
  await settle();
  expect(screen.getByText('sign-up wizard')).toBeInTheDocument();
});
