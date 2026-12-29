/**
 * What a Job Aspirant is told about Candidates, in one place, so the board banner, the one-time modal
 * and the drawer's profile step say the same thing (2026-12-23).
 *
 * Wording from Anuj's review on the prototype (#46, 22.12.2026), "recruits" read as recruiters:
 * who sees the profile (founders, team admins, recruiters), that AI matches it to their open roles, and
 * what moves it up (more details). For Job Aspirants only: members are not on Candidates, and the
 * copy would need a different sentence if they were (his note).
 */
export const CANDIDATES_WHO_SEES =
  'Founders, team admins and recruiters see your profile among others on the Candidates page.';
export const CANDIDATES_AI_MATCH = 'We use AI to match you to their open roles.';
export const CANDIDATES_MORE_DETAILS = 'Add more details to jump higher on the list of qualified candidates.';

/** The three sentences as one paragraph. */
export const CANDIDATES_VISIBILITY_COPY = `${CANDIDATES_WHO_SEES} ${CANDIDATES_AI_MATCH} ${CANDIDATES_MORE_DETAILS}`;
