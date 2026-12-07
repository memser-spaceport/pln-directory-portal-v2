import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import BoardPage from '@/app/alignment-asset/feedback/page';
import ItemPage from '@/app/alignment-asset/feedback/[id]/page';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  notFound: jest.fn(),
  useRouter: () => ({ push: mockPush }),
}));

const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: () => mockCookies(),
}));

jest.mock('@/components/page/aligement-assets/feedback/feedback-page', () => ({
  __esModule: true,
  default: () => <div data-testid="board" />,
}));
jest.mock('@/components/page/aligement-assets/feedback/item-detail-container', () => ({
  __esModule: true,
  default: () => <div data-testid="item" />,
}));

const itemParams = { params: Promise.resolve({ id: 'item-1' }) };

beforeEach(() => {
  process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD = 'true';
  mockPush.mockClear();
});

describe('a signed-out visitor', () => {
  beforeEach(() => mockCookies.mockResolvedValue({ isLoggedIn: false }));

  it('is asked to sign in on the board, and the board does not load', async () => {
    render(await BoardPage());

    expect(screen.getByRole('heading', { name: /Sign in/ })).toBeInTheDocument();
    expect(screen.queryByTestId('board')).not.toBeInTheDocument();
  });

  it('is asked to sign in on an item page, and the item does not load', async () => {
    render(await ItemPage(itemParams));

    expect(screen.getByRole('heading', { name: /Sign in/ })).toBeInTheDocument();
    expect(screen.queryByTestId('item')).not.toBeInTheDocument();
  });

  it('opens the sign-in dialog from the prompt', async () => {
    render(await BoardPage());

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(mockPush).toHaveBeenCalledWith(expect.stringMatching(/#login$/), { scroll: false });
  });
});

describe('a signed-in member', () => {
  beforeEach(() => mockCookies.mockResolvedValue({ isLoggedIn: true }));

  it('sees the board', async () => {
    render(await BoardPage());
    expect(screen.getByTestId('board')).toBeInTheDocument();
  });

  it('sees the item', async () => {
    render(await ItemPage(itemParams));
    expect(screen.getByTestId('item')).toBeInTheDocument();
  });
});
