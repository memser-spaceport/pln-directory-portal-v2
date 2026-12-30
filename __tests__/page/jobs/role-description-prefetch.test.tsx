/**
 * LAB-3835: the board's list has no descriptions, so a role row reads its description early (a mouse at rest on it,
 * a mouse press, keyboard focus) and the drawer mostly opens with the text. Real React Query and the real hooks; only
 * the request is mocked.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

const mockFetchJobByUid = jest.fn();
jest.mock('@/services/jobs/jobs.service', () => ({ fetchJobByUid: (uid: string) => mockFetchJobByUid(uid) }));
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({ onJobClicked: jest.fn(), onJobReferClicked: jest.fn() }),
}));
jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu', () => ({
  ReferMenu: () => null,
}));
jest.mock('@/prototypes/entries/job-board/components/ReferModal/ReferModal', () => ({ ReferModal: () => null }));

import { ReferRoleRow, type RowApplyProps } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow';
import { useRoleDescriptionHtml } from '@/services/jobs/hooks/useRoleDescriptionHtml';
import type { IJobRole } from '@/types/jobs.types';

const role = (uid: string, overrides: Partial<IJobRole> = {}) =>
  ({
    uid,
    roleTitle: `Role ${uid}`,
    roleCategory: null,
    seniority: null,
    location: [],
    workMode: null,
    applyUrl: null,
    descriptionOmitted: true,
    lastUpdated: '2026-05-01T00:00:00.000Z',
    postedDate: null,
    detectionDate: null,
    ...overrides,
  }) as IJobRole;
const TEAM = { uid: 't1', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [], jobReferEmail: null };

function Drawer({ role: opened }: { role: IJobRole }) {
  const { html, isLoading, isError } = useRoleDescriptionHtml(opened);
  return <output>{isLoading ? 'loading' : isError ? 'error' : html}</output>;
}

let client: QueryClient;
const ui = (roles: IJobRole[], opened?: IJobRole, apply: Partial<RowApplyProps> = {}) => (
  <QueryClientProvider client={client}>
    {roles.map((item) => (
      <ReferRoleRow
        key={item.uid}
        role={item}
        teamId="t1"
        teamName="Acme"
        team={TEAM}
        currentUser={null}
        source="job-board"
        apply={{ onApply: jest.fn(), memberUid: undefined, onViewJob: jest.fn(), ...apply }}
      />
    ))}
    {opened && <Drawer role={opened} />}
  </QueryClientProvider>
);

const title = (uid: string) => screen.getByText(`Role ${uid}`);
// jsdom has no PointerEvent, so the type of the pointer is put on the event by hand.
const pointer = (type: 'pointerover' | 'pointerout' | 'pointerdown', el: Element, pointerType: string) => {
  const event = new MouseEvent(type, { bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  fireEvent(el, event);
};
const leave = (el: Element) => {
  // The intent helper listens for the native event on the row itself.
  for (let node: Element | null = el; node; node = node.parentElement) node.dispatchEvent(new Event('pointerleave'));
};
const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

beforeEach(() => {
  jest.useFakeTimers();
  client = new QueryClient();
  mockFetchJobByUid
    .mockReset()
    .mockImplementation(async (uid: string) => ({ team: TEAM, roles: [{ uid, descriptionHtml: `<p>${uid}</p>` }] }));
});
afterEach(() => {
  client.clear();
  jest.useRealTimers();
});

it('reads the description once while the mouse rests on a row, and the drawer opens with it', async () => {
  const view = render(ui([role('a')]));
  pointer('pointerover', title('a'), 'mouse');
  await wait(100);
  expect(mockFetchJobByUid).not.toHaveBeenCalled();
  await wait(100);
  expect(mockFetchJobByUid).toHaveBeenCalledTimes(1);
  pointer('pointerdown', title('a'), 'mouse');
  await wait(0);

  view.rerender(ui([role('a')], role('a')));
  expect(screen.getByRole('status')).toHaveTextContent('<p>a</p>');
  await wait(1000);
  expect(mockFetchJobByUid.mock.calls).toEqual([['a']]);
});

it('reads at once on a mouse press and on keyboard focus', async () => {
  render(ui([role('a'), role('b')]));
  pointer('pointerdown', title('a'), 'mouse');
  fireEvent.focus(title('b'));
  await wait(0);

  expect(mockFetchJobByUid.mock.calls).toEqual([['a'], ['b']]);
});

it('reads nothing for rows that pass under the mouse while the list scrolls', async () => {
  render(ui([role('a'), role('b')]));
  for (const uid of ['a', 'b']) {
    pointer('pointerover', title(uid), 'mouse');
    await wait(100);
    leave(title(uid));
  }
  await wait(1000);

  expect(mockFetchJobByUid).not.toHaveBeenCalled();
});

it('reads nothing for a finger on the list, which may be a scroll', async () => {
  render(ui([role('a')]));
  pointer('pointerover', title('a'), 'touch');
  pointer('pointerdown', title('a'), 'touch');
  await wait(1000);

  expect(mockFetchJobByUid).not.toHaveBeenCalled();
});

it.each([
  ['has its description', role('a', { descriptionOmitted: undefined, descriptionHtml: '<p>Own</p>' }), {}],
  ['opens the job page, not the drawer', role('a'), { viewJobLeavesPage: true }],
])('reads nothing for a role that %s', async (_name, item, apply) => {
  render(ui([item], undefined, apply));
  pointer('pointerdown', title('a'), 'mouse');
  await wait(1000);

  expect(mockFetchJobByUid).not.toHaveBeenCalled();
});

it('tries again when the early read fails, instead of opening the drawer on an error', async () => {
  mockFetchJobByUid.mockRejectedValueOnce(new Error('502'));
  const view = render(ui([role('a')]));
  pointer('pointerdown', title('a'), 'mouse');
  view.rerender(ui([role('a')], role('a')));
  await wait(10);
  expect(screen.getByRole('status')).toHaveTextContent('loading');

  await wait(2000);
  expect(screen.getByRole('status')).toHaveTextContent('<p>a</p>');
});
