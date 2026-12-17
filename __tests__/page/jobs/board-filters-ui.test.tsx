import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockApplied = jest.fn();
const mockCleared = jest.fn();
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({
    onJobsFiltersApplied: mockApplied,
    onJobsFiltersCleared: mockCleared,
    onJobAlertCtaViewed: jest.fn(),
    onJobAlertCtaClicked: jest.fn(),
  }),
}));
jest.mock('@/services/jobs/hooks/useJobsQueries', () => ({ useInfiniteJobsList: () => ({ totalRoles: 0 }) }));
// react-select is not what's under test; a native select drives the same onChange.
jest.mock('@/components/common/filters/FilterSelect', () => ({
  FilterSelect: ({
    options,
    value,
    onChange,
    'aria-label': ariaLabel,
  }: {
    options: { label: string; value: string }[];
    value: { value: string } | null;
    onChange: (o: { label: string; value: string } | null) => void;
    'aria-label'?: string;
  }) => (
    <select
      aria-label={ariaLabel}
      value={value?.value ?? ''}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value) ?? null)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));
jest.mock('@/services/team-news/hooks/useTeamNewsCounts', () => ({ useTeamNewsCount: () => undefined }));
jest.mock('@/analytics/team-news.analytics', () => ({
  useTeamNewsAnalytics: () => ({ onTeamNewsCountChipClicked: jest.fn(), onTeamNewsCountChipShown: jest.fn() }),
}));
jest.mock('@/components/page/jobs/TeamGroupCard/hooks/useGetFocusTags', () => ({ useGetFocusTags: () => [] }));
jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow', () => ({
  ReferRoleRow: ({ role }: { role: { uid: string } }) => <li>{role.uid}</li>,
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => null }));
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));
jest.mock('@/services/job-alerts/hooks/useCreateJobAlert', () => ({
  useCreateJobAlert: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('@/services/job-alerts/hooks/useUpdateJobAlert', () => ({
  useUpdateJobAlert: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('@/services/job-alerts/hooks/useJobAlertMatch', () => ({
  useJobAlertMatch: () => ({ userAlert: null, filtersMatchAlert: false }),
}));

import {
  ANY_OPTION_VALUE,
  SingleChoiceFilter,
} from '@/components/page/jobs/JobsFilterBody/components/SingleChoiceFilter/SingleChoiceFilter';
import { PayFilter } from '@/components/page/jobs/JobsFilterBody/components/PayFilter/PayFilter';
import { TeamGroupCard } from '@/components/page/jobs/TeamGroupCard';
import JobAlertEmptyState from '@/components/page/jobs/JobAlertEmptyState/JobAlertEmptyState';
import { useJobsFilterStore } from '@/services/jobs/store';
import type { IJobTeamGroup } from '@/types/jobs.types';
import type { IJobAlertFilterState } from '@/types/job-alerts.types';

const params = () => useJobsFilterStore.getState().params.toString();

beforeEach(() => {
  useJobsFilterStore.setState({ params: new URLSearchParams() });
  mockApplied.mockClear();
  mockCleared.mockClear();
});

describe('Team type filter', () => {
  const options = [
    { label: 'Any', value: ANY_OPTION_VALUE },
    { label: 'Portfolio (4)', value: 'portfolio' },
    { label: 'Network (9)', value: 'network' },
  ];
  const renderTeamType = () =>
    render(<SingleChoiceFilter paramKey="teamType" filterType="team_type" ariaLabel="Team type" options={options} />);

  it('sets one value, fires team_type, and Any removes the param', () => {
    renderTeamType();
    fireEvent.change(screen.getByLabelText('Team type'), { target: { value: 'portfolio' } });
    expect(params()).toBe('teamType=portfolio');
    expect(mockApplied).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filter_type: 'team_type',
        filter_value: 'portfolio',
        filter_state: { teamType: 'portfolio' },
      }),
    );

    fireEvent.change(screen.getByLabelText('Team type'), { target: { value: '' } });
    expect(params()).toBe('');
    expect(mockApplied).toHaveBeenLastCalledWith(
      expect.objectContaining({ filter_type: 'team_type', filter_value: null }),
    );
  });

  it('shows the value from the URL', () => {
    useJobsFilterStore.setState({ params: new URLSearchParams('teamType=network') });
    renderTeamType();
    expect(screen.getByLabelText('Team type')).toHaveValue('network');
  });
});

describe('Posted within filter', () => {
  it('fires posted_within with the chosen window', () => {
    render(
      <SingleChoiceFilter
        paramKey="windowDays"
        filterType="posted_within"
        ariaLabel="Posted within"
        options={[
          { label: 'Any time', value: ANY_OPTION_VALUE },
          { label: '30 days', value: '30' },
        ]}
      />,
    );
    fireEvent.change(screen.getByLabelText('Posted within'), { target: { value: '30' } });
    expect(params()).toBe('windowDays=30');
    expect(mockApplied).toHaveBeenLastCalledWith(
      expect.objectContaining({ filter_type: 'posted_within', filter_value: '30' }),
    );
  });
});

describe('Pay filter', () => {
  const renderPay = () => render(<PayFilter currencies={['USD', 'EUR']} periods={['year', 'hour']} />);

  it('sets nothing until an amount is entered, then all three params at once', () => {
    renderPay();
    fireEvent.change(screen.getByLabelText('Pay currency'), { target: { value: 'EUR' } });
    expect(params()).toBe('');
    expect(mockApplied).not.toHaveBeenCalled();

    const amount = screen.getByLabelText('Minimum pay');
    fireEvent.change(amount, { target: { value: '150,000' } });
    expect(amount).toHaveValue('150000');
    fireEvent.blur(amount);
    expect(params()).toBe('payMin=150000&payCurrency=EUR&payPeriod=year');
    expect(mockApplied).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filter_type: 'pay',
        filter_value: { payMin: '150000', payCurrency: 'EUR', payPeriod: 'year' },
      }),
    );
  });

  it('changes the period of an active filter, and clearing the amount removes all three', () => {
    useJobsFilterStore.setState({
      params: new URLSearchParams('teamType=portfolio&payMin=100&payCurrency=USD&payPeriod=year'),
    });
    renderPay();
    fireEvent.change(screen.getByLabelText('Pay period'), { target: { value: 'hour' } });
    expect(params()).toBe('teamType=portfolio&payMin=100&payCurrency=USD&payPeriod=hour');

    const amount = screen.getByLabelText('Minimum pay');
    fireEvent.change(amount, { target: { value: '' } });
    fireEvent.keyDown(amount, { key: 'Enter' });
    expect(params()).toBe('teamType=portfolio');
    expect(mockApplied).toHaveBeenLastCalledWith(expect.objectContaining({ filter_type: 'pay', filter_value: null }));
  });

  it('empties the amount when the URL loses the filter (Clear All)', () => {
    useJobsFilterStore.setState({ params: new URLSearchParams('payMin=100&payCurrency=USD&payPeriod=year') });
    renderPay();
    expect(screen.getByLabelText('Minimum pay')).toHaveValue('100');
    act(() => useJobsFilterStore.getState().clearParams());
    expect(screen.getByLabelText('Minimum pay')).toHaveValue('');
  });
});

