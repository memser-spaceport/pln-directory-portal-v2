import { act, fireEvent, render, screen } from '@testing-library/react';

import { FocusAreaDialog } from '@/components/page/home/FocusAreaSection/components/FocusAreaDialog';
import { FocusAreaSection } from '@/components/page/home/FocusAreaSection';
import { HOME } from '@/utils/constants';

jest.mock('embla-carousel-react', () => ({ __esModule: true, default: () => [jest.fn(), undefined] }));
jest.mock('@/hooks/use-prev-next-buttons', () => ({ usePrevNextButtons: () => ({}) }));
jest.mock('@/analytics/home.analytics', () => ({
  useHomeAnalytics: () => ({ onFocusAreaTeamsClicked: jest.fn(), onFocusAreaProjectsClicked: jest.fn() }),
}));
jest.mock('@/components/page/home/FocusAreaSection/components/FocusAreaHeader', () => ({
  FocusAreaHeader: () => null,
}));
jest.mock('@/components/page/home/FocusAreaSection/components/FocusAreaCard', () => ({
  FocusAreaCard: ({ focusArea, onTeamClick, onProjectClick }: any) => (
    <>
      <button onClick={() => onTeamClick(focusArea)}>card teams</button>
      <button onClick={() => onProjectClick(focusArea)}>card projects</button>
    </>
  ),
}));

const TITLE = 'AI & Robotics';
const FOCUS_AREA = {
  uid: 'fa-1',
  title: TITLE,
  description: '',
  teamAncestorFocusAreas: [{ team: { uid: 't-1' } }],
  projectAncestorFocusAreas: [{ project: { uid: 'p-1' } }],
};

/** The focus area the opened page reads from its URL. */
const openedFocusArea = (open: jest.Mock, path: string) => {
  const url = new URL(open.mock.calls[0][0], 'https://example.test');
  expect(url.pathname).toBe(path);
  return url.searchParams.get('focusAreas');
};

describe('Focus-area links with "&" in the title', () => {
  let open: jest.Mock;

  beforeEach(() => {
    open = jest.fn();
    window.open = open;
    HTMLDialogElement.prototype.showModal = jest.fn();
    HTMLDialogElement.prototype.close = jest.fn();
  });

  it.each([
    ['card teams', '/teams'],
    ['card projects', '/projects'],
  ])('%s opens the list with the whole title', (button, path) => {
    render(
      <FocusAreaSection
        focusAreas={{ teamFocusAreas: [FOCUS_AREA], projectFocusAreas: [FOCUS_AREA] } as any}
        userInfo={{} as any}
      />,
    );
    fireEvent.click(screen.getAllByText(button)[0]);
    expect(openedFocusArea(open, path)).toBe(TITLE);
  });

  it.each([
    [0, '/teams'],
    [1, '/projects'],
  ])('dialog arrow %i opens %s with the whole title', (index, path) => {
    const { container } = render(<FocusAreaDialog userInfo={{} as any} />);
    act(() => {
      document.dispatchEvent(new CustomEvent(HOME.TRIGGER_FOCUS_AREA_DIALOG, { detail: { focusArea: FOCUS_AREA } }));
    });
    fireEvent.click(container.querySelectorAll('img[src="/icons/arrow-blue-right.svg"]')[index]);
    expect(openedFocusArea(open, path)).toBe(TITLE);
  });
});
