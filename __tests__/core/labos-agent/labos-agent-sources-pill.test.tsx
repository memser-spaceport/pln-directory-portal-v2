import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import type { LabosAgentSourceRef, LabosAgentTurn as Turn } from '@/types/labos-agent.types';

const push = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// Markdown pulls in an ESM-only highlighter that Jest cannot parse.
jest.mock('@/components/common/Markdown', () => ({
  Markdown: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}));

import { LabosAgentTurn } from '@/components/core/labos-agent/LabosAgentTurn/LabosAgentTurn';

/**
 * LAB-3485: a finished answer shows its sources as one "N sources" pill; a press opens the full list in a popover. N is
 * always the number of rows in the list.
 */
const turn = (over: Partial<Turn> = {}): Turn => ({
  id: 't-1',
  message: 'What is new?',
  status: 'done',
  steps: [],
  content: 'An answer.',
  sources: [],
  sourceRefs: [],
  followUpQuestions: [],
  proposals: [],
  cards: {},
  drafts: [],
  draftCards: {},
  startedAt: 0,
  endedAt: 1000,
  ...over,
});

const textile: LabosAgentSourceRef = { type: 'team', title: 'Textile', externalUrl: 'https://www.textile.io' };
const story: LabosAgentSourceRef = { type: 'news', title: 'A story', directoryLink: '/?news=n-1' };

const onSourceClick = jest.fn();
const onSourcesOpen = jest.fn();
const onFollowUp = jest.fn();
const renderTurn = (over: Partial<Turn> = {}) =>
  render(
    <LabosAgentTurn
      turn={turn(over)}
      busy={false}
      onFollowUp={onFollowUp}
      onRetry={jest.fn()}
      onDecide={jest.fn()}
      onSourceClick={onSourceClick}
      onSourcesOpen={onSourcesOpen}
    />,
  );

const pill = () => screen.getByRole('button', { name: /^\d+ sources?$/ });
const openList = async () => {
  fireEvent.click(pill());
  return screen.findByRole('dialog');
};

describe('LAB-3485: the sources pill', () => {
  beforeEach(() => {
    push.mockReset();
    onSourceClick.mockReset();
    onSourcesOpen.mockReset();
    onFollowUp.mockReset();
  });

  it('counts the rows of the list: a web page that repeats a ref, or comes twice, counts once', async () => {
    renderTurn({
      sourceRefs: [textile, story],
      sources: ['https://textile.io/', 'https://example.com/a', 'https://example.com/a'],
    });
    expect(pill()).toHaveAccessibleName('3 sources');
    // The marks of the first 3 rows: the first letter of each title (the refs carry no picture).
    expect(pill().querySelector('[aria-hidden="true"]')).toHaveTextContent('TAe');

    const list = await openList();
    expect(within(list).getByRole('heading', { name: 'Sources' })).toBeInTheDocument();
    const rows = within(list).getAllByRole('link');
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.getAttribute('href'))).toEqual([
      'https://www.textile.io',
      '/?news=n-1',
      'https://example.com/a',
    ]);
    expect(onSourcesOpen).toHaveBeenCalledWith(3);
  });

  it('says "1 source" for one source', async () => {
    renderTurn({ sources: ['https://example.com/a'] });
    expect(pill()).toHaveAccessibleName('1 source');
    expect(within(await openList()).getAllByRole('link')).toHaveLength(1);
  });

  it('shows no pill and no list for an answer with no sources', () => {
    renderTurn({ followUpQuestions: ['What next?'] });
    expect(screen.queryByRole('button', { name: /sources?$/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Sources')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'What next?' })).toBeInTheDocument();
  });

  it('shows no pill while the answer streams', () => {
    const { rerender } = renderTurn({ status: 'working', sourceRefs: [story], sources: ['https://example.com/a'] });
    expect(screen.getByText('An answer.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sources?$/ })).not.toBeInTheDocument();

    rerender(
      <LabosAgentTurn
        turn={turn({ sourceRefs: [story], sources: ['https://example.com/a'] })}
        busy={false}
        onFollowUp={onFollowUp}
        onRetry={jest.fn()}
        onDecide={jest.fn()}
      />,
    );
    expect(pill()).toHaveAccessibleName('2 sources');
  });

  it('keeps the list closed until a press, and Esc or a press outside closes it', async () => {
    renderTurn({ sourceRefs: [story] });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('A story')).not.toBeInTheDocument();

    const list = await openList();
    expect(pill()).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(list, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await openList();
    fireEvent.pointerDown(document.body);
    fireEvent.mouseDown(document.body);
    fireEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('sends the open once for each open, with the number on the pill, and never on a close', async () => {
    renderTurn({ sourceRefs: [story, textile] });
    const list = await openList();
    expect(onSourcesOpen).toHaveBeenCalledTimes(1);
    expect(onSourcesOpen).toHaveBeenLastCalledWith(2);

    fireEvent.keyDown(list, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onSourcesOpen).toHaveBeenCalledTimes(1);

    await openList();
    expect(onSourcesOpen).toHaveBeenCalledTimes(2);
  });

  it('a row keeps its link: a web row opens a new tab, a LabOS row the router; both send the click with its position', async () => {
    renderTurn({ sourceRefs: [story], sources: ['https://example.com/a'] });
    const list = await openList();

    const web = within(list).getByText('example.com').closest('a') as HTMLAnchorElement;
    expect(web).toHaveAttribute('target', '_blank');
    expect(web.getAttribute('rel')).toEqual(expect.stringContaining('noopener'));
    expect(fireEvent.click(web, { button: 0 })).toBe(true);
    expect(onSourceClick).toHaveBeenLastCalledWith('web', 2);
    expect(push).not.toHaveBeenCalled();
    // A new tab keeps the list open, for the next source.
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const labos = within(list).getByText('A story').closest('a') as HTMLAnchorElement;
    expect(labos).not.toHaveAttribute('target');
    expect(fireEvent.click(labos, { button: 0 })).toBe(false);
    expect(push).toHaveBeenCalledWith('/?news=n-1');
    expect(onSourceClick).toHaveBeenLastCalledWith('labos', 1);
    // The page under the chat changes, so the list closes.
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('sits under the answer and its cards and above the follow-ups, and a press sends no message', async () => {
    renderTurn({
      sourceRefs: [story],
      followUpQuestions: ['What next?'],
      proposals: [
        {
          proposalId: 'ap_bio',
          tool: 'update_my_profile',
          title: 'Update your bio',
          targetType: 'member',
          changes: [{ field: 'bio', label: 'Bio', oldValue: 'Old', newValue: 'New' }],
        },
      ],
    });
    const followUp = screen.getByRole('button', { name: 'What next?' });
    const card = screen.getByText('Update your bio');
    expect(
      screen.getByText('An answer.').compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(card.compareDocumentPosition(pill()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(pill().compareDocumentPosition(followUp) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await openList();
    expect(onFollowUp).not.toHaveBeenCalled();
  });
});
