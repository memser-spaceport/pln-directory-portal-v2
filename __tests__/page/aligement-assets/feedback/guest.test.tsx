import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import FeedbackLayout from '@/app/alignment-asset/feedback/layout';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  useRouter: () => ({ push: mockPush }),
}));

const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: () => mockCookies(),
}));

const page = <div data-testid="feedback-page" />;

beforeEach(() => {
  process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD = 'true';
  jest.clearAllMocks();
});

describe('every feedback page', () => {
  it('is not found while the board flag is off', async () => {
    process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD = 'false';
    mockCookies.mockResolvedValue({ isLoggedIn: true });

    await expect(FeedbackLayout({ children: page })).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalled();
  });

  it('asks a signed-out visitor to sign in, and does not load the page', async () => {
    mockCookies.mockResolvedValue({ isLoggedIn: false });
    render(await FeedbackLayout({ children: page }));

    expect(screen.getByRole('heading', { name: /Sign in/ })).toBeInTheDocument();
    expect(screen.queryByTestId('feedback-page')).not.toBeInTheDocument();
  });

  it('opens the sign-in dialog from the prompt', async () => {
    mockCookies.mockResolvedValue({ isLoggedIn: false });
    render(await FeedbackLayout({ children: page }));

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(mockPush).toHaveBeenCalledWith(expect.stringMatching(/#login$/), { scroll: false });
  });

  it('shows the page to a signed-in member', async () => {
    mockCookies.mockResolvedValue({ isLoggedIn: true });
    render(await FeedbackLayout({ children: page }));

    expect(screen.getByTestId('feedback-page')).toBeInTheDocument();
  });
});