describe('Team type tag on the team card', () => {
  const group = (teamType?: 'portfolio' | 'network'): IJobTeamGroup => ({
    team: { uid: 't1', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [], teamType },
    totalRoles: 0,
    roles: [],
  });

  it.each([
    ['portfolio', 'Portfolio'],
    ['network', 'Network'],
  ] as const)('shows %s as "%s"', (teamType, label) => {
    render(<TeamGroupCard group={group(teamType)} onRoleClick={jest.fn()} />);
    expect(screen.getByTestId('team-type-tag')).toHaveTextContent(label);
  });

  it('shows no tag when the team type is missing', () => {
    render(<TeamGroupCard group={group()} onRoleClick={jest.fn()} />);
    expect(screen.queryByTestId('team-type-tag')).not.toBeInTheDocument();
  });
});

describe('Clear filters in the empty state', () => {
  const noAlertFilters: IJobAlertFilterState = {
    roleCategory: [],
    seniority: [],
    focus: [],
    location: [],
    workMode: [],
  };

  it('clears every board filter, including ones job alerts do not cover', () => {
    useJobsFilterStore.setState({
      params: new URLSearchParams('teamType=portfolio&payMin=1&payCurrency=USD&payPeriod=year'),
    });
    render(<JobAlertEmptyState filterState={noAlertFilters} isLoggedIn={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(params()).toBe('');
    expect(mockCleared).toHaveBeenCalledWith({ result_count: 0, filter_state: {} });
  });

  it('is not shown when no filter is set', () => {
    render(<JobAlertEmptyState filterState={noAlertFilters} isLoggedIn={false} />);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('is not shown for the sort alone', () => {
    useJobsFilterStore.setState({ params: new URLSearchParams('sort=company_az') });
    render(<JobAlertEmptyState filterState={noAlertFilters} isLoggedIn={false} />);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
});
