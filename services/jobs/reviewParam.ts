/**
 * LAB-3603 URL params for the In review views. One spelling each, shared by the filter, the store's tracked
 * keys and the team page. Neither goes to the public jobs API: `pickJobsParams` does not list them.
 */

/** The value both params take. */
export const IN_REVIEW_VALUE = 'in-review';

/** The Job Board's Directory Admin filter, R7: `/jobs?review=in-review`. */
export const REVIEW_PARAM = 'review';

/** The team page tab, R8. Also the Telegram Asks link target: `/teams/<teamUid>?jobs=in-review`. */
export const TEAM_JOBS_TAB_PARAM = 'jobs';
