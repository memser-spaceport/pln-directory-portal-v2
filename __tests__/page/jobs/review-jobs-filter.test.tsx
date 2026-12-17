import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

/* LAB-3603 R7: the Directory Admin "In review" filter on the board. Its param never reaches the public API. */

import { ReviewJobsFilter } from '@/components/page/jobs/JobsFilterBody/components/ReviewJobsFilter/ReviewJobsFilter';
import { useJobsFilterStore } from '@/services/jobs/store';
import { pickJobsParams } from '@/services/jobs/jobsParams';
import { IN_REVIEW_VALUE, REVIEW_PARAM } from '@/services/jobs/reviewParam';

const reviewParam = () => useJobsFilterStore.getState().params.get(REVIEW_PARAM);

beforeEach(() => useJobsFilterStore.setState({ params: new URLSearchParams() }));

describe('ReviewJobsFilter', () => {
  it('ticks and unticks the queue with one param', () => {
    render(<ReviewJobsFilter count={4} />);

    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.getByText('4')).toBeInTheDocument();

    fireEvent.click(screen.getByText('In review'));
    expect(reviewParam()).toBe(IN_REVIEW_VALUE);

    fireEvent.click(screen.getByText('In review'));
    expect(reviewParam()).toBeNull();
  });

  it('shows no count while the private list loads', () => {
    render(<ReviewJobsFilter count={undefined} />);

    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('keeps the param out of the public jobs request', () => {
    const picked = pickJobsParams(new URLSearchParams(`${REVIEW_PARAM}=${IN_REVIEW_VALUE}&q=rust`));

    expect(picked.get(REVIEW_PARAM)).toBeNull();
  });
});
