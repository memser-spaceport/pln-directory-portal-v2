import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import HuskyAsk from '@/components/core/husky/husky-ask';

const mockTrackTopic = jest.fn();
jest.mock('@/analytics/husky.analytics', () => ({
  useHuskyAnalytics: () => ({ trackPromptTypeSelection: mockTrackTopic }),
}));

jest.mock('@/components/core/husky/husky-ask-prompts', () => ({
  __esModule: true,
  default: ({ suggestionTopicSelected }: { suggestionTopicSelected: string }) => (
    <output aria-label="Current topic">{suggestionTopicSelected}</output>
  ),
}));

it('keeps the active icon, shared underline, and repeat selection event', () => {
  render(<HuskyAsk onPromptClicked={jest.fn()} />);
  const tabs = within(screen.getByRole('tablist', { name: 'Prompt topics' }));
  const teams = tabs.getByRole('tab', { name: 'TEAMS', selected: true });
  const projects = tabs.getByRole('tab', { name: 'PROJECTS', selected: false });
  expect(teams.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();

  fireEvent.click(projects);
  fireEvent.click(projects);
  expect(projects).toHaveAttribute('aria-selected', 'true');
  expect(projects.querySelector('img')).toHaveAttribute('src', '/icons/projects-blue.svg');
  expect(projects.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();
  expect(teams.querySelector('span[aria-hidden="true"]')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Current topic')).toHaveTextContent('projects');
  expect(mockTrackTopic.mock.calls).toEqual([['projects'], ['projects']]);
});
