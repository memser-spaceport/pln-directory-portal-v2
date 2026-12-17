import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { NewsDetailModal } from '@/components/page/home/TeamNews/components/NewsDetailModal';
import { useCurrentUserStore } from '@/services/auth/store';
import type { ITeamNewsItem, TeamNewsEventType } from '@/types/team-news.types';

const mockRouterPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: (...a: unknown[]) => mockRouterPush(...a), replace: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/home',
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/utils/formatTimeAgo', () => ({
  formatTimeAgo: () => '2d ago',
}));

const makeItem = (overrides: Partial<ITeamNewsItem> = {}): ITeamNewsItem => ({
  uid: 'story-1',
  teamUid: 'team-1',
  teamName: 'Lattice Compute',
  teamLogoUrl: null,
  eventType: 'ANNOUNCEMENT' as TeamNewsEventType,
  eventDate: '2026-07-01T00:00:00.000Z',
  title: 'Lattice Compute doubles headcount',
  summary: 'Six new roles opened across protocol engineering.',
  sourceUrl: 'https://example.com/story',
  sourceDomain: 'example.com',
  tags: [],
  focusAreas: [],
  subFocusAreas: [],
  createdAt: '2026-07-01T00:00:00.000Z',
  discussion: { count: 0, latestTopicUrl: null },
  upvoteCount: 4,
  viewerHasUpvoted: false,
  ...overrides,
});

