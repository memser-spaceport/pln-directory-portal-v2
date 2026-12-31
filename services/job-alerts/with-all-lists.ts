import type { IJobAlertFilterState, IJobAlertsListResponse } from '@/types/job-alerts.types';

const allLists = (state: Partial<IJobAlertFilterState> | null | undefined): IJobAlertFilterState => ({
  ...state,
  roleCategory: state?.roleCategory ?? [],
  seniority: state?.seniority ?? [],
  focus: state?.focus ?? [],
  location: state?.location ?? [],
  workMode: state?.workMode ?? [],
});

/** The board reads every list of an alert's filters while it renders, so one that came without a list gets an empty one. */
export const withAllLists = (response: IJobAlertsListResponse): IJobAlertsListResponse => ({
  ...response,
  items: (response?.items ?? []).map((alert) => ({ ...alert, filterState: allLists(alert.filterState) })),
});
