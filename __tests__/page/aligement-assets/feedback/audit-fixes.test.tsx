import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import FeedbackForm from '@/components/page/aligement-assets/feedback/feedback-form';
import RoadmapBoard from '@/components/page/aligement-assets/feedback/roadmap-board';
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
