import '@testing-library/jest-dom';
import { act, render, screen, waitFor } from '@testing-library/react';
import HuskyDiscover from '@/components/page/home/husky-discover';
import { getHuskyResponseBySlug } from '@/services/discovery.service';
import { loadHuskyAi } from '@/components/page/home/load-husky-ai';
import { toast } from '@/components/core/ToastContainer';
import { TOAST_MESSAGES } from '@/utils/constants';

const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockSearchParams = new URLSearchParams();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, prefetch: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => mockSearchParams,
}));

jest.mock('@/components/core/ToastContainer', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/services/discovery.service', () => ({
  getHuskyResponseBySlug: jest.fn(),
  incrementHuskyViewCount: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/analytics/husky.analytics', () => ({
  useHuskyAnalytics: () => ({ trackSharedBlog: jest.fn() }),
}));

// LAB-3589: the Husky chat module must not be part of HuskyDiscover's own graph. A static import would run this factory
// when the test file loads (before any const here exists, hence the flag on globalThis); the lazy loader is mocked
// below, so nothing else ever requires it.
jest.mock('@/components/core/husky/husky-ai', () => {
  Object.assign(globalThis, { huskyAiModuleEvaluated: true });
  return { __esModule: true, default: () => <div data-testid="husky-ai" /> };
});

const FakeHuskyAi = () => <div data-testid="husky-ai" />;
jest.mock('@/components/page/home/load-husky-ai', () => ({ loadHuskyAi: jest.fn() }));

jest.mock('@/components/core/page-loader', () => ({
  __esModule: true,
  default: () => <div data-testid="page-loader" />,
}));

const mockGetHuskyResponseBySlug = getHuskyResponseBySlug as jest.Mock;
const mockLoadHuskyAi = loadHuskyAi as jest.Mock;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)));

