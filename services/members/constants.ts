export enum MembersQueryKeys {
  GET_MEMBERS_LIST = 'GET_MEMBERS_LIST',
  GET_ALL_MEMBERS = 'GET_ALL_MEMBERS',
  GET_MEMBER = 'GET_MEMBER',
  GET_NOTIFICATIONS_SETTINGS = 'GET_NOTIFICATIONS_SETTINGS',
  GET_MEMBER_PREFERENCES = 'GET_MEMBER_PREFERENCES',
  GET_PROFILE_STATUS = 'GET_PROFILE_STATUS',
  GET_SKILLS_OPTIONS = 'GET_SKILLS_OPTIONS',
  GET_MEMBER_EXPERIENCE = 'GET_MEMBER_EXPERIENCE',
  GET_STORED_CV = 'GET_STORED_CV',
  GET_MEMBER_REPOSITORIES = 'GET_MEMBER_REPOSITORIES',
  GET_MEMBERS_ROLES_OPTIONS = 'GET_MEMBERS_ROLES_OPTIONS',
  VALIDATE_OFFICE_HOURS = 'VALIDATE_OFFICE_HOURS',
  GET_ROLES = 'GET_ROLES',
  GET_TOPICS = 'GET_TOPICS',
  GET_INVESTOR_SETTINGS = 'GET_INVESTOR_SETTINGS',
  GET_MEMBER_INVESTOR_SETTINGS = 'GET_MEMBER_INVESTOR_SETTINGS',
  GET_INVESTOR_TYPES = 'GET_INVESTOR_TYPES',
  GET_DEMO_DAY_SUBSCRIPTION = 'GET_DEMO_DAY_SUBSCRIPTION',
  GET_SUGGESTED_CANDIDATES_EMAIL = 'GET_SUGGESTED_CANDIDATES_EMAIL',
  GET_ACTIVATION_EMAILS = 'GET_ACTIVATION_EMAILS',
  GET_CALENDAR_UPDATE_EMAILS = 'GET_CALENDAR_UPDATE_EMAILS',
  GET_UI_FLAGS = 'GET_UI_FLAGS',
  GET_MY_INVITE_LINK = 'GET_MY_INVITE_LINK',
  GET_MEMBERS_PREVIEW = 'GET_MEMBERS_PREVIEW',
  GET_MEMBERS_STATS = 'GET_MEMBERS_STATS',
  GET_RESEARCH_FOCUS_AREAS = 'GET_RESEARCH_FOCUS_AREAS',
}

/**
 * How `/v1/members-search` queries encode arrays: repeated keys (`roles=a&roles=b`). The API's qs parser turns
 * indexed keys past index 20 (`roles[21]=…`) into an object, and the filter then matches everyone.
 */
export const MEMBERS_SEARCH_QS_OPTIONS = { arrayFormat: 'repeat' } as const;

/** The members list's Default order (LAB-3573): main-team priority, then profile fill. */
export const MEMBERS_DEFAULT_API_SORT = 'priority:asc';

/** The member viewers page, `/members/{uid}/viewers` (LAB-3547). Off: the route is a 404. */
export const SHOW_MEMBER_VIEWERS: boolean = process.env.NEXT_PUBLIC_SHOW_MEMBER_VIEWERS !== 'false';

/* (`SHOW_CV_IMPORT` lived here, gating the CV importer on both of its hosts —
    the apply flow's profile step and the member profile page. It is gone because
    the feature is permanent: the drop area, the resting "Your CV" card and the
    review card are what those surfaces are now, not a variant of them. What the
    flag's own note said had to hold before it flipped still has to hold of every
    environment that runs this — the backend's `member-cv-imports` module
    deployed, with an AI provider configured, or the parse answers `PARSE_FAILED`
    for every document. */
