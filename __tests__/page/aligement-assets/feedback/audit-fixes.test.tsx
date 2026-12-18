import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import FeedbackForm from '@/components/page/aligement-assets/feedback/feedback-form';
import RoadmapBoard from '@/components/page/aligement-assets/feedback/roadmap-board';
import { Modal } from '@/components/common/Modal/Modal';
import { item, openDialogsInJsdom } from './__fixtures__/feedback.fixtures';

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

openDialogsInJsdom();

describe('tabs are associated with their panels', () => {
  function mockViewport(narrow: boolean) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: narrow,
        media: query,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        // framer-motion's reduced-motion check (the form's PillSwitch) listens the legacy way.
        addListener: jest.fn(),
        removeListener: jest.fn(),
      })),
    });
  }

  it('points each Roadmap tab at the panel it controls', () => {
    mockViewport(true);
    render(
      <RoadmapBoard
        roadmap={{ under_review: [item()], todo: [], in_progress: [], completed: [] }}
        isAdmin={false}
        onVote={jest.fn()}
        onMove={jest.fn()}
      />,
    );

    const tab = screen.getByRole('tab', { selected: true });
    const panelId = tab.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();

    const panel = document.getElementById(panelId as string);
    expect(panel).toHaveAttribute('role', 'tabpanel');
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
  });

  it('does not claim tabpanel semantics when all four columns are visible', () => {
    mockViewport(false);
    render(
      <RoadmapBoard
        roadmap={{ under_review: [item()], todo: [], in_progress: [], completed: [] }}
        isAdmin={false}
        onVote={jest.fn()}
        onMove={jest.fn()}
      />,
    );
    expect(screen.queryAllByRole('tabpanel')).toHaveLength(0);
  });
});

describe('modal is a modal', () => {
  it('locks page scroll while open and restores it on close', () => {
    const { unmount } = render(<FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('returns focus to whatever opened it', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { unmount } = render(<FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />);
    expect(opener).not.toHaveFocus();

    unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });
});

/**
 * The form locks page scroll through the shared counted body lock, so it can
 * close before or after a lockScroll Modal and the page scrolls again only after
 * the last one closes.
 */
describe('feedback form scroll lock, mixed with a lockScroll Modal', () => {
  const Pair = ({ form, modal }: { form: boolean; modal: boolean }) => (
    <>
      {form && <FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />}
      <Modal isOpen={modal} lockScroll>
        <p>other dialog</p>
      </Modal>
    </>
  );

  beforeEach(() => {
    document.body.style.overflow = 'auto';
    // An earlier block swaps in a matchMedia without addListener; Modal's
    // framer-motion reads reduced motion through it.
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      })),
    });
  });

  afterEach(() => {
    document.body.removeAttribute('style');
  });

  it('form opens first and closes first: the page stays locked until the Modal closes', () => {
    const { rerender } = render(<Pair form modal={false} />);
    rerender(<Pair form modal />);
    rerender(<Pair form={false} modal />);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<Pair form={false} modal={false} />);
    expect(document.body.style.overflow).toBe('auto');
  });

  it('Modal opens first and closes first: the page stays locked until the form closes', () => {
    const { rerender } = render(<Pair form={false} modal />);
    rerender(<Pair form modal />);
    rerender(<Pair form modal={false} />);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<Pair form={false} modal={false} />);
    expect(document.body.style.overflow).toBe('auto');
  });
});
