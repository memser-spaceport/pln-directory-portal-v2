import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import FeedbackPage from '@/components/page/aligement-assets/feedback/feedback-page';
import IdeasList from '@/components/page/aligement-assets/feedback/ideas-list';
import ItemDetail from '@/components/page/aligement-assets/feedback/item-detail';
import RoadmapBoard from '@/components/page/aligement-assets/feedback/roadmap-board';
import { emptyRoadmap, item } from './__fixtures__/feedback.fixtures';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  usePathname: () => '/alignment-asset/feedback',
  useSearchParams: () => new URLSearchParams('tab=triage'),
}));
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const mockAnalytics = {
  onBoardViewed: jest.fn(),
  onStatusChanged: jest.fn(),
  onVoted: jest.fn(),
  onUnvoted: jest.fn(),
};
jest.mock('@/analytics/plaa-feedback.analytics', () => ({
  usePlaaFeedbackAnalytics: () => mockAnalytics,
}));

const mockChangeStatus = jest.fn();
const mockVote = jest.fn();
jest.mock('@/services/plaa/feedback/useFeedback', () => {
  const { item: fixture, emptyRoadmap: roadmap } = jest.requireActual('./__fixtures__/feedback.fixtures');
  const idle = () => ({ mutate: jest.fn(), isPending: false, variables: undefined, error: null });
  const triaged = { data: { items: [fixture({ id: 'card-9', status: 'under_review' })] }, isLoading: false };
  return {
    useFeedbackMe: () => ({ data: { is_admin: true, vote_budget: { limit: 5, used: 0, remaining: 5 } } }),
    useFeedbackList: () => ({ data: { items: [] }, isLoading: false, isError: false, refetch: jest.fn() }),
    useFeedbackRoadmap: () => ({ data: roadmap, isLoading: false, isError: false, refetch: jest.fn() }),
    useFeedbackTriage: () => ({ ...triaged, isError: false, refetch: jest.fn() }),
    useVote: () => ({ mutate: mockVote, isPending: false }),
    useCreateFeedback: idle,
    useChangeStatus: () => ({ mutate: mockChangeStatus, isPending: false }),
    useRetryLinear: idle,
    useAdminUpdate: idle,
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })),
  });
});

describe('a vote that is still being saved', () => {
  const card = item({ id: 'card-1', title: 'Pending card' });

  it('locks its button in the ideas list', () => {
    render(<IdeasList items={[card]} onVote={jest.fn()} votesRemaining={5} pendingVoteId="card-1" emptyMessage="" />);
    expect(screen.getByTestId('fb-vote-card-1')).toBeDisabled();
  });

  it('locks its button on the roadmap', () => {
    render(
      <RoadmapBoard
        roadmap={{ ...emptyRoadmap, under_review: [card] }}
        isAdmin={false}
        onVote={jest.fn()}
        onMove={jest.fn()}
        votesRemaining={5}
        pendingVoteId="card-1"
      />,
    );
    expect(screen.getByTestId('fb-vote-card-1')).toBeDisabled();
  });

  it('locks its button on the item page', () => {
    render(
      <ItemDetail
        item={card}
        comments={[]}
        isAdmin={false}
        votePending
        onVote={jest.fn()}
        onComment={jest.fn()}
        onDeleteComment={jest.fn()}
        onHideComment={jest.fn()}
        onMove={jest.fn()}
        onRetryLinear={jest.fn()}
        onAdminUpdate={jest.fn()}
      />,
    );
    expect(screen.getByTestId('fb-vote-card-1')).toBeDisabled();
  });

  it('leaves the other buttons free', () => {
    render(
      <IdeasList
        items={[card, item({ id: 'card-2', title: 'Other card' })]}
        onVote={jest.fn()}
        votesRemaining={5}
        pendingVoteId="card-1"
        emptyMessage=""
      />,
    );
    expect(screen.getByTestId('fb-vote-card-2')).toBeEnabled();
  });
});

describe('a comment that is being posted', () => {
  function renderComposer(onComment: jest.Mock) {
    render(
      <ItemDetail
        item={item()}
        comments={[]}
        isAdmin={false}
        currentMemberUid="member-1"
        onVote={jest.fn()}
        onComment={onComment}
        onDeleteComment={jest.fn()}
        onHideComment={jest.fn()}
        onMove={jest.fn()}
        onRetryLinear={jest.fn()}
        onAdminUpdate={jest.fn()}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText('Add a comment'), { target: { value: 'Keep this text.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));
  }

  it('keeps its text until the post succeeds', () => {
    const onComment = jest.fn();
    renderComposer(onComment);

    expect(onComment).toHaveBeenCalledWith('Keep this text.', expect.any(Function));
    expect(screen.getByPlaceholderText('Add a comment')).toHaveValue('Keep this text.');
  });

  it('clears its text once the post succeeds', () => {
    const onComment = jest.fn((_body: string, onPosted: () => void) => onPosted());
    renderComposer(onComment);

    expect(screen.getByPlaceholderText('Add a comment')).toHaveValue('');
  });
});

describe('board analytics', () => {
  function moveFromTriage() {
    render(<FeedbackPage />);
    fireEvent.click(screen.getByTestId('fb-triage-card-9-moveto'));
    fireEvent.click(screen.getByTestId('fb-triage-card-9-moveto-todo'));
    fireEvent.click(screen.getByTestId('fb-triage-card-9-moveto-confirm'));
  }

  it('records a status move from the Triage tab with the status it came from', () => {
    mockChangeStatus.mockImplementation((_variables, options?: { onSuccess?: () => void }) => options?.onSuccess?.());
    moveFromTriage();

    expect(mockAnalytics.onStatusChanged).toHaveBeenCalledWith('under_review', 'todo', false);
  });

  it('does not record a status move that was not saved', () => {
    mockChangeStatus.mockImplementation(() => undefined);
    moveFromTriage();

    expect(mockChangeStatus).toHaveBeenCalled();
    expect(mockAnalytics.onStatusChanged).not.toHaveBeenCalled();
  });
});