describe('HuskyDiscover shared-link handling', () => {
  const showModalMock = jest.fn();

  beforeAll(() => {
    // jsdom has no <dialog> implementation
    HTMLDialogElement.prototype.showModal = showModalMock;
    HTMLDialogElement.prototype.close = jest.fn();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadHuskyAi.mockResolvedValue(FakeHuskyAi);
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('opens the dialog without any toast for a valid shared link', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=live-slug');
    mockGetHuskyResponseBySlug.mockResolvedValue({ data: { question: 'Q', answer: 'A' } });

    render(<HuskyDiscover isLoggedIn={false} />);

    await waitFor(() => expect(showModalMock).toHaveBeenCalled());
    expect(await screen.findByTestId('husky-ai')).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('shows the expired-link message and strips the params for a stale slug', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=dead-slug');
    mockGetHuskyResponseBySlug.mockResolvedValue({ isError: true, status: 404, message: null });

    render(<HuskyDiscover isLoggedIn={false} />);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(TOAST_MESSAGES.HUSKY_SHARED_LINK_EXPIRED, {
        toastId: 'husky-discover',
      }),
    );
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(showModalMock).not.toHaveBeenCalled();
  });

  it('shows the retryable message on a network failure', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=some-slug');
    mockGetHuskyResponseBySlug.mockRejectedValue(new Error('network down'));

    render(<HuskyDiscover isLoggedIn={false} />);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(TOAST_MESSAGES.HUSKY_SHARED_LINK_FAILED, {
        toastId: 'husky-discover',
      }),
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('silently cleans the URL when showmodal=husky has no discoverid', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky');

    render(<HuskyDiscover isLoggedIn={false} />);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(mockGetHuskyResponseBySlug).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('HuskyDiscover loads the Husky code only for a shared answer (LAB-3589)', () => {
  const showModalMock = jest.fn();

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = showModalMock;
    HTMLDialogElement.prototype.close = jest.fn();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('is not part of the page code: the Husky chat module is never evaluated by importing HuskyDiscover', () => {
    expect(Reflect.get(globalThis, 'huskyAiModuleEvaluated')).toBeUndefined();
  });

  it.each([
    ['a plain visit to /', ''],
    ['another modal', 'showmodal=other'],
    ['showmodal=husky without discoverid', 'showmodal=husky'],
  ])('does not fetch the Husky code on %s', async (_name, query) => {
    mockSearchParams = new URLSearchParams(query);

    render(<HuskyDiscover isLoggedIn={false} />);
    await flush();

    expect(mockLoadHuskyAi).not.toHaveBeenCalled();
    expect(mockGetHuskyResponseBySlug).not.toHaveBeenCalled();
  });

  it('starts the code load together with the answer fetch', () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=live-slug');
    mockGetHuskyResponseBySlug.mockReturnValue(new Promise(() => {}));
    mockLoadHuskyAi.mockReturnValue(new Promise(() => {}));

    render(<HuskyDiscover isLoggedIn={false} />);

    expect(mockGetHuskyResponseBySlug).toHaveBeenCalledWith('live-slug', true);
    expect(mockLoadHuskyAi).toHaveBeenCalledTimes(1);
  });

  it('waits for the code when the answer comes first, keeping the loader up', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=live-slug');
    mockGetHuskyResponseBySlug.mockResolvedValue({ data: { question: 'Q', answer: 'A' } });
    const code = deferred<typeof FakeHuskyAi>();
    mockLoadHuskyAi.mockReturnValue(code.promise);

    render(<HuskyDiscover isLoggedIn={false} />);
    await flush();

    expect(showModalMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('page-loader')).toBeInTheDocument();

    await act(async () => code.resolve(FakeHuskyAi));

    await waitFor(() => expect(showModalMock).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('husky-ai')).toBeInTheDocument();
    expect(screen.queryByTestId('page-loader')).not.toBeInTheDocument();
  });

  it('waits for the answer when the code comes first', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=live-slug');
    const answer = deferred<{ data: { question: string; answer: string } }>();
    mockGetHuskyResponseBySlug.mockReturnValue(answer.promise);
    mockLoadHuskyAi.mockResolvedValue(FakeHuskyAi);

    render(<HuskyDiscover isLoggedIn={false} />);
    await flush();

    expect(showModalMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId('husky-ai')).not.toBeInTheDocument();

    await act(async () => answer.resolve({ data: { question: 'Q', answer: 'A' } }));

    await waitFor(() => expect(showModalMock).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('husky-ai')).toBeInTheDocument();
  });

  it('leaves no unhandled rejection when the code fails and the link has expired', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=dead-slug');
    mockGetHuskyResponseBySlug.mockResolvedValue({ isError: true, status: 404, message: null });
    mockLoadHuskyAi.mockRejectedValue(new Error('ChunkLoadError'));
    const unhandled = jest.fn();
    process.on('unhandledRejection', unhandled);

    try {
      render(<HuskyDiscover isLoggedIn={false} />);
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(TOAST_MESSAGES.HUSKY_SHARED_LINK_EXPIRED, {
          toastId: 'husky-discover',
        }),
      );
      // Node reports an unhandled rejection after the microtask queue drains; give it a few macrotasks.
      for (let i = 0; i < 5; i++) await flush();

      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('opens a Discover card answer only once the Husky code is in', async () => {
    mockSearchParams = new URLSearchParams('');
    const code = deferred<typeof FakeHuskyAi>();
    mockLoadHuskyAi.mockReturnValue(code.promise);

    render(<HuskyDiscover isLoggedIn={false} />);
    act(() => {
      document.dispatchEvent(
        new CustomEvent('open-husky-discover', { detail: { slug: 'card-slug', question: 'Q', answer: 'A' } }),
      );
    });
    await flush();

    expect(mockLoadHuskyAi).toHaveBeenCalledTimes(1);
    expect(showModalMock).not.toHaveBeenCalled();

    await act(async () => code.resolve(FakeHuskyAi));

    await waitFor(() => expect(showModalMock).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('husky-ai')).toBeInTheDocument();
  });

  it('shows the retryable message when the code fails to load', async () => {
    mockSearchParams = new URLSearchParams('showmodal=husky&discoverid=live-slug');
    mockGetHuskyResponseBySlug.mockResolvedValue({ data: { question: 'Q', answer: 'A' } });
    mockLoadHuskyAi.mockRejectedValue(new Error('ChunkLoadError'));

    render(<HuskyDiscover isLoggedIn={false} />);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(TOAST_MESSAGES.HUSKY_SHARED_LINK_FAILED, {
        toastId: 'husky-discover',
      }),
    );
    expect(showModalMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId('page-loader')).not.toBeInTheDocument();
  });
});