describe('NewsDetailModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCurrentUserStore.setState({ currentUser: { uid: 'user-1' }, isHydrated: true });
  });
  afterEach(() => {
    useCurrentUserStore.setState({ currentUser: null, isHydrated: false });
  });

  it('renders dialog semantics labelled by the story title', () => {
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
    const dialog = screen.getByRole('dialog', { name: 'Lattice Compute doubles headcount' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('renders team header, meta, content, disclaimer, source link, and footer actions', () => {
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    expect(screen.getByRole('link', { name: 'Lattice Compute' })).toHaveAttribute('href', '/teams/team-1');
    expect(screen.getByText('2d ago')).toBeInTheDocument();
    expect(screen.getByText(/Six new roles opened/)).toBeInTheDocument();
    expect(screen.getByText(/written by AI from the linked sources/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'example.com' })).toHaveAttribute('href', 'https://example.com/story');
    expect(screen.getByRole('button', { name: 'Like (4)' })).toBeInTheDocument();
  });

  it('renders footer actions in Share then Like order with no Discuss affordance', () => {
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    const share = screen.getByRole('button', { name: /^Share / });
    const like = screen.getByRole('button', { name: 'Like (4)' });
    // Share precedes Like in DOM order (both right-aligned via the footer).
    expect(share.compareDocumentPosition(like) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText('Discuss')).not.toBeInTheDocument();
  });

  it('renders sanitized contentHtml paragraphs instead of the summary when present', () => {
    const item = makeItem({
      contentHtml: '<p>First paragraph with <strong>bold</strong>.</p><p>Second paragraph.</p>',
    });
    render(<NewsDetailModal item={item} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    expect(screen.getByText(/First paragraph with/)).toBeInTheDocument();
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.getByText('Second paragraph.')).toBeInTheDocument();
    // The plain summary is superseded by the rich body.
    expect(screen.queryByText(/Six new roles opened/)).not.toBeInTheDocument();
  });

  it('strips scripts, event handlers, and unsafe hrefs from contentHtml', () => {
    const item = makeItem({
      contentHtml:
        '<p>Safe text<script>window.pwned = true;</script></p>' +
        '<p><img src="x" onerror="window.pwned = true" />after img</p>' +
        '<p><a href="javascript:alert(1)">bad link</a> <a href="https://example.com/ok">good link</a></p>',
    });
    render(<NewsDetailModal item={item} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    expect(screen.getByText(/Safe text/)).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img[onerror]')).toBeNull();
    expect(screen.getByText('bad link')).not.toHaveAttribute('href');
    const goodLink = screen.getByRole('link', { name: 'good link' });
    expect(goodLink).toHaveAttribute('href', 'https://example.com/ok');
    expect(goodLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect((window as unknown as { pwned?: boolean }).pwned).toBeUndefined();
  });

  it('falls back to the plain summary when contentHtml is absent (not-yet-re-enriched item)', () => {
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
    expect(screen.getByText(/Six new roles opened/)).toBeInTheDocument();
  });

  it('hides the SOURCE section and the AI disclaimer together when no valid source exists', () => {
    const item = makeItem({ sourceUrl: 'not a url', sourceDomain: '', sourceUrls: undefined });
    render(<NewsDetailModal item={item} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    expect(screen.queryByText(/written by AI/)).not.toBeInTheDocument();
    expect(screen.queryByText('Source')).not.toBeInTheDocument();
  });

  it('shows Posted by team disclaimer for team-posted news', () => {
    render(
      <NewsDetailModal
        item={makeItem({ isTeamPosted: true, contentHtml: '<p>We shipped today.</p>' })}
        onClose={jest.fn()}
        onUpvoteToggle={jest.fn()}
      />,
    );

    expect(screen.getByText(/Posted by Lattice Compute/)).toBeInTheDocument();
    expect(screen.queryByText(/written by AI/)).not.toBeInTheDocument();
  });

  // body is the page's scroll container, so the lock hides overflow there and
  // leaves html alone (a gutter or lock on html would add a second strip).
  it('locks page (body) scroll while open and restores the previous value on unmount', () => {
    const { body, documentElement: root } = document;
    body.style.overflow = 'auto';
    const { unmount } = render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
    expect(body.style.overflow).toBe('hidden');
    expect(root.style.overflow).toBe('');
    unmount();
    expect(body.style.overflow).toBe('auto');
    body.style.overflow = '';
  });

  it('moves focus to the close button on open', () => {
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('restores focus to the feed root fallback when the originating row is gone', () => {
    const feedRoot = document.createElement('div');
    feedRoot.setAttribute('data-news-feed-root', '');
    feedRoot.tabIndex = -1;
    document.body.appendChild(feedRoot);

    const onClose = jest.fn();
    render(<NewsDetailModal item={makeItem()} onClose={onClose} onUpvoteToggle={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(feedRoot).toHaveFocus();
    feedRoot.remove();
  });

  it('Escape closes the share popover first and the modal only on the next press', () => {
    const onClose = jest.fn();
    render(<NewsDetailModal item={makeItem()} onClose={onClose} onUpvoteToggle={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /^Share / }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // While the popover is open the modal's own Escape closer is detached —
    // one keypress must never dismiss both layers.
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('routes anonymous Likes to #login with the news deep link, without toggling', () => {
    useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
    const onUpvoteToggle = jest.fn();
    render(
      <NewsDetailModal
        item={makeItem()}
        onClose={jest.fn()}
        onUpvoteToggle={onUpvoteToggle}
        // What /home passes: the ?news= param is written with raw replaceState,
        // so the sign-in round-trip has to name the story explicitly.
        loginHref="/home?news=story-1#login"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Like (4)' }));

    expect(mockRouterPush).toHaveBeenCalledWith('/home?news=story-1#login', { scroll: false });
    expect(onUpvoteToggle).not.toHaveBeenCalled();
  });

  it('gates guests on the current URL when no loginHref is given (team profile)', () => {
    useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Like (4)' }));

    // jsdom's location is "/" — the point is that it stays on the page the
    // reader was on rather than teleporting them to the feed.
    expect(mockRouterPush).toHaveBeenCalledWith('/#login', { scroll: false });
  });

  it('forwards signed-in Likes to onUpvoteToggle with the item', () => {
    const item = makeItem();
    const onUpvoteToggle = jest.fn();
    render(<NewsDetailModal item={item} onClose={jest.fn()} onUpvoteToggle={onUpvoteToggle} />);

    fireEvent.click(screen.getByRole('button', { name: 'Like (4)' }));

    expect(onUpvoteToggle).toHaveBeenCalledWith(item);
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  describe('header image (LAB-3134)', () => {
    const IMAGE = 'https://cdn.example.com/lattice.jpg';
    // The modal's only <img> with no team logo URL is the story image.
    const storyImage = () => screen.getByRole('dialog').querySelector('img');

    it('shows the story image under the headline, above the body, when the new Home asks for it', () => {
      render(
        <NewsDetailModal
          item={makeItem({ imageUrl: IMAGE })}
          onClose={jest.fn()}
          onUpvoteToggle={jest.fn()}
          showImage
        />,
      );

      const img = storyImage() as HTMLImageElement;
      expect(img).toHaveAttribute('src', IMAGE);
      expect(img).toHaveAttribute('alt', '');
      expect(img).toHaveAttribute('loading', 'lazy');
      const hero = img.parentElement as HTMLElement;
      expect(hero).toHaveClass('hero');
      expect(hero.previousElementSibling).toBe(
        screen.getByRole('heading', { name: 'Lattice Compute doubles headcount' }),
      );
      expect(hero.nextElementSibling).toHaveTextContent('Six new roles opened across protocol engineering.');
    });

    it('stays text-only by default: the old Home and the profiles share this modal', () => {
      render(<NewsDetailModal item={makeItem({ imageUrl: IMAGE })} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
      expect(storyImage()).not.toBeInTheDocument();
    });

    it('draws nothing for a story without an image', () => {
      render(
        <NewsDetailModal
          item={makeItem({ imageUrl: null })}
          onClose={jest.fn()}
          onUpvoteToggle={jest.fn()}
          showImage
        />,
      );
      expect(storyImage()).not.toBeInTheDocument();
    });
  });
});

jest.mock('@/services/member-signals/member-signals.service', () => ({
  ...jest.requireActual('@/services/member-signals/member-signals.service'),
  recordMemberSignal: jest.fn(),
}));
const mockRecordSignal = require('@/services/member-signals/member-signals.service').recordMemberSignal as jest.Mock;

describe('NewsDetailModal member signals (LAB-3267)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCurrentUserStore.setState({ currentUser: { uid: 'user-1' }, isHydrated: true });
  });
  afterEach(() => {
    useCurrentUserStore.setState({ currentUser: null, isHydrated: false });
  });

  it('opening a story records one view of the news item', () => {
    const { rerender } = render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
    rerender(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);

    expect(mockRecordSignal).toHaveBeenCalledTimes(1);
    expect(mockRecordSignal).toHaveBeenCalledWith({ action: 'view', entityType: 'news-item', entityId: 'story-1' });
  });

  it('a source link click sends the same view, which the backend keeps to one a day', () => {
    render(<NewsDetailModal item={makeItem()} onClose={jest.fn()} onUpvoteToggle={jest.fn()} />);
    mockRecordSignal.mockClear();

    fireEvent.click(screen.getByRole('link', { name: 'example.com' }));

    expect(mockRecordSignal).toHaveBeenCalledWith({ action: 'view', entityType: 'news-item', entityId: 'story-1' });
  });
});
