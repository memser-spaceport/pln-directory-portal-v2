/**
 * The events calendar's own address. `/events` is a section prefix the navigation matches on, and as a URL it only
 * redirects here, so canonical links and the sitemap must name this one (LAB-2924).
 */
export const EVENTS_LIST_PATH = '/events/all';

/** The Demo Day landing page, public and indexable (LAB-2923). */
export const DEMO_DAY_PATH = '/demoday';

export const PAGE_ROUTES = {
  HOME: '/',
  MEMBERS: '/members',
  TEAMS: '/teams',
  SETTINGS: '/settings',
  PROJECTS: '/projects',
  IRL: '/events/irl',
  NOTIFICATIONS: '/notifications',
  ADD_TEAM: '/teams/add',
  SIGNUP: '/sign-up',
  // The AI Search page (LAB-2772); the key keeps its old name, old /husky URLs redirect here.
  HUSKY: '/ai-search',
  EVENTS: '/events',
  FORUM: '/forum',
  JOBS: '/jobs',
  JOB_CANDIDATES: '/jobs/candidates',
};

export const NAV_OPTIONS = [
  // {
  //   name: 'Home',
  //   url: PAGE_ROUTES.HOME,
  //   selectedLogo: '/icons/home.svg',
  //   unSelectedLogo: '/icons/home-deselected.svg',
  // },
  {
    name: 'Teams',
    url: PAGE_ROUTES.TEAMS,
    selectedLogo: '/icons/teams--selected.svg',
    unSelectedLogo: '/icons/team.svg',
  },
  {
    name: 'Members',
    url: PAGE_ROUTES.MEMBERS,
    selectedLogo: '/icons/members--selected.svg',
    unSelectedLogo: '/icons/members.svg',
  },
  {
    name: 'Projects',
    url: PAGE_ROUTES.PROJECTS,
    selectedLogo: '/icons/projects--selected.svg',
    unSelectedLogo: '/icons/projects.svg',
  },
  // {
  //   name: 'IRL Gatherings',
  //   url: '/irl',
  //   selectedLogo: '/icons/nav-calendar--selected.svg',
  //   unSelectedLogo: '/icons/nav-calendar.svg',
  // },
  {
    name: 'Events',
    url: PAGE_ROUTES.EVENTS,
    selectedLogo: '/icons/nav-calendar--selected.svg',
    unSelectedLogo: '/icons/nav-calendar.svg',
  },
  {
    name: 'Forum',
    url: PAGE_ROUTES.FORUM,
    selectedLogo: '/icons/message.svg',
    unSelectedLogo: '/icons/message.svg',
  },
];

/** LabOS-wide feedback (LAB-2879): the floating button and the (?) menu's Give feedback. */
export const FEEDBACK_ANALYTICS = {
  ON_FEEDBACK_BUTTON_CLICK: 'feedback-button-click',
  ON_FEEDBACK_SUBMIT: 'feedback-submit',
};

export const JOBS_ANALYTICS = {
  ON_JOBS_PAGE_VIEWED: 'jobs-page-viewed',
  ON_JOB_SUBMIT_FORM_OPENED: 'job-submit-form-opened',
  ON_JOB_SUBMIT_FORM_SUBMITTED: 'job-submit-form-submitted',
  ON_JOBS_FILTERS_APPLIED: 'jobs-filters-applied',
  ON_JOBS_FILTERS_CLEARED: 'jobs-filters-cleared',
  ON_JOBS_SEARCHED: 'jobs-searched',
  ON_JOBS_SORT_CHANGED: 'jobs-sort-changed',
  ON_JOB_CLICKED: 'job-clicked',
  ON_JOB_ALERT_CTA_VIEWED: 'job-alert-cta-viewed',
  ON_JOB_ALERT_CTA_CLICKED: 'job-alert-cta-clicked',
  ON_JOB_ALERT_SET: 'job-alert-set',
  ON_JOB_ALERT_UPDATED: 'job-alert-updated',
  ON_JOB_ALERT_CONFLICT: 'job-alert-conflict',
  ON_JOB_ALERT_RENAMED: 'job-alert-renamed',
  ON_JOB_ALERT_DELETED: 'job-alert-deleted',
  ON_JOB_ALERT_EMAIL_LINK_CLICKED: 'job-alert-email-link-clicked',
  ON_JOB_REFER_CLICKED: 'job-refer-clicked',
  ON_JOB_REFER_MODAL_OPENED: 'job-refer-modal-opened',
  ON_JOB_REFER_MODAL_CANCELLED: 'job-refer-modal-cancelled',
  ON_JOB_REFER_REFEREE_SELECTED: 'job-refer-referee-selected',
  ON_JOB_REFER_RECIPIENTS_CHANGED: 'job-refer-recipients-changed',
  ON_JOB_REFER_NOTE_EDITED: 'job-refer-note-edited',
  ON_JOB_REFER_NOTE_RESET: 'job-refer-note-reset',
  ON_JOB_REFER_SUGGESTED_LEADS_SHOWN: 'job-refer-suggested-leads-shown',
  ON_JOB_REFER_SUGGESTED_LEAD_SELECTED: 'job-refer-suggested-lead-selected',
  ON_JOB_REFER_CC_REFERRED_PERSON_TOGGLED: 'job-refer-cc-referred-person-toggled',
  ON_JOB_REFER_SUBMITTED: 'job-refer-submitted',
  ON_JOB_REFER_SUCCEEDED: 'job-refer-succeeded',
  ON_JOB_REFER_FAILED: 'job-refer-failed',
  ON_JOB_REFER_SHARE_MENU_OPENED: 'job-refer-share-menu-opened',
  ON_JOB_REFER_SHARED: 'job-refer-shared',
  ON_JOB_REFER_SHARE_LINK_OPENED: 'job-refer-share-link-opened',
  ON_JOB_EMAIL_PROFILE_LINK_CLICKED: 'job-email-profile-link-clicked',
  ON_JOB_APPLY_CLICKED: 'job-apply-clicked',
  ON_JOB_APPLY_SIGNUP_SUBMITTED: 'job-apply-signup-submitted',
  ON_JOB_APPLY_SIGNUP_FAILED: 'job-apply-signup-failed',
  ON_JOB_ASPIRANT_SIGNUP_SUBMITTED: 'job-aspirant-signup-submitted',
  ON_JOB_APPLY_DRAWER_OPENED: 'job-apply-drawer-opened',
  ON_JOB_DETAIL_OPENED: 'job-detail-opened',
  ON_JOB_APPLY_DRAWER_SAVED: 'job-apply-drawer-saved',
  ON_JOB_APPLY_SUBMITTED: 'job-apply-submitted',
  ON_JOB_APPLY_FAILED: 'job-apply-failed',
  ON_JOB_APPLY_STEP_VIEWED: 'job-apply-step-viewed',
  ON_JOB_APPLY_FLOW_CLOSED: 'job-apply-flow-closed',
  ON_JOB_APPLY_EXTERNAL_REDIRECTED: 'job-apply-external-redirected',
  ON_JOB_UNLOCK_INFO_OPENED: 'job-unlock-info-opened',
  ON_JOB_CREATE_PROFILE_CLICKED: 'job-create-profile-clicked',
  ON_JOB_INTEREST_COMPOSER_OPENED: 'job-interest-composer-opened',
  ON_JOB_INTEREST_COMPOSER_CANCELLED: 'job-interest-composer-cancelled',
  ON_JOB_INTEREST_MARKED: 'job-interest-marked',
  ON_JOB_INTEREST_UNDONE: 'job-interest-undone',
  ON_JOB_INTEREST_FAILED: 'job-interest-failed',
  /* The open-role signal — interest in a TEAM, with no role attached. Its own
     events rather than the role ones with a null job: the two convert
     differently (one is "this posting", the other "this employer"), and a
     shared name would make either funnel unreadable. */
  ON_TEAM_INTEREST_MARKED: 'team-interest-marked',
  ON_TEAM_INTEREST_FAILED: 'team-interest-failed',
  /* Follow tick on apply / interest. Accepted follows reuse team-news-team-followed
     with source job-apply | job-interest. These two are the missing halves:
     opting out of the default-on offer, and an apply that landed while the
     follow request did not. */
  ON_JOB_APPLY_FOLLOW_DECLINED: 'job-apply-follow-declined',
  ON_JOB_INTEREST_FOLLOW_DECLINED: 'job-interest-follow-declined',
  ON_JOB_APPLY_FOLLOW_FAILED: 'job-apply-follow-failed',
  ON_JOB_HIRING_VIEWED: 'job-hiring-viewed',
  ON_JOB_APPLICANT_OPENED: 'job-applicant-opened',
  ON_JOB_APPLICANT_REVIEWED: 'job-applicant-reviewed',
  ON_JOB_APPLICANT_REVIEW_UNDONE: 'job-applicant-review-undone',
  ON_JOB_APPLICANT_REVIEW_FAILED: 'job-applicant-review-failed',
  ON_JOB_APPLICANT_EMAIL_CLICKED: 'job-applicant-email-clicked',
  ON_JOB_HIRING_TAB_CHANGED: 'job-hiring-tab-changed',
  ON_JOB_SUGGESTED_CANDIDATES_VIEWED: 'job-suggested-candidates-viewed',
  ON_JOB_SUGGESTED_CANDIDATE_OPENED: 'job-suggested-candidate-opened',
  ON_JOB_SUGGESTED_CANDIDATE_CONTACTED: 'job-suggested-candidate-contacted',
  ON_JOB_SUGGESTED_CRITERIA_EDITED: 'job-suggested-criteria-edited',
  ON_JOB_SAVED: 'job-saved',
  ON_JOB_UNSAVED: 'job-unsaved',
  ON_JOB_SAVE_FAILED: 'job-save-failed',
  ON_JOBS_SAVED_FILTER_APPLIED: 'jobs-saved-filter-applied',
  ON_JOB_CANDIDATES_POOL_LANDED: 'job-candidates-pool-landed',
  ON_JOB_PROFILE_VISIBILITY_MODAL_VIEWED: 'job-profile-visibility-modal-viewed',
  ON_JOB_PROFILE_VISIBILITY_MODAL_DISMISSED: 'job-profile-visibility-modal-dismissed',
  ON_JOB_CANDIDATES_ANNOUNCEMENT_MODAL_VIEWED: 'job-candidates-announcement-modal-viewed',
  ON_JOB_CANDIDATES_ANNOUNCEMENT_MODAL_DISMISSED: 'job-candidates-announcement-modal-dismissed',
  ON_JOB_CANDIDATES_POOL_VIEWED: 'job-candidates-pool-viewed',
  ON_JOB_CANDIDATES_POOL_PROFILE_OPENED: 'job-candidates-pool-profile-opened',
  ON_JOB_CANDIDATES_POOL_CV_OPENED: 'job-candidates-pool-cv-opened',
  ON_JOB_CANDIDATES_POOL_CV_FILTER_CHANGED: 'job-candidates-pool-cv-filter-changed',
  ON_JOB_CANDIDATES_POOL_REACH_OUT_SENT: 'job-candidates-pool-reach-out-sent',
};

export const EVENTS = {
  TRIGGER_LOADER: 'TRIGGER_LOADER',
  TRIGGER_MOBILE_NAV: 'TRIGGER_MOBILE_NAV',
  TRIGGER_REGISTER_LOADER: 'trigger-register-loader',
  OPEN_TEAM_REGISTER_DIALOG: 'open-team-register-dialog',
  OPEN_MEMBER_REGISTER_DIALOG: 'open-member-register-dialog',
  SHOW_FILTER: 'SHOW_FILTER',
  TEAM_DETAIL_ALL_PROJECTS_CLOSE: 'team-detail-all-projects-close',
  TEAM_DETAIL_ALL_MEMBERS_CLOSE: 'team-detail-all-members-close',
  PROJECT_DETAIL_ALL_CONTRIBUTORS_OPEN_AND_CLOSE: 'project-detail-all-members-open-and-close',
  IRL_ALL_FOLLOWERS_OPEN_AND_CLOSE: 'irl-all-followers-open-and-close',
  PROJECT_DETAIL_ALL_TEAMS_OPAN_AND_CLOSE: 'project-detail-all-teams-open-and-close',
  PROJECT_DETAIL_DELETE_MODAL_OPEN_AND_CLOSE: 'project-detail-delete-modal-open-and-close',
  ADD_OR_EDIT_PROJECT_STEP_CHANGE: 'add-or-edit-project-step-change',
  OPEN_MAINTAINING_TEAM_POPUP: 'open-maintaining-team-popup',
  OPEN_CONTRIBUTORS_POPUP: 'open-contributors-popup',
  SHOW_PROJECTS_FILTER: 'show-projects-filter',
  UPDATE_SELECTED_CONTRIBUTING_TEAM: 'update-selected-contring-team',
  UPDATE_SELECTED_CONTRIBUTORS: 'update-selected-contributors',
  PROJECT_ADD_MODAL_CLOSE_EVENT: 'project-add-modal-close-event',
  OPEN_REMOVE_GUESTS_POPUP: 'open-remove-guests-popup',
  OPEN_FLOATING_BAR: 'open-floating-bar',
  GET_NOTIFICATIONS: 'get-notifications',
  TRIGGER_RATING_POPUP: 'trigger-notification-popup',
  OPEN_MEMBER_BIO_POPUP: 'open-member-bio-popup',
  UPDATE_TELEGRAM_HANDLE: 'update-telegram-handle',
  UPDATE_OFFICE_HOURS: 'update-office-hours',
  OPEN_IAM_GOING_POPUP: 'open-iam-going-popup',
  UPDATE_IRL_LOCATION_FOLLOWERS: 'update-irl-location-followers',
  RESET_ASK_FORM_VALUES: 'reset-ask-form',
  MARK_MY_PRESENCE_SUBMIT_SUCCESS_POPUP: 'open-mark-my-presence-success',
  TRIGGER_ADD_EDIT_EXPERIENCE_MODAL: 'trigger-add-edit-experience-modal',
  TRIGGER_SEE_ALL_EXPERIENCE_MODAL: 'trigger-see-all-experience-modal',
  TRIGGER_DIALOG_LOADER: 'trigger-dialog-loader',
  REFRESH_ATTENDEES_LIST: 'refresh-attendees-list',
};

export const PROFILE_MENU_OPTIONS = [
  {
    icon: '/icons/message.svg',
    name: 'ProtoSphere',
    type: '_blank',
    url: process.env.PROTOSPHERE_URL,
    isExternal: true,
  },
];

export const ATTENDEE_TYPE_DATA = [
  { label: 'Current Attendees', from: 'upcoming' },
  { label: 'Past Attendees', from: 'past' },
];

export const HELPER_MENU_OPTIONS = [
  // {
  //   icon: '/icons/submitteam.svg',
  //   name: 'Submit a Team',
  //   type: 'button',
  //   isExternal: false,
  // },
  {
    icon: '/icons/question-circle-grey.svg',
    name: 'Get Support',
    type: '_blank',
    url: process.env.GET_SUPPORT_URL,
    isExternal: true,
  },
  {
    icon: '/icons/changelog.svg',
    name: 'Changelog',
    url: '/changelog',
    type: '',
    isExternal: false,
  },
];

export const JOIN_NETWORK_MENUS = [
  { name: 'As a Member', key: 'member', logo: '/icons/join-member.svg' },
  { name: 'As a Team', key: 'team', logo: '/icons/join-team.svg' },
];

export const COMMON_ANALYTICS_EVENTS = {
  NAVBAR_MENU_ITEM_CLICKED: 'navbar-menu-item-clicked',
  NAVBAR_GET_HELP_ITEM_CLICKED: 'navbar-get-help-item-clicked',
  NAVBAR_HELP_MENU_OPENED: 'navbar-help-menu-opened',
  NAVBAR_HELP_CALLOUT_SHOWN: 'navbar-help-callout-shown',
  NAVBAR_HELP_CALLOUT_DISMISSED: 'navbar-help-callout-dismissed',
  NAVBAR_ACCOUNTMENU_ITEM_CLICKED: 'navbar-accountmenu-item-clicked',
  NAVBAR_JOIN_NETWORK_CLICKED: 'navbar-join-network-menu-clicked',
  NAVBAR_JOIN_NETWORK_OPTION_CLICKED: 'navbar-join-network-option-clicked',
  NAVBAR_DRAWER_BTN_CLICKED: 'navbar-drawer-btn-clicked',
  FOOTER_PAGINATION_OPTION_CLICKED: 'footer-pagination-option-clicked',
  SESSION_EXPIRED_POPUP_LOGIN_BTN_CLICKED: 'session-expired-popup-login-btn-clicked',
  GO_TO_TOP_BTN_CLICKED: 'go-to-top-btn-clicked',
  NAVBAR_NOTIFICATION_MENU_CLICKED: 'navbar-notification-menu-clicked',
  NAVBAR_APP_LOGO_CLICKED: 'navbar_app_logo_clicked',
  SUBMIT_A_TEAM_BTN_CLICKED: 'submit_a_team_btn_clicked',
  NAVBAR_HOME_CLICKED: 'navbar-home-clicked',
  NAVBAR_HOME_NEW_NEWS_DOT_SHOWN: 'navbar-home-new-news-dot-shown',
  CONTACT_SUPPORT_TOPIC_PILL_SELECTED: 'contact-support-topic-pill-selected',
  CONTACT_SUPPORT_SUBMITTED: 'contact-support-submitted',
};

export const NOTIFICATION_ANALYTICS_EVENTS = {
  NOTIFICATION_ITEM_CLICKED: 'notification-item-clicked',
  NOTIFICATION_SELL_ALL_NOTIFICATIONS_CLICKED: 'notification-see-all-notifications-clicked',
  OFFICE_HOURS_FEEDBACK_SUBMITTED: 'office-hours-feedback-submitted',
  OFFICE_HOURS_FEEDBACK_SUCCESS: 'office-hours-feedback-success',
  OFFICE_HOURS_FEEDBACK_FAILED: 'office-hours-feedback-failed',
  NOTIFICATION_BELL_CLICKED: 'notification-bell-clicked',
  NOTIFICATION_ACTION_LINK_CLICKED: 'notification-action-link-clicked',
  VIEW_ALL_UPDATES_CLICKED: 'view-all-updates-clicked',
  UPDATES_PANEL_NOTIFICATION_CLICKED: 'updates-panel-notification-clicked',
  RECENT_UPDATES_NOTIFICATION_CLICKED: 'recent-updates-notification-clicked',
  MARK_ALL_UPDATES_READ_CLICKED: 'mark-all-updates-read-clicked',
  MARK_ALL_UPDATES_READ_FAILED: 'mark-all-updates-read-failed',
  UPDATES_SEARCH_OPENED: 'updates-search-opened',
  UPDATES_SEARCH_QUERIED: 'updates-search-queried',
};

export const SETTINGS_ANALYTICS_EVENTS = {
  SETTINGS_SIDE_MENU_CLICK: 'settings-side-menu-click',
  SETTINGS_MANAGE_TEAMS_TEAM_CHANGE: 'settings-manage-teams-team-change',
  SETTINGS_MANAGE_TEAMS_SAVE: 'settings-manage-teams-save',
  SETTINGS_MANAGE_MEMBERS_MEMBER_CHANGE: 'settings-manage-members-member-change',
  SETTINGS_MANAGE_MEMBERS_SAVE: 'settings-manage-members-save',
  SETTINGS_MEMBER_PROFILE_SAVE: 'settings-member-profile-save',
  SETTINGS_USER_PREFERENCES: 'settings-user-preferences',
  SETTINGS_USER_PREFERENCES_RESET: 'settings-user-reset',
  SETTINGS_MEMBER_EMAIL_ADMIN_EDIT_CLICK: 'settings-member-change-email-clicked',
  SETTINGS_MEMBER_EMAIL_ADMIN_EDIT_CANCEL: 'settings-member-change-email-cancelled',
  SETTINGS_MEMBER_EMAIL_ADMIN_EDIT_SUCCESS: 'settings-member-change-email-success',
  SETTINGS_EMAIL_CHANGE_PANEL_OPENED: 'settings-email-change-panel-opened',
  SETTINGS_EMAIL_CHANGE_CANCELLED: 'settings-email-change-cancelled',
  SETTINGS_USER_PROFILE_EDIT_FORM: 'settings-user-profile-edit-form',
  SETTINGS_MEMBER_PROFILE_EDIT_FORM: 'settings-member-profile-edit-form',
  SETTINGS_TEAM_PROFILE_EDIT_FORM: 'settings-team-profile-edit-form',

  SETTINGS_RECOMMENDATIONS_PAGE_OPEN_FROM_MAIL: 'settings-recommendations-page-open-from-mail',
  SETTINGS_RECOMMENDATIONS_SAVE_CLICKED: 'settings-recommendations-save-clicked',
  SETTINGS_RECOMMENDATIONS_RESET_CLICKED: 'settings-recommendations-reset-clicked',
  RECOMMENDATION_EMAIL_FEEDBACK_CLICKED: 'recommendation-email-feedback-clicked',

  PR_CONRTIBUTIONS_LIST_ITEM_ADD: 'pr-contributions-list-item-add',
  PR_CONRTIBUTIONS_LIST_ITEM_DELETE: 'pr-contributions-list-item-delete',
  PR_CONRTIBUTIONS_LIST_ITEM_ADDPROJECT: 'pr-contributions-list-item-addproject',

  MANAGE_TEAMS_MEMBER_TEAM_LEAD_TOGGLE_CHANGE: 'manage-teams-member-team-lead-toggle-change',
  MANAGE_TEAMS_MEMBER_REMOVE: 'manage-teams-member-remove',
  MANAGE_TEAMS_MEMBER_UNDO: 'manage-teams-member-undo',

  SETTINGS_SUBSCRIBE_TO_NEWSLETTER_CHANGE: 'settings-subscribe-to-newsletter-change',
  FORUM_DIGEST_OPTION_SELECTED: 'settings-forum-digest-option-selected',
  FORUM_DIGEST_SAVE_FAILED: 'settings-forum-digest-save-failed',
  FORUM_DIGEST_NETWORK_NEWS_TOGGLE_CLICKED: 'settings-forum-digest-network-news-toggle-clicked',
  FORUM_DIGEST_FORUM_ACTIVITY_TOGGLE_CLICKED: 'settings-forum-digest-forum-activity-toggle-clicked',
  SETTINGS_SUBSCRIBE_TO_DEMO_DAY_UPDATES_CHANGE: 'settings-subscribe-to-demo-day-updates-change',
  SETTINGS_DEMO_DAY_UPDATES_NOTIFICATION_TOGGLE_CLICKED: 'settings-demo-day-updates-notification-toggle-clicked',
  SETTINGS_SUGGESTED_CANDIDATES_EMAIL_TOGGLE_CLICKED: 'settings-suggested-candidates-email-toggle-clicked',
  SETTINGS_ACTIVATION_EMAILS_TOGGLE_CLICKED: 'settings-activation-emails-toggle-clicked',
  SETTINGS_CALENDAR_UPDATE_EMAILS_TOGGLE_CLICKED: 'settings-calendar-update-emails-toggle-clicked',
  SETTINGS_CALENDAR_EMAIL_FREQUENCY_CHANGED: 'settings-calendar-email-frequency-changed',
  // News preferences (LAB-2941)
  SETTINGS_NEWS_PREFERENCES_OPENED: 'settings-news-preferences-opened',
  SETTINGS_NEWS_PREFERENCES_TAG_TOGGLED: 'settings-news-preferences-tag-toggled',
  SETTINGS_NEWS_PREFERENCES_SAVE_FAILED: 'settings-news-preferences-save-failed',
  SETTINGS_NEWS_PREFERENCES_FOLLOW_TOGGLED: 'settings-news-preferences-follow-toggled',
  SETTINGS_NEWS_PREFERENCES_TAG_SEARCHED: 'settings-news-preferences-tag-searched',
  SETTINGS_NEWS_PREFERENCES_GROUP_EXPANDED: 'settings-news-preferences-group-expanded',
  SETTINGS_NEWS_PREFERENCES_FOR_YOU_LINK_CLICKED: 'settings-news-preferences-for-you-link-clicked',
};

export const JOIN_NETWORK_ANALYTICS_EVENTS = {
  MEMBER_JOIN_NETWORK_NEXT_CLICK: 'member-join-network-form-steps',
  MEMBER_JOIN_NETWORK_BACK_CLICK: 'member-join-network-back-click',
  MEMBER_JOIN_NETWORK_SAVE: 'member-join-network-save',
  TEAM_JOIN_NETWORK_NEXT_CLICK: 'team-join-network-form-steps',
  TEAM_JOIN_NETWORK_BACK_CLICK: 'team-join-network-back-click',
  TEAM_JOIN_NETWORK_SAVE: 'member-join-network-save',
  TEAM_JOIN_NETWORK_SAVE_SUCCESS_HOME_CLICK: 'team-join-network-save-success-home-click',
  TEAM_JOIN_NETWORK_SAVE_SUCCESS_SUBMIT_ANOTHER_TEAM_CLICK: 'team-join-network-save-success-submit-another-team-click',
};

export const SIGN_UP_ANALYTICS_EVENTS = {
  SIGN_UP_FORM_SUBMIT: 'sign-up-form-submit',
  SIGN_UP_FORM_CANCEL: 'sign-up-form-cancel',
  SIGN_UP_POLICY_URL_CLICK: 'sign-up-policy-url-click',
  SIGN_UP_HOME_CLICK_AFTER_SUCCESS: 'sign-up-home-click-after-success',
  SIGN_UP_MEMBER_CLICK_BY_ADMIN_OR_LEAD: 'sign-up-member-click-by-admin-or-lead',
};

export const PROJECT_ANALYTICS_EVENTS = {
  PROJECT_DETAIL_DELETE_SUCCESS: 'project-detail-delete-success',
  PROJECT_DETAIL_DELETE_FAILED: 'project-detail-delete-failed',
  PROJECT_DETAIL_DELETE_BTN_CLICKED: 'project-detail-delete-clicked',
  PROJECT_DETAIL_DELETE_CANCEL_BTN_CLICKED: 'project-detail-delete-clicked-canceled',
  PROJECT_DETAIL_DELETE_CONFIRM_CLICKED: 'project-detail-delete-clicked-confirmed',
  PROJECT_DETAIL_EDIT_CLICKED: 'project-detail-edit-clicked',
  PROJECT_DETAIL_LINKS_CLICKED: 'project-detail-link-clicked',
  PROJECT_EDIT_CLICKED: 'project-edit-clicked',
  PROJECT_EDIT_CANCEL: 'project-edit-cancel-clicked',
  PROJECT_ADD_CANCEL: 'project-add-cancel-clicked',
  PROJECT_ADD_SAVE_CLICKED: 'project-add-save-clicked',
  PROJECT_EDIT_SAVE_CLICKED: 'project-edit-save-clicked',
  PROJECT_DETAIL_ADDITIONAL_DETAIL_EDIT_CANCELLED: 'project-detail-additional-detail-edit-cancelled',
  PROJECT_DETAIL_ADDITIONAL_DETAIL_EDIT_SAVE: 'project-detail-additional-detail-edit-save-clicked',
  PROJECT_DETAIL_ADDITIONAL_DETAIL_EDIT_SAVE_SUCCESS: 'project-detail-additional-detail-edit-save-success',
  PROJECT_DETAIL_ADDITIONAL_DETAIL_EDIT_SAVE_FAILED: 'project-detail-additional-detail-edit-save-failed',
  PROJECT_DETAIL_MAINTAINER_TEAM_CLICKED: 'project-detail-maintainer-team-clicked',
  PROJECT_DETAIL_CONTRIBUTING_TEAM_CLICKED: 'project-detail-contributing-team-clicked',
  PROJECT_DETAIL_SEEALL_CLICKED: 'project-detail-teams-seeall-clicked',
  PROJECT_DETAIL_SEE_ALL_CONTRIBUTORS_CLICKED: 'project-detail-see-all-contributors-clicked',
  PROJECT_DETAIL_CONTRIBUTOR_PROFILE_CLICKED: 'project-detail-contributor-profile-clicked',
  PROJECT_DETAIL_CONTRIBUTORS_MODAL_SEARCH_CHANGED: 'project-detail-contributors-modal-search-changed',
  PROJECT_DETAIL_DESC_SHOW_MORE_CLICKED: 'project-detail-desc-show-more-clicked',
  PROJECT_DETAIL_DESC_SHOW_LESS_CLICKED: 'project-detail-desc-show-less-clicked',
  PROJECT_DETAIL_DESC_CANCEL_CLICKED: 'project-detail-desc-cancel-clicked',
  PROJECT_DETAIL_DESC_EDIT_CLICKED: 'project-detail-desc-edit-clicked',
  PROJECT_DETAIL_DESC_EDIT_SAVE_CLICKED: 'project-detail-desc-edit-save-clicked',
  PROJECT_DETAIL_DESC_EDIT_SAVE: 'project-detail-desc-edit-save',

  PROJECT_LIST_FILTERS_APPLIED: 'projects-filters-applied',
  PROJECT_LIST_FILTERS_CLEARED: 'projects-filters-cleared',
  PROJECT_LIST_PROJECT_CLICKED: 'project-clicked',
  PROJECT_ADD_CLICKED: 'project-add-click',
  PROJECT_LIST_SEARCH_APPLIED: 'projects-search',
  PROJECT_LIST_VIEW_TYPE_CLCIKED: 'project-list-view-type_clciked',
  PROJECT_LIST_SORT_CLICKED: 'project-list-sort-clicked',
  PROJECT_FILTER_PANEL_CLOSE_CLICKED: 'project-filter-panel-close-clicked',
  PROJECT_VIEW_FILTER_RESULT_CLICKED: 'project-view-filter-result-clicked',
  PROJECT_ADD_INITIATED: 'project-add-initiated',
  PROJECT_ADD_SUCCESS: 'project-add-save-success',
  PROJECT_ADD_FAILED: 'project-add-save-fail',
  PROJECT_EDIT_INITIATED: 'project-edit-initiated',
  PROJECT_EDIT_SUCCESS: 'project-edit-save-success',
  PROJECT_EDIT_FAILED: 'project-edit-save-failed',
};

export const TOAST_MESSAGES = {
  LOGOUT_MSG: 'You have been logged out successfully',
  LOGIN_MSG: 'Successfully Signed In',
  LOGGED_IN_MSG: 'You are already logged in',
  SOMETHING_WENT_WRONG: 'Something went wrong',
  DETAILS_ADDED_SUCCESSFULLY: 'Your details have been added successfully',
  ATTENDEE_ADDED_SUCCESSFULLY: 'Attendee added successfully',
  DETAILS_UPDATED_SUCCESSFULLY: 'Your details have been updated successfully',
  ATTENDEE_UPDATED_SUCCESSFULLY: 'Attendee updated successfully',
  ATTENDEE_DELETED_SUCCESSFULLY: 'Attendee deleted successfully',
  FEEDBACK__SUCCESS: 'We will follow up for feedback soon',
  FEEDBACK_INITIATED_SUCCESS: 'Great! Enjoy your conversation',
  FEEDBACK_THANK: 'Thank you for the feedback!',
  INTERACTION_RESTRICTED: 'Action restricted: Try scheduling after some time',
  FEEDBACK__ALREADY__RECORDED: 'Thanks, we have already recorded your feedback',
  SELF_INTERACTION_FORBIDDEN: 'Scheduling office hours with yourself is not allowed',
  FAILED_TO_LINK_LINKEDIN: 'Failed to link LinkedIn account',
  EVENT_DELETED_SUCCESSFULLY: 'Event deleted successfully',
  HUSKY_SHARED_LINK_EXPIRED: 'This shared Husky link is no longer available',
  HUSKY_SHARED_LINK_FAILED: "Couldn't load the shared Husky post. Please try again",
  OH_FEEDBACK_FAILED: "Couldn't submit your office hours feedback. Please try again",
  AI_CHAT_FAILED: "Couldn't get an AI response. Please try again",
  REGISTER_SUBMIT_FAILED: "Couldn't submit your join request. Please try again",
};

export const AUTH_ANALYTICS = {
  AUTH_LOGIN_BTN_CLICKED: 'AUTH_LOGIN_BTN_CLICKED',
  AUTH_PROCEED_TO_LOGIN_CLICKED: 'AUTH_PROCEED_TO_LOGIN_CLICKED',
  AUTH_INFO_POPUP_CLOSED: 'AUTH_INFO_POPUP_CLOSED',
  AUTH_PRIVY_LOGIN_SUCCESS: 'AUTH_PRIVY_LOGIN_SUCCESS',
  AUTH_PRIVY_LOGIN_FAILURE: 'AUTH_PRIVY_LOGIN_FAILURE',
  AUTH_SESSION_EXPIRED_MODAL_SHOWN: 'AUTH_SESSION_EXPIRED_MODAL_SHOWN',
  AUTH_DIRECTORY_LOGIN_INIT: 'AUTH_DIRECTORY_LOGIN_INIT',
  AUTH_DIRECTORY_LOGIN_SUCCESS: 'AUTH_DIRECTORY_LOGIN_SUCCESS',
  AUTH_DIRECTORY_LOGIN_FAILURE: 'AUTH_DIRECTORY_LOGIN_FAILURE',
  AUTH_PRIVY_LINK_SUCCESS: 'AUTH_PRIVY_LINK_SUCCESS',
  AUTH_PRIVY_UNLINK_EMAIL: 'AUTH_PRIVY_UNLINK_EMAIL',
  AUTH_PRIVY_DELETE_USER: 'AUTH_PRIVY_DELETE_USER',
  AUTH_PRIVY_LINK_ERROR: 'AUTH_PRIVY_LINK_ERROR',
  AUTH_SETTINGS_PRIVY_ACCOUNT_LINK: 'AUTH_SETTINGS_PRIVY_ACCOUNT_LINK',
  SETTINGS_USER_CHANGE_EMAIL_CLICKED: 'AUTH_SETTINGS_EMAIL_UPDATE_CLICKED',
  AUTH_SETTINGS_EMAIL_UPDATE_SUCCESS: 'AUTH_SETTINGS_EMAIL_UPDATE_SUCCESS',
  AUTH_SETTINGS_EMAIL_UPDATE_FAILED: 'AUTH_SETTINGS_EMAIL_UPDATE_FAILED',
  AUTH_SETTINGS_EMAIL_UPDATE_SAME_AS_OLD: 'AUTH_SETTINGS_EMAIL_UPDATE_SAME_AS_OLD',
  AUTH_SIGN_UP_BTN_CLICKED: 'AUTH_SIGN_UP_BTN_CLICKED',
  AUTH_INVALID_USER_MODAL_SHOWN: 'AUTH_INVALID_USER_MODAL_SHOWN',
  AUTH_INVALID_USER_SIGNUP_CLICKED: 'AUTH_INVALID_USER_SIGNUP_CLICKED',
  AUTH_INVALID_USER_TRY_ANOTHER_EMAIL_CLICKED: 'AUTH_INVALID_USER_TRY_ANOTHER_EMAIL_CLICKED',
  AUTH_LINK_ACCOUNT_SUBMIT_CLICKED: 'AUTH_LINK_ACCOUNT_SUBMIT_CLICKED',
  AUTH_LINK_ACCOUNT_CANCEL_CLICKED: 'AUTH_LINK_ACCOUNT_CANCEL_CLICKED',
};

export const TEAMS_ANALYTICS_EVENTS = {
  TEAM_OFFICE_HOURS_FILTER_SELECTED: 'team-office-hours-filter-selected',
  TEAM_FRIENDS_OF_PROTOCOL_FILTER_SELECTED: 'team-friends-of-protocol-filter-selected',
  FILTERS_APPLIED: 'filters-applied',
  TEAM_CLEAR_ALL_FILTERS_APPLIED: 'team-clears-all-filters-applied',
  TEAM_VIEW_FILTER_RESULT_CLICKED: 'team-view-filter-result-clicked',
  TEAM_CLOSE_FILTER_PANEL_CLICKED: 'team-close-filter-panel-clicked',
  TEAMS_SEARCH: 'team-search',
  TEAM_FOCUS_AREA_HELP_CLICKED: 'team-filter-focus-area-help-clicked',
  DIRECTORY_LIST_SORTBY_CHANGED: 'directory-list-sortby-changed',
  TEAMS_VIEW_TYPE_CHANGED: 'team-view-type-changed',
  TEAM_OPEN_FILTER_PANEL_CLICKED: 'team-open-filter-panel-clicked',
  TEAM_CLICKED: 'team-clicked',
  TEAM_PAGINATION_OPTION_CLICKED: 'team-pagination-option-clicked',
  TEAM_EDIT_BY_LEAD: 'team-edit-by-lead',
  TEAM_EDIT_BY_ADMIN: 'team-edit-by-admin',
  // Team viewers page, /teams/{uid}/viewers (LAB-3504)
  TEAM_VIEWERS_PAGE_VIEWED: 'team-viewers-page-viewed',
  TEAM_VIEWERS_MEMBER_CLICKED: 'team-viewers-member-clicked',
  TEAM_VIEWERS_UPDATE_PROFILE_CLICKED: 'team-viewers-update-profile-clicked',
  TEAM_DETAIL_ABOUT_SHOW_MORE_CLICKED: 'team-detail-about-show-more-clicked',
  TEAM_DETAIL_ABOUT_SHOW_LESS_CLICKED: 'team-detail-show-less-clicked',
  TEAM_DETAIL_ABOUT_EDIT_CLICKED: 'team-detail-edit-clicked',
  TEAM_DETAIL_ABOUT_EDIT_CANCEL_CLICKED: 'team-detail-about-edit-cancel-clicked',
  TEAM_DETAIL_ABOUT_EDIT_SAVE_CLICKED: 'team-detail-about-edit-save-clicked',
  TEAM_DETAIL_SHOW_MORE_TECHNOLOGY_CLICKED: 'team-detail-show-more-technology-clicked',
  TEAM_DETAIL_CONTACT_CLICKED: 'team-detail-contact-clicked',
  TEAM_DETAIL_SEE_ALL_PROJECTS_CLICKED: 'team-detail-projects-see-all-clicked',
  TEAM_DETAIL_PROJECT_CLICKED: 'project-clicked',
  TEAM_DETAIL_SEE_ALL_MEMBERS_CLICKED: 'team-detail-members-see-all-clicked',
  TEAM_DETAIL_ADD_PROJECT_CLICKED: 'team-detail-add-project-clicked',
  TEAM_DETAIL_MEMBER_CLICKED: 'team-detail-member-clicked',
  TEAM_DETAIL_SHARE_YOUR_ASKS_CLICKED: 'team-detail-share-your-asks-clicked',
  TEAM_DETAIL_SUBMIT_ASK_CLICKED: 'team-detail-submit-ask-clicked',
  TEAM_DETAIL_EDIT_ASK_CLICKED: 'team-detail-edit-ask-clicked',
  TEAM_DETAIL_UPDATE_ASK_CLICKED: 'team-detail-update-ask-clicked',
  TEAM_DETAIL_DELETE_ASK_CLICKED: 'team-detail-delete-ask-clicked',
  TEAM_DETAIL_DELETE_ASK_CONFIRM_CLICKED: 'team-detail-delete-ask-confirm-clicked',
  TEAM_OFFICEHOURS_CLICKED: 'team-officehours-clicked',
  PROJECT_EDIT_CLICKED: 'project-edit-clicked',
  TEAM_OFFICEHOURS_LOGIN_BTN_CLICKED: 'team-officehours-login-btn-clicked',
  TEAM_DETAIL_ABOUT_SAVE: 'team-detail-about-save',
  TEAM_DETAIL_EDIT_INPUT_CHANGED: 'team-detail-edit-input-changed',
  TEAM_DETAIL_EDIT_FORM_SAVED: 'team-detail-edit-form-saved',
  ON_CLICK_SEE_MORE_BUTTON_IRL_CONTRIBUTIONS: 'on_click_see_more_button_irl_contributions',
  TEAM_DETAILS_ON_CLICK_IRL_CONTRIBUTIONS: 'team-details-on-click-irl-contributions',
  CAROUSEL_PREV_BTN_CLICKED: 'carousel-previous-btn-clicked',
  CAROUSEL_NEXT_BTN_CLICKED: 'carousel-next-btn-clicked',
  CAROUSEL_BTN_CLICKED: 'carousel-btn-clicked',
  ASK_ACTIONS_MENU_OPEN: 'team-ask-actions-menu-open',
  ASK_SECTION_TAB_CLICK: 'team-ask-section-tab-click',
  IS_HOST_TOGGLE_CLICKED: 'team-is-host-toggle-clicked',
  IS_ACTIVE_TOGGLE_CLICKED: 'team-is-active-toggle-clicked',
  IS_SPONSOR_TOGGLE_CLICKED: 'team-is-sponsor-toggle-clicked',

  TEAMS_FILTERS_CHANGE: 'teams-filters-change',
  TEAMS_OH_FILTER_TOGGLED: 'team-office-hours-filter-toggled',
  TEAMS_TAGS_FILTER_SEARCHED: 'team-tags-filter-searched',
  TEAMS_TAGS_FILTER_SELECTED: 'team-tags-filter-selected',
  TEAMS_MEMBERSHIP_SOURCES_FILTER_SEARCHED: 'team-membership-sources-filter-searched',
  TEAMS_MEMBERSHIP_SOURCES_FILTER_SELECTED: 'team-membership-sources-filter-selected',
  TEAMS_FUNDING_STAGE_FILTER_SEARCHED: 'team-funding-stage-filter-searched',
  TEAMS_FUNDING_STAGE_FILTER_SELECTED: 'team-funding-stage-filter-selected',
  TEAMS_TIERS_FILTER_SELECTED: 'team-tiers-filter-selected',
  TEAMS_PRIORITIES_FILTER_SELECTED: 'team-priorities-filter-selected',
  TEAMS_FOLLOWING_TAB_SELECTED: 'teams-following-tab-selected',
  TEAMS_ALL_TAB_SELECTED: 'teams-all-tab-selected',
  TEAMS_FOLLOWING_EMPTY_BROWSE_ALL_CLICKED: 'teams-following-empty-browse-all-clicked',
  TEAM_FOLLOWERS_MODAL_OPENED: 'team-followers-modal-opened',
  TEAM_DETAIL_OPEN_ROLES_VIEW_ALL_CLICKED: 'team-detail-open-roles-view-all-clicked',
  TEAM_DETAIL_CONTACT_SAVE_CLICKED: 'team-detail-contact-save-clicked',
  TEAM_DETAIL_JOB_REFER_EMAIL_SAVED: 'team-detail-job-refer-email-saved',
  TEAM_DETAIL_ENRICHMENT_REVIEWED: 'team-detail-enrichment-reviewed',
  TEAM_DETAIL_STATUS_CHANGED: 'team-detail-status-changed',
  TEAM_ADMIN_REQUEST_SENT: 'team-admin-request-sent',
  TEAM_ADMIN_REQUEST_APPROVED: 'team-admin-request-approved',
  TEAM_ADMIN_REQUEST_DECLINED: 'team-admin-request-declined',
  TEAMS_STATUS_FILTER_SELECTED: 'team-status-filter-selected',
};

export const MEMBER_ANALYTICS_EVENTS = {
  MEMBER_LIST_MEMEBR_CLICKED: 'member-clicked',
  MEMBER_LIST_FILTERS_APPLIED: 'filters-applied',
  MEMBER_ROLE_FILTER_SEARCH_CALLED: 'member-role-filter-search-called',
  MEMBER_ROLE_FILTER_SELECT_ALL: 'member-role-filter-select-all',
  MEMBER_ROLE_FILTER_SEARCH_ERROR: 'member-role-filter-search-error',

  MEMBER_LIST_VIEW_TYPE_CLICKED: 'member-list-view-type-clicked',
  MEMBER_LIST_SEARCH_CLICKED: 'member-list-search-clicked',
  MEMBER_LIST_SORT_CLICKED: 'member-list-sort-clicked',
  MEMBER_LIST_FILTER_TOGGLE_CLICKED: 'member-list-filter-toggle-clicked',
  MEMBER_LIST_FILTER_TAG_SELECTED: 'member-list-filter-tag-selected',
  MEMBER_LIST_FILTER_CLEAR_ALL_CLICKED: 'member-list-filter-clear-all-clicked',
  MEMBER_LIST_VIEW_FILTER_RESULT_CLICKED: 'member-list-view-filter-result-clicked',
  MEMBER_LIST_CLOSE_FILTER_PANEL_CLICKED: 'member-list-close-filter-panel-clicked',

  MEMBER_DETAIL_OFFICEHOURS_CLICKED: 'member-officehours-clicked',
  MEMBER_DETAIL_ADD_OFFICEHOURS_CLICKED: 'member-add-officehours-clicked',
  MEMBER_DETAIL_EDIT_OFFICEHOURS_CLICKED: 'member-edit-officehours-clicked',
  MEMBER_DETAIL_FIX_BROKEN_OFFICEHOURS_LINK_CLICKED: 'member-fix-broken-office-hours-link-clicked',
  MEMBER_DETAIL_BROKEN_OFFICEHOURS_LINK_BOOK_ATTEMPT_CLICKED: 'member-broken-office-hours-link-book-attempt-clicked',
  MEMBER_DETAIL_SUBMIT_UPDATED__OFFICEHOURS: 'member-submit-updated-officehours',
  MEMBER_DETAIL_PROJECT_CONTRIBUTIONS_EDIT: 'member-pr-contributions-edit',
  MEMBER_DETAIL_PROJECT_CONTRIBUTIONS_ADD: 'member-pr-contributions-add',
  MEMBER_DETAIL_GITHUB_PROJECT_VIEW_ALL_CLICKED: 'member-github-project-view-all-clicked',
  MEMBER_DETAIL_GITHUB_PROJECT_ITEM_CLICKED: 'member-github-project-view-item-clicked',
  MEMBER_DETAIL_EDIT_BY_SELF: 'member-edit-by-self',
  MEMBER_DETAIL_EDIT_BY_ADMIN: 'member-edit-by-admin',

  MEMBER_DETAIL_EDIT_PROFILE_CLICKED: 'member-detail-edit-profile-clicked',
  MEMBER_DETAIL_SOCIAL_LINK_CLICKED: 'member-detail-social-link_clicked',
  MEMBER_DETAIL_LEARN_MORE_BTN_CLICKED: 'member-detail-learn-more-btn-clicked',
  MEMBER_DETAIL_TEAMS_SEE_ALL_CLICKED: 'member-detail-teams-see-all-clicked',
  MEMBER_DETAIL_TEAM_CLICKED: 'memeber-detail-team-clicked',
  MEMBER_DETAIL_PROJECT_CONTRIBUTIONS_SEE_ALL_CLICKED: 'member-detail-project-contributions-see-all-clicked',
  MEMBER_DETAIL_PROJECT_CLICKED: 'member-detail-project-clicked',
  MEMBER_DETAIL_GITHUB_HANDLE_UPDATE_CLICKED: 'member-detail-github-handle-update-clicked',
  MEMBER_DETAIL_BIO_READ_MORE_CLICKED: 'member-detail-bio-read-more-clicked',
  MEMBER_DETAIL_BIO_READ_LESS_CLICKED: 'member-detail-bio-read-less-clicked',
  MEMBER_DETAIL_BIO_EDIT_CLICKED: 'member-detail-bio-edit-clicked',
  MEMBER_DETAIL_BIO_EDIT_CANCEL_CLICKED: 'member-detail-bio-edit-cancel-clicked',
  MEMBER_DETAIL_BIO_EDIT_SAVE_CLICKED: 'member-detail-bio-edit-save-clicked',
  MEMBER_DETAIL_BIO_EDIT_RECORD_SAVE: 'member-detail-bio-edit-record-save',
  ON_CLICK_SEE_MORE_BUTTON_IRL_CONTRIBUTIONS: 'on_click_see_more_button_irl_contributions',
  MEMBER_DETAILS_ON_CLICK_IRL_CONTRIBUTIONS: 'member-details-on-click-irl-contributions',

  MEMBER_DETAIL_ADD_EXPERIENCE_CLICKED: 'member_detail_add_experience_clicked',
  MEMBER_DETAIL_SEE_ALL_EXPERIENCE_CLICKED: 'member_detail_see_all_experience_clicked',
  MEMBER_DETAIL_EDIT_EXPERIENCE_CLICKED: 'member_detail_edit_experience_clicked',
  MEMBER_DETAIL_EDIT_EXPERIENCE_SAVE_CLICKED: 'member_detail_edit_experience_save_clicked',
  MEMBER_DETAIL_ADD_EXPERIENCE_SAVE_CLICKED: 'member_detail_add_experience_save_clicked',
  MEMBER_DETAIL_DELETE_EXPERIENCE_SAVE_CLICKED: 'member_detail_delete_experience_save_clicked',

  MEMBER_DETAILS_BY_RECOMMENDATION_EMAIL_LINK: 'recommendation-email-connect_clicked',
  ONBOARDING_EXPLORE_PL_NETWORK_CLICKED: 'onboarding-email-explore-pl-network-clicked',
  ONBOARDING_WIZARD_OPEN: 'onboarding-wizard-open',
  ONBOARDING_WIZARD_CLOSE: 'onboarding-wizard-close',
  ONBOARDING_WIZARD_COMPLETE: 'onboarding-wizard-complete',
  ONBOARDING_WIZARD_FINISH_CLICKED: 'onboarding-wizard-finish-clicked',
  ONBOARDING_WIZARD_NEXT_CLICKED: 'onboarding-wizard-next-clicked',
  ONBOARDING_WIZARD_START_CLICKED: 'onboarding-wizard-start-clicked',
  ONBOARDING_WIZARD_BROWSE_FILES_CLICKED: 'onboarding-wizard-browse-files-clicked',
  ONBOARDING_SUBSCRIBE_TO_RECOMMENDATIONS_CLICKED: 'onboarding-subscribe-to-recommendations-clicked',
  ONBOARDING_CLOSE_SUBSCRIBE_TO_RECOMMENDATIONS_CLICKED: 'onboarding-close-subscribe-to-recommendations-clicked',
  ONBOARDING_GO_TO_COMPLETE_PROFILE_CLICKED: 'onboarding-go-to-complete-profile-clicked',
  ONBOARDING_CLOSE_COMPLETE_PROFILE_CLICKED: 'onboarding-close-complete-profile-clicked',
  ONBOARDING_CONNECT_LINKEDIN_CLICKED: 'onboarding-connect-linkedin-clicked',
  ONBOARDING_CONNECT_LINKEDIN_SUCCESS: 'onboarding-connect-linkedin-success',
  ONBOARDING_CONNECT_LINKEDIN_FAILED: 'onboarding-connect-linkedin-failed',

  INLINE_PROFILE_EDITOR_PROFILE_DETAILS_EDIT_CLICKED: 'inline-profile-editor-profile-details-edit-clicked',
  INLINE_PROFILE_EDITOR_PROFILE_DETAILS_SAVE_CLICKED: 'inline-profile-editor-profile-details-save-clicked',
  INLINE_PROFILE_EDITOR_PRIMARY_TEAM_CHANGED: 'inline-profile-editor-primary-team-changed',
  INLINE_PROFILE_EDITOR_CONTACT_DETAILS_EDIT_CLICKED: 'inline-profile-editor-contact-details-edit-clicked',
  INLINE_PROFILE_EDITOR_CONTACT_DETAILS_SAVE_CLICKED: 'inline-profile-editor-contact-details-save-clicked',
  INLINE_PROFILE_EDITOR_JOB_SEARCH_STATUS_CHANGED: 'inline-profile-editor-job-search-status-changed',

  INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_ADD_CLICKED: 'inline-profile-editor-experience-details-add-clicked',
  INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_SAVE_CLICKED: 'inline-profile-editor-experience-details-save-clicked',
  INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_DELETE_CLICKED: 'inline-profile-editor-experience-details-delete-clicked',
  INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_EDIT_CLICKED: 'inline-profile-editor-experience-details-edit-clicked',

  /* Filling the Experience section from a CV.
     One funnel, so the names read as one: opened → parsed (or empty / failed) →
     saved or cancelled. The two ways a read can come back with nothing are
     separate events on purpose — "the document had no jobs in it" and "the
     request didn't come back" are different problems with different fixes, and
     a single failure event would average them into neither. */
  CV_IMPORT_OPENED: 'cv-import-opened',
  CV_IMPORT_PARSE_SUCCEEDED: 'cv-import-parse-succeeded',
  CV_IMPORT_PARSE_EMPTY: 'cv-import-parse-empty',
  CV_IMPORT_PARSE_FAILED: 'cv-import-parse-failed',
  CV_IMPORT_SAVED: 'cv-import-saved',
  CV_IMPORT_SAVE_FAILED: 'cv-import-save-failed',
  CV_IMPORT_CANCELLED: 'cv-import-cancelled',
  CV_PREVIEW_OPENED: 'cv-preview-opened',
  CV_REMOVED: 'cv-removed',
  CV_REPLACE_STARTED: 'cv-replace-started',
  MEMBER_CUSTOM_SKILL_ADDED: 'member-custom-skill-added',

  INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_ADD_CLICKED: 'inline-profile-editor-contribution-details-add-clicked',
  INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_EDIT_CLICKED: 'inline-profile-editor-contribution-details-edit-clicked',
  INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_DELETE_CLICKED:
    'inline-profile-editor-contribution-details-delete-clicked',
  INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_SAVE_CLICKED: 'inline-profile-editor-contribution-details-save-clicked',

  MEMBERS_FILTERS_CHANGE: 'members-filters-change',
  MEMBERS_OH_FILTER_TOGGLED: 'member-office-hours-filter-toggled',
  MEMBERS_TOPICS_FILTER_SEARCHED: 'member-topics-filter-searched',
  MEMBERS_TOPICS_FILTER_SELECTED: 'member-topics-filter-selected',
  MEMBERS_ROLES_FILTER_SEARCHED: 'member-roles-filter-searched',
  MEMBERS_ROLES_FILTER_SELECTED: 'member-roles-filter-selected',
  MEMBERS_PORTCO_FOUNDER_FILTER_TOGGLED: 'members-portco-founder-filter-toggled',
  MEMBERS_PORTCO_FOUNDER_FILTER_VISIBLE: 'members-portco-founder-filter-visible',

  MEMBER_DETAILS_ON_CLICK_BOOK_WITH_OTHER: 'member-detail-members-open-to-connect-button-clicked',

  // Profile edit actions
  MEMBER_DETAIL_ADD_YOUR_ROLE_CLICKED: 'member-detail-add-your-role-clicked',
  MEMBER_DETAIL_ADD_YOUR_LOCATION_CLICKED: 'member-detail-add-your-location-clicked',
  MEMBER_DETAIL_ADD_TEAM_DROPDOWN_CLICKED: 'member-detail-add-team-dropdown-clicked',
  MEMBER_DETAIL_ADD_TEAM_MODAL_CANCEL: 'member-detail-add-team-modal-cancel',
  MEMBER_DETAIL_ADD_TEAM_MODAL_SUBMIT: 'member-detail-add-team-modal-submit',
  MEMBER_DETAIL_PRIMARY_ROLE_SELECTED: 'member-detail-primary-role-selected',
  MEMBER_DETAIL_PRIMARY_TEAM_SELECTED: 'member-detail-primary-team-selected',

  // Member viewers page, /members/{uid}/viewers (LAB-3547)
  MEMBER_VIEWERS_PAGE_VIEWED: 'member-viewers-page-viewed',
  MEMBER_VIEWERS_MEMBER_CLICKED: 'member-viewers-member-clicked',
  MEMBER_VIEWERS_UPDATE_PROFILE_CLICKED: 'member-viewers-update-profile-clicked',

  // Signup actions
  SIGNUP_ADD_TEAM_DROPDOWN_CLICKED: 'signup-add-team-dropdown-clicked',
};

export const UNIFIED_SEARCH_ANALYTICS_EVENTS = {
  AUTOCOMPLETE_SEARCH: 'unified-search-autocomplete-search-requested',
  FULL_SEARCH: 'unified-search-search-requested',
  SEARCH_RESULT_CLICK: 'unified-search-result-clicked',
  FULL_SEARCH_OPEN: 'unified-search-modal-open',
  RECENT_SEARCH_CLICK: 'unified-search-recent-clicked',
  RECENT_SEARCH_DELETE_CLICK: 'unified-search-recent-delete-clicked',
  AI_CONVERSATION_HISTORY_CLICK: 'unified-search-ai-conversation-history-clicked',
  AI_CONVERSATION_HISTORY_OPEN_CLICK: 'unified-search-ai-conversation-history-open-clicked',
  AI_QUERY_SUBMITTED: 'unified-search-ai-query-submitted',
  EMAIL_QUERY_SUBMITTED: 'unified-search-email-query-submitted',
  AI_WEB_SOURCES_SHOWN: 'unified-search-ai-web-sources-shown',
  AI_WEB_SOURCE_CLICKED: 'unified-search-ai-web-source-clicked',
};

export const FORUM_ANALYTICS_EVENTS = {
  TOPIC_CLICKED: 'forum-topic-clicked',
  SORT_SELECTED: 'forum-sort-selected',
  CREATE_POST_CLICKED: 'forum-create-post-clicked',
  CREATE_POST_SUBMIT: 'forum-create-post-submit',
  CREATE_POST_CANCEL: 'forum-create-post-cancel',
  POST_CLICKED: 'forum-post-clicked',
  POST_LIKED: 'forum-post-like-clicked',
  COMMENT_INPUT_CLICKED: 'forum-comment-input-clicked',
  POST_COMMENT_SUBMIT: 'forum-post-comment-submit',
  POST_COMMENT_CANCEL: 'forum-post-comment-cancel',
  POST_COMMENT_NOTIFICATION_SETTINGS_CLICKED: 'forum-post-comment-notification-settings-clicked',
  POST_COMMENT_REPLY_CLICKED: 'forum-post-comment-reply-clicked',
  POST_EDIT_CLICKED: 'forum-post-edit-clicked',
  EDIT_POST_SUBMIT: 'forum-edit-post-submit',
  EDIT_POST_CANCEL: 'forum-edit-post-cancel',
  COMMENT_DELETE_CLICKED: 'forum-comment-delete-clicked',
  COMMENT_DELETE_CONFIRMED: 'forum-comment-delete-confirmed',
  COMMENT_DELETE_FAILED: 'forum-comment-delete-failed',
  DIGEST_EMAIL_POST_CLICKED: 'forum-digest-email-post-clicked',
  DIGEST_EMAIL_NEWS_CLICKED: 'forum-digest-email-news-clicked',
  DIGEST_EMAIL_SEE_ALL_NEWS_CLICKED: 'forum-digest-email-see-all-news-clicked',
  COMMENT_NOTIFICATION_EMAIL_LINK_CLICKED: 'forum-comment-notification-email-link-clicked',
  COMMENT_NOTIFICATION_EMAIL_REPLY_CLICKED: 'forum-comment-notification-email-reply-clicked',
  MENTION_INITIATED: 'forum-mention-initiated',
  MENTION_SEARCH: 'forum-mention-search',
  MENTION_SELECTED: 'forum-mention-selected',
  MEMBER_PROFILE_FORUM_ACTIVITY_TAB_CLICKED: 'member-profile-forum-activity-tab-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_SHOW_ALL_CLICKED: 'member-profile-forum-activity-show-all-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_MODAL_OPENED: 'member-profile-forum-activity-modal-opened',
  MEMBER_PROFILE_FORUM_ACTIVITY_MODAL_CLOSED: 'member-profile-forum-activity-modal-closed',
  MEMBER_PROFILE_FORUM_ACTIVITY_POST_CARD_CLICKED: 'member-profile-forum-activity-post-card-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_COMMENT_CARD_CLICKED: 'member-profile-forum-activity-comment-card-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_START_DISCUSSION_CLICKED: 'member-profile-forum-activity-start-discussion-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_BROWSE_DISCUSSIONS_CLICKED: 'member-profile-forum-activity-browse-discussions-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_SIGN_IN_CLICKED: 'member-profile-forum-activity-sign-in-clicked',
  MEMBER_PROFILE_FORUM_ACTIVITY_SIGN_UP_CLICKED: 'member-profile-forum-activity-sign-up-clicked',
  BANNER_DISMISSED: 'forum-banner-dismissed',
};

export const IRL_ANALYTICS_EVENTS = {};

export const HOME_ANALYTICS_EVENTS = {
  FOCUS_AREA_TEAMS_CLICKED: 'focus-teams-clicked',
  FOCUS_AREA_PROJECT_CLICKED: 'focus-project-clicked',
  FOCUS_AREA_PROTOCOL_LABS_VISION_URL_CLICKED: 'focus-area-protocol-labs-vision-url-clicked',

  FEATURED_SUBMIT_REQUEST_CLICKED: 'featured-submit-request-clicked',
  FEATUTRED_MEMBER_CARD_CLICKED: 'featured-member-card-clicked',
  FEATUTRED_TEAM_CARD_CLICKED: 'featured-team-card-clicked',
  FEATURED_IRL_CARD_CLICKED: 'featured-irl-card-clicked',
  FEATURED_PROJECT_CARD_CLICKED: 'featured-project-card-clicked',
  FEATURED_LOCATION_CARD_CLICKED: 'featured-location-card-clicked',
  FEATURED_MEMBER_BIO_SEE_MORE_CLICKED: 'featured-member-bio-see-more-clicked',
  FEATURED_MEMBER_BIO_POPUP_VIEW_PROFILE_BTN_CLICKED: 'featured-member-bio-popup-view-profile-btn-clicked',

  DISCOVER_CAROUSEL_ACTIONS_CLICKED: 'discover-carousel-actions-clicked',
  DISCOVER_CARD_CLICKED: 'discover-card-clicked',
  DISCOVER_HUSKY_AI_CLICKED: 'discover-husky-ai-clicked',
  FEATURED_FILTER_CLICKED: 'home_featured_filter_click',
  WELCOME_SIGNIN_CLICKED: 'home-welcome-signin-clicked',

  // The new Home (LAB-3070 / LAB-3072).
  AUTH_DOOR_CLICKED: 'home-auth-door-clicked',
  NEWS_PICK_CLICKED: 'home-news-pick-clicked',
  ROLE_CLICKED: 'home-role-clicked',
  EVENT_CLICKED: 'home-event-clicked',
  FOCUS_AREA_CLICKED: 'home-focus-area-clicked',
  SEE_ALL_CLICKED: 'home-see-all-clicked',
  // The signed-in Home (LAB-3125).
  DEAL_CLICKED: 'home-deal-clicked',
  FEED_TAG_SCOPE_CHANGED: 'home-feed-tag-scope-changed',
};

export const TEAM_NEWS_ANALYTICS_EVENTS = {
  TEAM_NEWS_CREATE_CLICKED: 'team-news-create-clicked',
  TEAM_NEWS_CREATE_POST_SUBMITTED: 'team-news-create-post-submitted',
  TEAM_NEWS_TAB_CLICKED: 'team-news-tab-clicked',
  TEAM_NEWS_CATEGORY_CLICKED: 'team-news-category-clicked',
  TEAM_NEWS_SORT_CHANGED: 'team-news-sort-changed',
  TEAM_NEWS_LOAD_MORE_CLICKED: 'team-news-load-more-clicked',
  TEAM_NEWS_VIEW_ALL_CLICKED: 'team-news-view-all-clicked',
  // The other exit from a team-scoped news list: "View all news" stays inside
  // the team, this one widens to the whole network feed. Two different intents
  // sitting on one row, so they need two events to be told apart.
  TEAM_NEWS_ALL_NETWORK_UPDATES_CLICKED: 'team-news-all-network-updates-clicked',
  TEAM_NEWS_COUNT_CHIP_CLICKED: 'team-news-count-chip-clicked',
  // Denominator for COUNT_CHIP_CLICKED — without it a low click count can't be
  // told apart from a chip nobody saw.
  TEAM_NEWS_COUNT_CHIP_SHOWN: 'team-news-count-chip-shown',
  TEAM_NEWS_FOR_YOU_UPDATE_PROFILE_CLICKED: 'team-news-for-you-update-profile-clicked',
  TEAM_NEWS_FOR_YOU_TUNE_CLICKED: 'team-news-for-you-tune-clicked',
  // The Home row for a member For You cannot match yet (LAB-3080). Shown is the
  // denominator for the click; the click is not the hint's Update event.
  TEAM_NEWS_FOR_YOU_SETUP_SHOWN: 'team-news-for-you-setup-shown',
  TEAM_NEWS_FOR_YOU_SETUP_CLICKED: 'team-news-for-you-setup-clicked',
  // The Home tag card (LAB-3250): the member's default news tags, to approve or change. Shown is the denominator.
  TEAM_NEWS_TAGS_CARD_SHOWN: 'team-news-tags-card-shown',
  TEAM_NEWS_TAGS_CARD_TAG_TOGGLED: 'team-news-tags-card-tag-toggled',
  TEAM_NEWS_TAGS_CARD_APPROVED: 'team-news-tags-card-approved',
  TEAM_NEWS_TAGS_CARD_SAVED: 'team-news-tags-card-saved',
  TEAM_NEWS_TAGS_CARD_SEE_ALL_CLICKED: 'team-news-tags-card-see-all-clicked',
  // A `#tag` on a Home story narrows the feed to that tag (LAB-3010); cleared by
  // the filter chip's × or by clicking the active tag again.
  TEAM_NEWS_TAG_FILTER_APPLIED: 'team-news-tag-filter-applied',
  TEAM_NEWS_TAG_FILTER_CLEARED: 'team-news-tag-filter-cleared',
  TEAM_NEWS_SHOW_MORE_CLICKED: 'team-news-show-more-clicked',
  TEAM_NEWS_CARD_CLICKED: 'team-news-card-clicked',
  TEAM_NEWS_DETAIL_MODAL_OPENED: 'team-news-detail-modal-opened',
  TEAM_NEWS_SHARED: 'team-news-shared',
  TEAM_NEWS_SOURCES_EXPANDED: 'team-news-sources-expanded',
  TEAM_NEWS_SOURCE_LINK_CLICKED: 'team-news-source-link-clicked',
  TEAM_NEWS_SEARCH_REQUESTED: 'team-news-search-requested',
  TEAM_NEWS_UPVOTE_TOGGLED: 'team-news-upvote-toggled',
  TEAM_NEWS_UPVOTE_FAILED: 'team-news-upvote-failed',
  TEAM_NEWS_TEAMS_TO_FOLLOW_VIEWED: 'team-news-teams-to-follow-viewed',
  TEAM_NEWS_TEAMS_TO_FOLLOW_HIDDEN: 'team-news-teams-to-follow-hidden',
  TEAM_NEWS_POPULAR_CARD_VIEWED: 'team-news-popular-card-viewed',
  TEAM_NEWS_POPULAR_STORY_CLICKED: 'team-news-popular-story-clicked',
  TEAM_NEWS_POPULAR_STORY_SCROLL_SUCCEEDED: 'team-news-popular-story-scroll-succeeded',
  TEAM_NEWS_POPULAR_STORY_FALLBACK_OPENED: 'team-news-popular-story-fallback-opened',
  // Top-stories band above the feed. VIEWED is the denominator CLICKED needs —
  // without it a low click count can't be told apart from a block nobody saw.
  TEAM_NEWS_TOP_STORIES_BLOCK_VIEWED: 'team-news-top-stories-block-viewed',
  TEAM_NEWS_TOP_STORY_CLICKED: 'team-news-top-story-clicked',
  // Supporting kinds in the feed. Both carry `position` so a card that only
  // ever converts from the first slot can be told from one that converts anywhere.
  // Denominator for HIRING_ROLE_CLICKED / HIRING_VIEW_ALL_CLICKED — without it a
  // low click count can't be told apart from a card nobody saw.
  TEAM_NEWS_FEED_HIRING_CARD_VIEWED: 'team-news-feed-hiring-card-viewed',
  TEAM_NEWS_FEED_HIRING_ROLE_CLICKED: 'team-news-feed-hiring-role-clicked',
  TEAM_NEWS_FEED_HIRING_VIEW_ALL_CLICKED: 'team-news-feed-hiring-view-all-clicked',
  TEAM_NEWS_FEED_DEAL_CLICKED: 'team-news-feed-deal-clicked',
  // Feed social layer (forum posts in the feed + feed-only comments).
  TEAM_NEWS_FEED_FORUM_POST_CARD_CLICKED: 'team-news-feed-forum-post-card-clicked',
  TEAM_NEWS_FEED_FORUM_POST_MODAL_OPENED: 'team-news-feed-forum-post-modal-opened',
  TEAM_NEWS_FEED_FORUM_POST_LIKE_TOGGLED: 'team-news-feed-forum-post-like-toggled',
  TEAM_NEWS_FEED_FORUM_POST_SHARED: 'team-news-feed-forum-post-shared',
  TEAM_NEWS_FEED_COMMENT_THREAD_TOGGLED: 'team-news-feed-comment-thread-toggled',
  TEAM_NEWS_FEED_COMMENT_SUBMITTED: 'team-news-feed-comment-submitted',
  TEAM_NEWS_FEED_COMMENT_MENTION_SELECTED: 'team-news-feed-comment-mention-selected',
  // Failure and drop-off paths. Every other feed event fires on a completed
  // action, so without these the members the product refuses are invisible.
  TEAM_NEWS_FEED_COMMENT_FAILED: 'team-news-feed-comment-failed',
  TEAM_NEWS_FEED_COMMENT_DELETED: 'team-news-feed-comment-deleted',
  TEAM_NEWS_FEED_COMMENT_DELETE_FAILED: 'team-news-feed-comment-delete-failed',
  TEAM_NEWS_FEED_COMMENT_SIGNIN_CLICKED: 'team-news-feed-comment-signin-clicked',
  TEAM_NEWS_FEED_COMMENT_LOAD_FAILED: 'team-news-feed-comment-load-failed',
  TEAM_NEWS_FEED_COMMENT_RETRY_CLICKED: 'team-news-feed-comment-retry-clicked',
  TEAM_NEWS_FEED_COMMENT_LINK_CLICKED: 'team-news-feed-comment-link-clicked',
  TEAM_NEWS_FEED_COMMENT_MENTION_CLICKED: 'team-news-feed-comment-mention-clicked',
  TEAM_NEWS_FEED_FORUM_POST_LIKE_FAILED: 'team-news-feed-forum-post-like-failed',
};

export const FOLLOW_ANALYTICS_EVENTS = {
  TEAM_FOLLOWED: 'team-news-team-followed',
  TEAM_UNFOLLOWED: 'team-news-team-unfollowed',
  TEAM_FOLLOW_FAILED: 'team-follow-failed',
};

/** The suggestion rail on member and team profiles (LAB-3798). Kinds, counts, positions and a boolean only. */
export const PROFILE_SUGGESTIONS_ANALYTICS_EVENTS = {
  VIEWED: 'profile-suggestions-viewed',
  CLICKED: 'profile-suggestion-clicked',
};

export const INTRO_REQUEST_ANALYTICS_EVENTS = {
  BUTTON_SHOWN: 'intro-request-button-shown',
  DIALOG_OPENED: 'intro-request-dialog-opened',
  DIALOG_CLOSED: 'intro-request-dialog-closed',
  SUBMIT_FAILED: 'intro-request-submit-failed',
  ASK_SUBMITTED: 'ask-submitted',
};

/** LabOS agent v0 events (LAB-3297, Dana's S0 spec with the v0 addendum). Lengths, counts and enums only. */
export const LABOS_AGENT_ANALYTICS_EVENTS = {
  DOCK_OPENED: 'agent-dock-opened',
  DOCK_CLOSED: 'agent-dock-closed',
  MESSAGE_SENT: 'agent-message-sent',
  ANSWER_SHOWN: 'agent-answer-shown',
  ANSWER_FAILED: 'agent-answer-failed',
  SOURCE_CLICKED: 'agent-source-clicked',
  ACTION_PROPOSED: 'agent-action-proposed',
  ACTION_CONFIRMED: 'agent-action-confirmed',
  ACTION_CANCELLED: 'agent-action-cancelled',
  ACTION_FAILED: 'agent-action-failed',
  /** LAB-3429: the "AI agent chat" header action. The name keeps the code name (`ai-search`). */
  OPEN_AI_SEARCH_CLICKED: 'agent-open-ai-search-clicked',
  /** LAB-3429: the member resized the agent slot (a drag, a key, or a reset). */
  PANEL_RESIZED: 'agent-panel-resized',
  /** LAB-3485: the member opened an answer's sources list (the "N sources" pill). */
  SOURCES_OPENED: 'agent-sources-opened',
};

export const AFFINITY_ANALYTICS_EVENTS = {
  RELATIONSHIP_REFRESH_CLICKED: 'affinity-relationship-refresh-clicked',
  RELATIONSHIP_REFRESH_SUCCEEDED: 'affinity-relationship-refresh-succeeded',
  RELATIONSHIP_REFRESH_FAILED: 'affinity-relationship-refresh-failed',
};

export const TEAM_PITCH_ANALYTICS = {
  ON_PAGE_OPENED: 'team-pitch-page-opened',
  ON_TIME_ON_PAGE: 'team-pitch-time-on-page',
  ON_CONFIDENTIALITY_MODAL_SUBMITTED: 'team-pitch-confidentiality-modal-submitted',
  ON_CONFIDENTIALITY_MODAL_CLOSED: 'team-pitch-confidentiality-modal-closed',
  ON_LOGIN_CLICKED: 'team-pitch-login-clicked',
  ON_INVESTOR_PROFILE_CTA_CLICKED: 'team-pitch-investor-profile-cta-clicked',
  ON_CONTACT_SUPPORT_CLICKED: 'team-pitch-contact-support-clicked',
  ON_RESTRICTED_ACCESS_SUPPORT_CLICKED: 'team-pitch-restricted-access-support-clicked',
  ON_SPOTLIGHT_TEAM_LINK_CLICKED: 'team-pitch-spotlight-team-link-clicked',
  ON_SPOTLIGHT_MEMBER_PROFILE_LINK_CLICKED: 'team-pitch-spotlight-member-profile-link-clicked',
  ON_TEAM_CARD_VIEWED: 'team-pitch-team-card-viewed',
  ON_TEAM_CARD_CLICKED: 'team-pitch-team-card-clicked',
  ON_DECK_VIEWED: 'team-pitch-deck-viewed',
  ON_VIDEO_VIEWED: 'team-pitch-video-viewed',
  ON_VIDEO_WATCH_TIME: 'team-pitch-video-watch-time',
  ON_CONNECT_CLICKED: 'team-pitch-connect-clicked',
  ON_INVEST_CLICKED: 'team-pitch-invest-clicked',
  ON_INTRO_CLICKED: 'team-pitch-intro-clicked',
  ON_INTRO_CANCEL_CLICKED: 'team-pitch-intro-cancel-clicked',
  ON_INTRO_CONFIRM_CLICKED: 'team-pitch-intro-confirm-clicked',
  ON_GIVE_FEEDBACK_CLICKED: 'team-pitch-give-feedback-clicked',
  ON_FEEDBACK_SUBMITTED: 'team-pitch-feedback-submitted',
  ON_EDIT_PROFILE_CLICKED: 'team-pitch-edit-profile-clicked',
  ON_SAVE_PROFILE_CLICKED: 'team-pitch-save-profile-clicked',
  ON_CANCEL_PROFILE_CLICKED: 'team-pitch-cancel-profile-clicked',
  ON_MATERIAL_UPLOAD_STARTED: 'team-pitch-material-upload-started',
  ON_MATERIAL_UPLOAD_SUCCESS: 'team-pitch-material-upload-success',
  ON_MATERIAL_UPLOAD_FAILED: 'team-pitch-material-upload-failed',
  ON_MATERIAL_DELETED: 'team-pitch-material-deleted',
  ON_MATERIAL_VIEWED: 'team-pitch-material-viewed',
  ON_PROFILE_READY: 'team-pitch-profile-ready',
};

/** The event drawer (LAB-3211 / LAB-3216). Each event carries `event_uid`. */
export const EVENT_DRAWER_ANALYTICS = {
  ON_EVENT_DRAWER_OPENED: 'event-drawer-opened',
  ON_EVENT_GOING_MARKED: 'event-going-marked',
  ON_EVENT_NOT_GOING_MARKED: 'event-not-going-marked',
  ON_EVENT_PLANS_SAVED: 'event-plans-saved',
  ON_EVENT_ATTENDEES_OPENED: 'event-attendees-opened',
  // LAB-3361: the drawer's toolbar.
  ON_EVENT_LINK_COPIED: 'event-drawer-link-copied',
  ON_EVENT_EVENTS_APP_OPENED: 'event-drawer-events-app-opened',
  ON_EVENT_DRAWER_STEPPED: 'event-drawer-stepped',
  /** LAB-3639: a matched host's profile link, in the drawer's "Hosted by" or on a Who hosts row. */
  ON_EVENTS_HOST_LINK_CLICKED: 'events-host-link-clicked',
  /** The owner's "Add event" on their profile (LAB-3218). */
  ON_PROFILE_EVENT_ADD_CLICKED: 'profile-event-add-clicked',
  /** The owner removed an event from the ⋯ menu on their profile (LAB-3218). */
  ON_PROFILE_EVENT_REMOVED: 'profile-event-removed',
};

/** The native All Events page (LAB-3247). Fired on a member's own change, never on landing from a link. */
export const ALL_EVENTS_ANALYTICS = {
  // LAB-3352: the Embed link, and loads of the embed page.
  ON_EVENTS_EMBED_LINK_COPIED: 'events-embed-link-copied',
  ON_EVENTS_EMBED_VIEWED: 'events-embed-viewed',
  // LAB-3365: Copy code in the Embed dialog.
  ON_EVENTS_EMBED_CODE_COPIED: 'events-embed-code-copied',
  ON_EVENTS_VIEW_CHANGED: 'events-view-changed',
  // LAB-3418: Live & upcoming | Past.
  ON_EVENTS_WHEN_CHANGED: 'events-when-changed',
  // LAB-3418: Past's year.
  ON_EVENTS_YEAR_CHANGED: 'events-year-changed',
  ON_EVENTS_FILTERS_APPLIED: 'events-filters-applied',
  ON_EVENTS_CITY_SELECTED: 'events-city-selected',
  // LAB-3394: setting the location from Near you.
  ON_EVENTS_LOCATION_DIALOG_OPENED: 'events-location-dialog-opened',
  ON_EVENTS_LOCATION_SAVED: 'events-location-saved',
  // LAB-3823: the Submissions menu in the sticky bars, and "My submissions" in it.
  ON_EVENTS_SUBMISSIONS_MENU_OPENED: 'events-submissions-menu-opened',
  ON_EVENTS_MY_SUBMISSIONS_CLICKED: 'events-my-submissions-clicked',
  // LAB-3576: the recent past unfolded above Today, and the side column's cards.
  ON_EVENTS_PAST_UNFOLDED: 'events-past-unfolded',
  ON_EVENTS_SIDE_CARD_CLICKED: 'events-side-card-clicked',
  // LAB-3823: the same cards as tiles above the list below 1200px.
  ON_EVENTS_SIDE_TILE_OPENED: 'events-side-tile-opened',
  // LAB-3646: the Event contributors page (/events/contributors) and its tiles on All Events.
  ON_EVENTS_CONTRIBUTORS_TAB_CHANGED: 'events-contributors-tab-changed',
  ON_EVENTS_CONTRIBUTORS_FILTER_APPLIED: 'events-contributors-filter-applied',
  ON_EVENTS_CONTRIBUTORS_CARD_CLICKED: 'events-contributors-card-clicked',
  ON_EVENTS_CONTRIBUTORS_TILE_CLICKED: 'events-contributors-tile-clicked',
  // LAB-3663: calendars. Created, edited and deleted from the calendar modal; followed and unfollowed from a header or a
  // calendar page; "Save as calendar" opened from the view header or the chips bar.
  ON_EVENTS_CALENDAR_CREATED: 'events-calendar-created',
  ON_EVENTS_CALENDAR_EDITED: 'events-calendar-edited',
  ON_EVENTS_CALENDAR_DELETED: 'events-calendar-deleted',
  ON_EVENTS_CALENDAR_FOLLOWED: 'events-calendar-followed',
  ON_EVENTS_CALENDAR_UNFOLLOWED: 'events-calendar-unfollowed',
  ON_EVENTS_CALENDAR_SAVE_OPENED: 'events-calendar-save-opened',
  // LAB-3667: the Calendars page and a calendar's own page (focus area or custom) viewed; on a calendar's page, Share's
  // Copy link and Embed on a website.
  ON_EVENTS_CALENDARS_PAGE_VIEWED: 'events-calendars-page-viewed',
  ON_EVENTS_CALENDAR_VIEWED: 'events-calendar-viewed',
  ON_EVENTS_CALENDAR_LINK_COPIED: 'events-calendar-link-copied',
  ON_EVENTS_CALENDAR_EMBED_OPENED: 'events-calendar-embed-opened',
  // LAB-3654: "N teams" or "N people" in the header's description.
  ON_EVENTS_LEDE_CONTRIBUTORS_CLICKED: 'events-lede-contributors-clicked',
};

/** Submitting and managing events in LabOS: the submit form, the edit page and My Submissions. */
export const EVENTS_SUBMIT_ANALYTICS = {
  ON_EVENTS_SUBMIT_FORM_OPENED: 'events-submit-form-opened',
  ON_EVENTS_SUBMIT_FORM_SUBMITTED: 'events-submit-form-submitted',
  ON_EVENTS_SUBMIT_FORM_FAILED: 'events-submit-form-failed',
  ON_EVENTS_MY_SUBMISSIONS_OPENED: 'events-my-submissions-opened',
  ON_EVENTS_EVENT_EDITED: 'events-event-edited',
  ON_EVENTS_EVENT_DELETED: 'events-event-deleted',
};

export const EVENTS_ANALYTICS = {
  EVENTS_PAGE_IRL_CARD_CLICKED: 'events-page-irl-card-clicked',
  EVENTS_PAGE_EVENT_CARD_CLICKED: 'events-page-event-card-clicked',
  EVENTS_PAGE_SCHEDULE_SECTION_VIEW_EVENTS_BUTTON_CLICKED: 'events-page-schedule-section-view-events-button-clicked',
  EVENTS_PAGE_SCHEDULE_SECTION_SUBMIT_EVENT_BUTTON_CLICKED: 'events-page-schedule-section-submit-event-button-clicked',
  EVENTS_PAGE_SCHEDULE_BUTTON_CLICKED: 'events-page-schedule-button-clicked',
  EVENTS_PAGE_VIEW_ALL_EVENTS_CLICKED: 'events-page-view-all-events-clicked',
  EVENTS_PAGE_CAROUSEL_LEFT_CLICKED: 'events-page-carousel-left-clicked',
  EVENTS_PAGE_CAROUSEL_RIGHT_CLICKED: 'events-page-carousel-right-clicked',
  EVENTS_PAGE_CONTRIBUTOR_LIST_CLICKED: 'events-page-contributor-list-clicked',
  EVENTS_PAGE_VIEW_ALL_GATHERINGS_CLICKED: 'events-page-view-all-gatherings-clicked',
  EVENTS_PAGE_CONTRIBUTOR_CLICKED: 'events-page-contributor-clicked',
  EVENTS_PAGE_ASK_HUSKY_BUTTON_CLICKED: 'events-page-ask-husky-button-clicked',
  EVENTS_PAGE_SUBSCRIBE_FOR_UPDATES_BUTTON_CLICKED: 'events-page-subscribe-for-updates-button-clicked',
  EVENTS_PAGE_CONTRIBUTE_MODAL_CLOSE_BUTTON_CLICKED: 'events-page-contribute-modal-close-button-clicked',
  EVENTS_PAGE_CONTRIBUTING_TEAM_CLICKED: 'events-page-contributing-team-clicked',
  UPCOMING_EVENTS_WIDGET_SHOW_ALL_CLICKED: 'onboarding-upcoming-events-widget-show-all-clicked',
  UPCOMING_EVENTS_WIDGET_DISMISS_CLICKED: 'onboarding-upcoming-events-widget-dismiss-clicked',
  UPCOMING_EVENTS_WIDGET_ITEM_CLICKED: 'onboarding-upcoming-events-widget-item-clicked',
};

export const HOME = {
  TRIGGER_FOCUS_AREA_DIALOG: 'trigger-focus-area-dialog',
};

export const SORT_OPTIONS = {
  DEFAULT: 'Name,default',
  ASCENDING: 'Name,asc',
  DESCENDING: 'Name,desc',
};

export const TECHNOLOGIES = ['Filecoin', 'IPFS', 'libp2p', 'IPLD', 'drand', 'FVM', 'SourceCred'];

export const URL_QUERY_VALUE_SEPARATOR = '|';

export const PRIVATE_FILTERS = ['region', 'country', 'metroArea'];

export const VIEW_TYPE_OPTIONS = {
  GRID: 'Grid View',
  LIST: 'List View',
};

export const SORT_ICONS = [
  {
    name: 'Name,asc',
    label: 'Ascending',
    selectedIcon: '/icons/ascending-selected.svg',
    deselectIcon: '/icons/ascending-black.svg',
  },
  {
    name: 'Name,desc',
    label: 'Descending',
    selectedIcon: '/icons/descending-selected.svg',
    deselectIcon: '/icons/descending-black.svg',
  },
];

export const FOCUS_AREAS_FILTER_KEYS = {
  projects: 'projectAncestorFocusAreas',
  teams: 'teamAncestorFocusAreas',
};

export const ITEMS_PER_PAGE = 50;
export const INITIAL_ITEMS_PER_PAGE = 50;

export const ENROLLMENT_TYPE = {
  MEMBER: 'MEMBER',
  TEAM: 'TEAM',
};

export const ADMIN_ROLE = 'DIRECTORYADMIN';

export const AIRTABLE_REGEX = /^rec[A-Za-z0-9]{14}/;
export const LINKEDIN_URL_REGEX = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in|profile|company)\/([a-zA-Z0-9-_]+)/;
export const TWITTER_URL_REGEX = /(?:twitter|x)\.com\/([^/]+)/;
export const GITHUB_URL_REGEX = /github\.com\/([^/]+)/;
export const TELEGRAM_URL_REGEX = /t\.me\/([^/]+)/;
export const DISCORD_URL_REGEX = /discord\.(?:com|gg)\/(?:users\/)?([^/\s]+)/;
export const BLUESKY_URL_REGEX = /^\s*(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/@?([^/?#\s]+)/i;
export const CRUNCHBASE_URL_REGEX = /^\s*(?:https?:\/\/)?(?:www\.)?crunchbase\.com\/organization\/([^/?#\s]+)/i;
export const EMAIL_REGEX = /^(([^<>()[\].,;:\s@"]+(\.[^<>()[\].,;:\s@"]+)*)|(".+"))@(([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})$/;

export const LEARN_MORE_URL =
  'https://protosphere.plnetwork.io/posts/Office-Hours-Guidelines-and-Tips-clsdgrbkk000ypocoqsceyfaq';
const DEFAULT_PRIVACY_VISIBILITY = true;

export const PRIVACY_CONSTANTS = {
  CONTACT_DETAILS: 'Contact Details',
  SHOW_EMAIL: 'Show Email',
  EMAIL_HELP_TXT: 'Enabling this will display your email to all logged in members ',
  SHOW_GITHUB: 'Show GitHub',
  GH_HELP_TXT: 'Enabling this will display your GitHub handle to all logged in members',
  SHOW_TELEGRAM: 'Show Telegram',
  TELEGRAM_HELP_TXT: 'Enabling this will display your Telegram handle to all logged in members',
  SHOW_LIN_PFL: 'Show LinkedIn Profile',
  LIN_HELP_TXT: 'Enabling this will display your LinkedIn Profile link to all logged in members',
  SHOW_DISCORD: 'Show Discord',
  DISCORD_HLP_TXT: 'Enabling this will display your Discord handle link to all logged in members',
  OPEN_TO_COLLABORATE: 'Open to collborate',
  OTC_HELP_TXT: 'Enabling this will let the members know your collaboration logged in status',
  SHOW_TWITTER: 'Show Twitter',
  TWITTER_HELP_TXT: 'Enabling this will display your Twitter Handle to all logged in members ',
  SHOW_GH_PJCTS: 'Show my GitHub Projects',
  GH_PJCTS_HELP_TXT: 'Control visibility of your GitHub projects',
  PROFILE: 'Profile',
  DEFAULT_SETTINGS: {
    showEmail: DEFAULT_PRIVACY_VISIBILITY,
    showGithubHandle: DEFAULT_PRIVACY_VISIBILITY,
    showTelegram: DEFAULT_PRIVACY_VISIBILITY,
    showLinkedin: DEFAULT_PRIVACY_VISIBILITY,
    showDiscord: DEFAULT_PRIVACY_VISIBILITY,
    showGithubProjects: DEFAULT_PRIVACY_VISIBILITY,
    showTwitter: DEFAULT_PRIVACY_VISIBILITY,
    showBluesky: DEFAULT_PRIVACY_VISIBILITY,
  },
};

export const ROLE_FILTER_QUERY_NAME = 'memberRoles';
export const OFFICE_HOURS_MSG = 'Schedule a one on one office hours discussion with';
export const TEAM_OFFICE_HOURS_MSG = 'Join office hours discussion with';

export const PROJECT_FORM_STEPS = ['General', 'Contributors', 'KPIs', 'Additional Details'];
export const TEAM_FORM_STEPS = ['Basic', 'Project Details', 'Social'];

export const EVENT_TYPE = {
  INVITE_ONLY: 'INVITE_ONLY',
  PUBLIC: 'PUBLIC',
};

export const OH_GUIDELINE_URL =
  'https://protosphere.plnetwork.io/posts/Office-Hours-Guidelines-and-Tips-clsdgrbkk000ypocoqsceyfaq';

export const ChangeLogList = [
  {
    title: 'Version 4.6.3 - Candidates, Saved Roles & AI Search',
    tag: 'New Feature',
    date: '25, Sep 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Candidates</span> - Team leads can see who applied and who's interested on each open role, open a profile, and mark them reviewed.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Save a role</span> - Bookmark a role to find it later under Saved on the board.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">AI Search</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Sources</span> - Sources for a team, member, news story, or job open inside the Directory and show the title.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Top teams</span> - Asking for the top or best teams returns the teams that do that work.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Forum & Deals</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Images</span> - Resize an image and wrap text around it when you add one.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.6.2 - CV Management, Team Follow & Custom Skills',
    tag: 'New Feature',
    date: '18, Sep 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Follow hiring teams</span> - When you apply or mark "I'm interested," you can follow the hiring team to hear when they post or hire. The option is checked by default.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Member Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Manage your CV</span> - Preview, replace, or remove your uploaded CV from your profile and during job applications. Hiring leads for roles you apply to can view it.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Custom skills</span> - Add skills to your profile even when they aren't in the catalog.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.6.1 - External Referrals, Help Menu & Feed Upgrades',
    tag: 'New Feature',
    date: '11, Sep 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Refer outside the network</span> - Refer someone who isn't in the Directory yet by entering their name, email, and LinkedIn profile instead of picking a member.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Help & Feedback</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Help menu</span> - The header (?) now opens a menu with Contact support, Ask a question, Give feedback, Share an idea, and Report a bug.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">For You job matches</span> - Personalized job openings now appear in your feed, matched to your role, skills, and experience.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">All tab</span> - The All tab now shows every story, including news from teams without a listed focus area.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Shared articles</span> - Links to shared news stories now unfurl with a proper title, snippet, and preview image.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.6.0 - Job Referrals, Team News & AI Apps',
    tag: 'New Feature',
    date: '4, Sep 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Suggested teams</span> - Suggested teams now show a short team description instead of focus area and tags.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Referral upgrades</span> - Choose from suggested hiring leads (nothing preselected), add a note on how you know the person you're referring, and optionally CC them on the intro email.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">I'm interested</span> - New button on job listings lets you signal interest to the hiring team without formally applying.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Post updates</span> - Team admins and members can post updates from the team page; they appear in Team News and the home feed.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">AI Apps</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Search & filters</span> - New sidebar lets you search and filter AI Apps by title, description, or creator.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">App metrics</span> - App tiles now show weekly active users and views.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Navigation</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">PL Infra OS</span> - Added a "PL Infra OS / Factorio" shortcut to the PL Infra menu, linking to a dashboard of PL Infra's goals, key numbers, current work, and weekly updates.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Account Settings</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">MCP search</span> - LabOS MCP now supports searching Directory members, teams, projects, and more directly from your MCP client.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.26 - In-app Apply, CV Import & For You',
    tag: 'New Feature',
    date: '28, Aug 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">For You</span> - Recent forum posts from the last week now appear alongside news from your profile, primary team, and followed teams.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">In-app apply</span> - Apply from a three-step drawer: Review job, Your profile, then Application. Opening a role starts on the description, and you can sign up from the board without joining a team.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Upload a CV</span> - Fill your role, location, skills, and work history from a CV when you apply, or from Experience on your profile.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Referral contact</span> - Set a Job Referral/Application Contact so referrals go there instead of to team leads.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.25 - LabOS MCP, News Discovery & Profiles',
    tag: 'New Feature',
    date: '21, Aug 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">For You</span> - A new default tab with personalized team news from the teams you're on, the teams you follow, and ones recommended for you.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Teams Directory</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">New posts</span> - Team cards on Teams and the Job Board show an "N new posts" chip when a team has published in the last week.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">News detail</span> - Open a story in a modal from the team news rail, or jump to All network updates for the full archive.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Open roles</span> - See a team's current openings directly on their profile.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Profile details</span> - Founded year, team size, location, Bluesky, and Crunchbase now appear on team profiles.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inactive teams</span> - Inactive teams are hidden from the Teams directory and search; their profile shows an Inactive badge.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Member Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Team news</span> - Member profiles show recent headlines from the member's primary team, with story modals and a link to All network updates.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Bluesky</span> - Add a Bluesky handle to contact details.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Account Settings</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">LabOS MCP</span> - Connect Claude Code, Codex, or any HTTP MCP client to LabOS from Email & Accounts; the agent acts as you and can work with Warm Intros data.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Change email</span> - Update your sign-in email from Email & Accounts without contacting support.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.24 - Top Stories, Job Referrals & Warm Intros',
    tag: 'New Feature',
    date: '7, Aug 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Top stories</span> - The week's standout news now sits at the top of the feed, with a lead story and a couple of runners-up.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Refer a member</span> - Recommend someone from the directory for an open role and send an intro email to the hiring team.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Notifications</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Mark all as read</span> - Clear your unread updates in one click from the bell panel or the Updates page.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.23 - Feed Discussions & AI Apps',
    tag: 'New Feature',
    date: '30, Jul 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum posts</span> - Forum discussions now appear in the home feed alongside team news; use the Discussions filter to focus on them.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inline comments</span> - Comment on news stories directly from the feed without leaving Home.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Protocol Labs news</span> - Protocol Labs updates now show up in the network feed and Popular this week.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">AI Apps</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">App databases</span> - Ask PLN to provision a database for backend apps, or connect one you already have.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Design system</span> - New apps ship with the PL Directory design system for a more consistent LabOS look.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.22 - News Sharing & Job Referrals',
    tag: 'New Feature',
    date: '24, Jul 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">News detail</span> - Open a story in a modal to read more, like it, and share via link, LinkedIn, or X.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Refer a role</span> - Share open roles with your network via copy link, LinkedIn, or X.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.21 - Feed Sorting, Digest Controls & Demo Day',
    tag: 'Improvements',
    date: '17, Jul 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Feed sorting</span> - Sort network news by Following, Latest, or Most popular.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Teams to follow</span> - Suggested teams show a short description, and names link to their profiles.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">News cards</span> - Upvote stories and expand longer updates directly on the team profile.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Account Settings</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Digest controls</span> - Toggle Network news and Forum activity separately; members without forum access can still get a news digest.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Day</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Past teams</span> - Teams from completed demo days now link through to their profiles.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.20 - Newsfeed Upvotes & Discovery',
    tag: 'New Feature',
    date: '10, Jul 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Upvotes</span> - Upvote team news on the home feed to highlight stories that matter to you.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Discovery cards</span> - Recommended teams to follow and a Popular this week list of the most upvoted news, right alongside the feed.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.19 - Follow Teams',
    tag: 'New Feature',
    date: '3, Jul 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Follow teams</span> - Follow or unfollow from a team profile to get updates and announcements; their news is prioritized on the home feed.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Teams Directory</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Following tab</span> - Filter the directory to only the teams you follow.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.18 - Team Profile News',
    tag: 'New Feature',
    date: '26, Jun 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Team news</span> - Team profile pages now show a news panel with recent headlines for that team; open the full feed to search and browse every item (full-screen on mobile, modal on desktop).</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.17 - Team Spotlights & Network News',
    tag: 'New Feature',
    date: '19, Jun 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">PL Spotlight</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Team Spotlights</span> - Private pages for invited investors to review a featured team's profile and pitch materials; accept confidentiality terms to unlock the deck, and set up or update your investor profile from the page.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Network News alerts</span> - In-app notifications and the daily email digest now surface fresh team news from the home feed.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Listing accuracy</span> - Closed roles are removed from the board when they're no longer posted on a team's careers page.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.16 - Quick Actions, Team News & Investor DB',
    tag: 'Improvements',
    date: '29, May 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Home Page</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Quick Actions</span> - Personalized shortcut cards at the top of the logged-in home page based on your role, surfacing Teams, Office Hours, Network Deals, Founder Guides, Job Board, or the member directory.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Team News discussions</span> - Start or join a forum conversation directly from any news card; once a thread exists, everyone links to the same discussion.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.15 - LabOS Job Board v1',
    tag: 'New Feature',
    date: '1, May 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Job Alerts</span> - Save one filter combo for a weekly digest, returning to Job Board auto-applies your alert filters.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.14 - Job Board',
    tag: 'New Feature',
    date: '24, Apr 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Job Board</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Directory</span> - Browse open roles grouped by team, with search, filters, sorting, and apply links that open each posting in a new tab.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.13 - Demo Day Program View & New Feature Notifications',
    tag: 'Improvements',
    date: '17, Apr 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Partners Demo Day</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Program field</span> - When programs are enabled for a Demo Day, filter by program in the sidebar, see program tags on team cards and in the detail drawer, and choose your program on the founder edit form. Stage filter, sorting, generic tags, extra form fields, and landing logos are hidden for a simpler view.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Connect & Invest</span> - Connect and Invest now ask for confirmation before the action is sent.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Deals & Founder Guides</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">New feature announcements</span> - In-app notifications when there are new capabilities in Deals and Founder Guides (for members who have access).</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.12 - Founder Guide Comments & Deals Landing',
    tag: 'New Feature',
    date: '14, Apr 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Deals Platform</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Public landing</span> - Without Deals access, you now see a dedicated landing page with how it works, list-your-product, and sign-in to browse the directory.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Founder Guides</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Comments</span> - Discuss guides on the article page with threaded replies and likes.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.11 - Team Members Inline Edit & Founder Guides',
    tag: 'Improvements',
    date: '7, Apr 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inline editing</span> - Update the Members section directly on the team page.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Founder Guides</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Request a Guide</span> - Suggest topics from Browse Guides and submit a request through a dedicated flow.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Create & read</span> - Markdown editor when creating or editing guides; bug fixes and layout improvements for guide articles (including office hours and author details).</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.10 - Founder Guides, Deals & Team Projects',
    tag: 'New Feature',
    date: '3, Apr 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Deals Platform</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Request a deal</span> - Tell the network what you are looking for through a dedicated request flow from the Deals page.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">High-value deals</span> - Filter and sort the deals directory to surface high-value offers.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inline editing</span> - Update the Projects section directly on the team page.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Founder Guides</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Browse & create</span> - Founder Guides overview, sidebar navigation, and a flow to create and publish guides.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Reading experience</span> - Article view counts, likes, and a way to schedule a meeting with the author through office hours (team or member).</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.9 - Deals Flows, Focus Areas & Office Hours',
    tag: 'Improvements',
    date: '27, Mar 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Deals Platform</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">List your product</span> - Submit a deal from the Deals page using a dedicated submission flow.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Report a problem</span> - Flag issues with a deal directly from the deal detail page.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Teams & Focus Areas</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Expanded taxonomy</span> - New focus area tags including Digital Human Rights, Economies & Governance, Neurotech, AI & Robotics, and Build Innovation Network, with team filters updated to match.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inline editing</span> - Team leads can update Focus Areas directly on the team page.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Member Profiles</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Office Hours visibility</span> - The Office Hours section is no longer shown on profiles for members who are not yet approved.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.8 - Deals Launch & Team Profile Enhancements',
    tag: 'New Feature',
    date: '20, Mar 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Deals Platform</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Deals directory</span> - Browse and discover exclusive deals and offers available to the community.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Deal redemption</span> - Redeem offers and track their usage status directly from each deal page.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inline editing</span> - Edit Membership Source and Community Affiliations directly on the team page.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Community filters</span> - New filter options for Community Affiliations across the directory.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.7 - Team Profile Enhancements',
    tag: 'Improvements',
    date: '13, Mar 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Team Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Auto-populated profiles</span> - New funds now get their profiles auto-filled using publicly available information from their website, saving time during setup.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Inline editing</span> - Team leads can now edit profile details, contact information, and fund details directly on the team page without navigating to separate forms.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Improved Workflows</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Streamlined team addition</span> - Adding teams to your profile is now more consistent across different forms with an improved inline flow.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.6 - Investor Onboarding & Contact Updates',
    tag: 'Improvements',
    date: '26, Feb 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Investor Onboarding</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Profile completion drawer</span> - After submitting an investor application, a drawer opens to complete your profile details in one streamlined flow.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Profile & Discovery Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Contact details</span> - Telegram is no longer required; LinkedIn is now required for member contact information.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Map view on mobile</span> - Tapping an event on the IRL map now properly opens the event detail card.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Focus area rename</span> - "Public Goods" has been renamed to "Economies & Governance" across teams, projects, and home page.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.5 - Investor Application & Profile Updates',
    tag: 'Improvements',
    date: '06, Feb 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Investor Application Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">LinkedIn validation</span> - Added LinkedIn URL validation with helpful placeholder and error messages to ensure accurate profile information.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Team selection improvements</span> - Enhanced team field with search functionality that only shows dropdown results after typing, plus ability to remove selected teams with a clear action.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Add your team flow</span> - New streamlined flow to add team information directly from the application form.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Application success modal</span> - Added success modal with clear next steps and quick access to log in or open profile after submission.</li>
        </ul>
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Member Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Streamlined investor profiles</span> - Newly registered investors now see a cleaner profile view with unnecessary sections hidden, keeping focus on essential information.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Bio field placement</span> - Bio field moved to profile header section for better visibility and easier access.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.4 - Forum Activity & Contributors Discovery',
    tag: 'Improvements',
    date: '30, Jan 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Forum & Contributors Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum Activity on profiles</span> - View forum posts and comments directly on member profiles to discover community contributions and engage with discussions.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Contributors page updates</span> - Enhanced Contributors page with search by name, filters for Hosts/Speakers/Sponsors, and expanded contributor list including sponsors.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum mention toolbar button</span> - Added @mention button to the post and comment editor toolbar for easier access to mention other members in forum discussions.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.3 - IRL Gatherings & Forum Updates',
    tag: 'Improvements',
    date: '26, Jan 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">IRL Gatherings & Forum Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">IRL Gathering notifications</span> - Receive in-app notifications for upcoming IRL gatherings and reminders to stay informed about community events happening near you.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">"I'm Going" modal</span> - New streamlined modal to indicate your attendance at IRL Gathering locations with improved edit and delete attendee flows.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum mention search</span> - Improved @mention search experience in forum posts and comments to make it easier to tag and bring others into conversations.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.2 - Forum Engagement & Notifications',
    tag: 'Improvements',
    date: '20, Jan 2026',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Forum Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">User mentions</span> - Tag and mention other members in forum posts and comments to bring them into conversations.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Nested replies</span> - Reply directly to comments with support for three-level threading to keep discussions organized.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Mention notifications</span> - Receive in-app and email notifications when you're mentioned in forum posts or comments.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Notification UI updates</span> - Improved notification display with clearer unread indicators and better visual organization.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.1 - Forum Notifications',
    tag: 'Improvements',
    date: '30, Dec 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Forum Engagement Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum notifications</span> - Receive in-app notifications for new forum posts, comments, replies, and trending discussions to stay connected with community conversations.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.5.0 - In-App Notifications & Navigation Updates',
    tag: 'New Feature',
    date: '26, Dec 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Notifications & Navigation Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">In-app notifications</span> - New notifications page and popup menu to stay updated on Demo Day status changes, registration announcements, and other important updates directly within the directory.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Events navigation</span> - Events tab now splits into "Event Schedule" and "IRL Gatherings" for clearer navigation and easier access to different event types.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum post tips</span> - Added helpful tips for writing effective forum posts to improve community engagement and response quality.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.4.2 - Demo Day Updates Notifications',
    tag: 'Improvements',
    date: '17, Dec 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Day Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Subscribe CTA</span> - Added a "Subscribe" call-to-action on the Demo Days page.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Settings toggle</span> - New "Receive Demo Day Updates" setting to get notifications for announcements, registration openings, and key date reminders.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.4.1 - Sign-In, Support & Filtering Improvements',
    tag: 'Improvements',
    date: '12, Dec 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">User Experience Improvements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Smoother sign-in</span> - Clearer authentication messaging and a more streamlined Google sign-in experience for whitelisted users.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Investor filters refresh</span> - Improved investor filtering on the Members page with new options and more consistent filter behavior.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Contact Support</span> - New built-in support form with a shareable URL and helpful prefill for logged-in members.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Day feedback</span> - Added a "Give Feedback" action for active Demo Days.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Sign-up flow update</span> - Added an optional "Tell us a bit about you" step and improved the Join Now flow.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.4.0 - Demo Days Discovery & Profiles',
    tag: 'New Feature',
    date: '02, Dec 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Days Expansion</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Days landing page</span> - Browse all Demo Days in one place, with dedicated pages for each event.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Investor profiles</span> - Investor profile is now available for all signed-up users.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Private teams for new members</span> - not approved users can create a private team visible only to them until they are approved.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Filtering refinements</span> - Added "Tier: Not assigned" and improved filter display, plus a mobile fix for the Demo Day industry filter overlay.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.3.5 - Navigation & Teams Filters',
    tag: 'Improvements',
    date: '20, Nov 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Directory Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Mobile navigation redesign</span> - Updated the bottom navigation for a clearer, more ergonomic experience.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Teams page filters</span> - Added new filters to make it easier to find the right teams.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Roles & teams flow</span> - Improved the role and team selection experience and removed the default "Contributor" role.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.3.4 - Demo Day Wrap-Up & Profile Editing',
    tag: 'Improvements',
    date: '07, Nov 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Day & Profile Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Day wrap-up</span> - Added a completed Demo Day experience, including an updated banner and a feedback form for investors.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Investor status</span> - Members can now mark themselves as an investor.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Clearer save state</span> - Inline profile edits now show "No Changes" when there’s nothing new to save.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.3.3 - Teams Page & Mobile Polish',
    tag: 'Improvements',
    date: '30, Oct 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Usability Improvements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Primary team selection</span> - Added the ability to select a primary team.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Cleaner team profiles</span> - Team pages now hide empty investor sections and display fundraising contact links more clearly.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Mobile improvements</span> - Polished the Active Demo Day page and improved CTA button layouts on mobile.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.3.2 - Fundraising Cards & Filters',
    tag: 'Improvements',
    date: '21, Oct 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Discovery & Filtering Updates</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Introductions CTA</span> - Added a new Send Intro call-to-action with clearer status cues.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Investor filtering</span> - Improved investor filter UX on the Members page.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Fundraising team tiles</span> - Updated fundraising cards to be easier to scan and added a quick website link.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Filters & categories</span> - Refreshed the Industries filter UI and added a new Funds category.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.3.1 - Demo Day UI Refinements',
    tag: 'Bug fixes',
    date: '20, Oct 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Polish & Fixes</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Stage filtering cleanup</span> - Streamlined stage filters and improved dropdown behavior across the Demo Day experience.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Smoother navigation</span> - Stage tabs now jump to the correct section and scroll to the top for better context.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Filter input clarity</span> - Updated investor filter interactions to reduce accidental actions when fields are empty.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.3.0 - Protocol Labs Demo Day Platform',
    tag: 'New Feature',
    date: '15, Oct 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Demo Day Platform Launch</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Founder Experience</span> - Participating teams can now manage their profiles, upload pitch slides and demo videos, and showcase their fundraising details to potential investors.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Investor Experience</span> - Accredited investors can browse participating teams, view detailed profiles and pitch materials, and connect with founders directly through the platform.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Event Discovery</span> - Public landing page with event information, and invite request functionality for interested participants.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Team Showcase</span> - Browse and filter through participating startups, view their pitch materials, and discover innovative projects building in the Protocol Labs Network.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.2.4 - Directory Search & Filter Enhancements',
    tag: 'Improvements',
    date: '25, Sep 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Directory Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Member Filters Refresh</span> - Improved member directory filters with clearer organization and quicker selection to find the right collaborators faster.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Unified Search Results Expansion</span> - Updated unified search experience with smoother usability and a new show more results option to reveal additional matches without losing context.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.2.3 - Available to Connect Badge',
    tag: 'Improvements',
    date: '29, Aug 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Connection Status Indicators</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Available to Connect Badge</span> - New visual indicator showing member availability status across member cards, team details, and event attendee lists for easier connection identification.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Office Hours Status Display</span> - Enhanced member cards with office hours availability badges showing booking counts and connection status for improved networking discovery.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.2.2 - Enhanced Member Directory Filters',
    tag: 'Improvements',
    date: '20, Aug 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Filter Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Office Hours Filter</span> - New dedicated filter section to find members offering office hours with option to show only members with office hours available.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Role-Based Filtering</span> - Enhanced roles filter allowing users to search and filter members by specific roles like Co-Founder, Founder, and other positions.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Topic Search Integration</span> - Improved search functionality that integrates topic-based filtering with member expertise areas.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Filter Organization</span> - Reorganized filter layout for better usability with clear sections and improved visual hierarchy.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.2.1 - Office Hours Experience Improvements',
    tag: 'Improvements',
    date: '15, Aug 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">Office Hours Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Enhanced Adding/Editing Experience</span> - Improved interface for setting up and managing office hours with better user flow.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Improved Profile Placement</span> - Better positioning and textual descriptions for office hours on member profiles.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Link Status Detection</span> - System now identifies and alerts users when their office hours links aren't working properly.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Email Click Notifications</span> - Users receive notifications when someone clicks through their email for broken office hours links.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Expertise and Interest Fields</span> - Added "I am interested in" and "I can help with" fields to office hours for more meaningful conversations.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.2.0 - Forum Launch & Navigation Updates',
    tag: 'New Feature',
    date: '01, Aug 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">New Features</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum Platform</span> - New forum for network members to share knowledge, ask questions, and discuss topics with categorized posts (General, Launch, Recruiting, Intros).</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Forum Navigation</span> - Forum added to the main navigation menu for easy access to community discussions.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Email Digest System</span> - Daily and weekly email digests for forum posts with customizable preferences in Account Settings.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Post Management</span> - Create and edit forum posts with topic categorization and comment functionality.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Notification System</span> - Email notifications for post owners and commenters when others reply.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.1.16 - Sign-Up & Verification Enhancements',
    tag: 'Improvements',
    date: '08, Jul 2025',
    shortContent: `
        <div style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px; line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
        <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Immediate Profile Access Post Sign-Up</span> - Users can now log in right after signing up, giving them instant access to their profile so they can complete their information without delay.</li>
          <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Streamlined LinkedIn Verification</span> - A simplified flow lets users connect their LinkedIn account during onboarding. Once an admin approves the connection, they automatically receive full access.</li>
        </ul>
        </div>`,
  },
  {
    title: 'Version 4.1.15 - Recommendations & Onboarding Enhancements',
    tag: 'Improvements',
    date: '02, Jul 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px; line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
        <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Connection Recommendations Settings</span> - Added a dedicated section in Account Settings that lets users fine-tune and enable AI-powered connection suggestions.</li>
        <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Bi-Monthly Recommendation Emails</span> - Opt-in users now receive connection recommendations via email every two weeks, tailored to their preferences.</li>
        <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Redesigned Sign-Up Form</span> - Introduced a streamlined sign-up experience with an updated layout for quicker and clearer onboarding.</li>
        <li><span style="font-size: 14px; line-height:23px; font-weight: 600">Profile Completeness Highlights</span> - Missing fields on member profiles are now visually highlighted, guiding users to complete their information more easily.</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.14 - Directory Enhancements',
    tag: 'Improvements',
    date: '19, Jun 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Onboarding Wizard</span> - Introduced a step-by-step onboarding wizard to guide users through setting up their profile quickly and easily.</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Inline Profile Editing</span> - Users can now edit profile sections directly on the page without navigating to separate forms.</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Profile Widgets</span> - Added new profile widgets for showcasing upcoming events and personalized recommendations.</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.13 - Directory Enhancements',
    tag: 'Improvements',
    date: '03, Jun 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Unified Search</span> - Introduced a faster, general-purpose search that seamlessly integrates with AI-powered search capabilities.</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">User Contact Visibility</span> - Users can now see what types of contact information are associated with a member without logging in. Actual contact details remain hidden until login</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Performance Optimization</span> - Improved AI Search responsiveness and enhanced infinite scroll performance on several pages</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.12 - Directory Enhancements',
    tag: 'Improvements',
    date: '19, May 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Automatic Profile Pictures</span> - Uniquely generated avatars for user profiles without that don't have custom images</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">New Contribution Type</span> - Added "Sponsor" status to highlight financial support at events and IRL gatherings</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Performance Optimization</span> - Improved load speed and behavior for Members, Team, and Events pages</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Ask Status Management</span> - Team members can now <a style="text-decoration:underline; color:#156ff7" href="https://www.loom.com/share/f78df63772f94a6f97e42dc9f82bcf2d?sid=46fe2314-a2ec-469a-824a-46bb23a46651" target="_blank">update Ask</a> statuses (Fully Addressed, Partially Addressed, No Longer Needed, etc.) and document who provided support and how to improve contribution capture</li>
      <li><span style="font-size: 14px;line-height:23px; font-weight: 600">Enhanced Member Profiles</span> - Added <a style="text-decoration:underline; color:#156ff7" href="https://www.loom.com/share/a7a44c8914f54f549e22062e94fec66e?sid=ee628226-0183-48a4-973f-1e515c934c5e" target="_blank">new Experience section</a> displaying professional background, past roles, and impact created</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.11 - Directory Enhancements',
    tag: 'Improvements',
    date: '09, Apr 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Enabled events submission capability for <a style="text-decoration:underline; color:#156ff7" href="/events/irl?location=Toronto" target="_blank">IRL Toronto</a>, allowing users to register and manage event entries</li>
      <li>Enhanced user experience by enabling seamless navigation between PL Events and IRL Gatherings allowing access to both event details and attendee information</li>
      <li>Ability for the event participants to claim their attendance for the past events</li>
      <li>Ability for IRL Admins to perform user management for related events</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.10 - Directory Enhancements',
    tag: 'Improvements',
    date: '02, Apr 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Enabled events submission capability for <a style="text-decoration:underline; color:#156ff7" href="/events/irl?location=Dubai" target="_blank">IRL Dubai</a>, allowing users to register and manage event entries</li>
      <li>Enhanced user experience by enabling cross-module event visibility between PL Events and IRL Gatherings</li>
      </ul>
  
      <span style="font-size: 14px;line-height:23px; font-weight: 600">Bug fixes</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Office Hours feedback issue fix where users were required to provide a rating even if they indicated that their meeting did not happen</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.9 - Aggregated Events',
    tag: 'New Feature',
    date: '28, Mar 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Introduced a new Aggregated Events Page displaying consolidated information from both IRL Gatherings and PL Events, including details about Hosts, Speakers, and their related teams</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.8 - Directory Enhancements',
    tag: 'Improvements',
    date: '25, Mar 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Introduced the feedback feature for users to share their thoughts and suggestions</li>
      <li>Members can now update their bios through the Settings module</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.7 - Directory Enhancements',
    tag: 'Improvements',
    date: '20, Mar 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Introduced a new feature allowing users to explore more on the IRL Gatherings page using the capabilities of Husky AI</li>
      <li>IRL Gatherings - Enabling attendees to log their participation in past events</li>
      <li>Introduced a feature that allows users to effortlessly share conversation threads within the Husky platform</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.6 - Protocol Labs Events Enhancements',
    tag: 'Improvements',
    date: '11, Mar 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Redesigned PL Events Interface: An upgraded user interface for Protocol Labs Events, providing a modernized and more intuitive user experience</li>
      <li>Frontend Event Management: Introducing the capability to submit and manage events directly through the frontend, enhancing usability and optimizing workflows</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.5 - Directory Enhancements',
    tag: 'Improvements',
    date: '07, Mar 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Team Leads can now add members to their teams and submit sign up requests for new users using the enhanced Settings module</li>
      <li>Enhanced Husky's chat functionality with support for chat history and threaded conversations</li>
      </ul>
  
      <span style="font-size: 14px;line-height:23px; font-weight: 600">Bug fixes</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Filter issue fix on the IRL Gatherings module's Attendees table</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.4 - Directory Enhancements',
    tag: 'Improvements',
    date: '21, Feb 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features & Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Team Leads can promote or demote team members to Lead roles and remove members using the enhanced Settings module</li>
      <li>Projects can now be labeled with suitable tags using the new Tagging feature</li>
      <li>Adding year information to the Events table for improved clarity</li>
      <li>Better visualization of the Home page's Discover section cards</li>
      </ul>
  
      <span style="font-size: 14px;line-height:23px; font-weight: 600">Bug fixes</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Optimized approach in handling the additional details section for Projects while editing and saving changes</li>
      <li>Filter issue fix on the IRL Gatherings module's Attendees table</li>
      <li>Fixed the error thrown on removing all attendees from a location on the IRL Gatherings</li>
      </ul>
  
      </div>`,
  },
  {
    title: 'Version 4.1.3 - Improved Event Visualization for IRL Gatherings',
    tag: 'Improvements',
    date: '14, Feb 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <p>You can now submit events directly for specific locations and view them in a structured schedule, making it easier to plan and choose which events to attend.</p>
      </div>`,
  },
  {
    title: 'Version 4.1.2 - Asks feature for Teams',
    tag: 'New Feature',
    date: '31, Jan 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>The 'Asks' feature allows teams to submit requests for their various needs, such as hiring and marketing, thereby streamlining internal processes and improving collaboration. A newly added filter section on the Teams page enables users to refine and manage these requests more efficiently.</li>
      </ul>
      <span style="font-size: 14px;line-height:23px; font-weight: 600">Bug Fixes</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Fixed the 'Additional Details' section within the project detail page to properly render content around new lines.</li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 4.1.1 - Search with Husky & other feature updates',
    tag: 'Improvements',
    date: '17, Jan 2025',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px;line-height:23px; font-weight: 600">New Features</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Husky AI is the new LLM-powered chatbot that can respond to your queries for any and all members, teams, and projects within the directory with a faster response time <a style="text-decoration:underline; color:#156ff7" href="/" target="_blank">Use Husky to traverse the network</a></li>
      </ul>
  
      <span style="font-size: 14px;line-height:23px; font-weight: 600">Enhancements</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>The process for adding teams to the directory has been revised. Users must now log in and <a style="text-decoration:underline; color:#156ff7" href="/teams/add" target="_blank">submit a team</a> via the Teams landing page. If you see a team that's a good fit, feel free to recommend it to the network.</li>
      <li>To provide more insights into event information, we have now added the attendee count for every event in the <a style="text-decoration:underline; color:#156ff7" href="/events/irl" target="_blank">IRL Gatherings page</a>, allowing users to see the number of attendees along with the resources for each event at a quick glance.</li>
      </ul>
  
      <span style="font-size: 14px;line-height:23px; font-weight: 600">Bug Fixes</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Fixed the horizontal scroll issue in the Additional Resources section on the IRL Gatherings page for mobile devices.</li>
      </ul>
  
      </div>`,
  },
  {
    title: 'Version 4.1.0 - Enhanced IRL Gatherings Experience!',
    tag: 'Improvements',
    releaseType: { name: 'Major Release', icon: '/icons/star-orange.svg' },
    date: '17, Oct 2024',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <p>We are excited to announce a complete overhaul of our IRL Gatherings platform! This revamp brings several key updates designed to make discovering, attending, and engaging with events and their organizers easier.</p>
      <br/>
      <p>This new layout is designed to be intuitive, ensuring you can quickly find the events that matter most to you based on your location. Whether you're searching for upcoming events or reflecting on past ones, you will be able to move through the platform with ease.</p>
      <br/>
      <p>Here's what's new:</p>
      <br/>
      <p><b>Location-Centric Event Grouping</b>: In this new version, all events are now grouped by their respective locations, making it simpler to explore gatherings happening in your area. You can now view a comprehensive list of events happening at any given location, with an easy-to-use interface that allows you to toggle between upcoming and past events. Whether you are looking forward to the next big gathering or want to revisit an event that took place earlier, all the details are at your fingertips.</p>
      <br/>
      <p><b>Comprehensive Event Insights</b>: Each event listing now comes with expanded details, including information on the speakers and hosts for specific events. This gives you a better understanding of who will be leading the event, offering insights into their expertise and the topics they will cover. With this update, you will know exactly who's shaping the conversation and experience, allowing you to make more informed decisions about which gatherings to attend.</p>
      <br/>
      <p>This revamp transforms the way you explore and engage with IRL gatherings, helping you stay connected with the right events and the right people.</p>
      <br/>
      <p> Dive in today and make the most out of your experience with our network!</p>
      </div>`,
  },
  {
    title: 'Version 4.0.0 -  Introducing the All New Home Page',
    tag: 'New Feature',
    releaseType: { name: 'Major Release', icon: '/icons/star-orange.svg' },
    date: '27, Sep 2024',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <p style="font-size:16px"><b>New Home Page is LIVE! 🎉</b></p>
      <br/>
      <p>We are thrilled to unveil our brand-new Home Page, your gateway to smarter network discovery - Powered by Husky, our homegrown LLM. This update is designed to make your exploration of the network more dynamic, personalized, and engaging.</p>
      <br/>
      <p style="font-size:16px; padding-bottom:12px"><b>What's New ?</b></p>
      <p>With three dynamic sections -  Focus Areas, Discover, and Featured, you will now have everything you need to stay connected, engaged, and ahead of the curve.</p>
      <br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
  
      <li>
      <p style="padding-bottom:8px"><b>Focus Areas:</b></p>
      <p>This section highglights Teams and Projects on the Directory, classified across 4 major focus areas - Digital Human Rights, Public Goods, Advanced Technologies, and Innovation Network, helping you stay laser-focused on the areas that drive success.
      </p>
      </li>
      </br>
      <li>
       <p  style="padding-bottom:8px"><b>Discover Section:</b></p>
      <p style="padding-bottom:8px">This section offers a curated feed of all the latest network happenings. Whether it's breaking news, upcoming events, or project updates-with Husky, you can always go beyond the surface and explore more about -
      </p>
      <p style="padding-bottom:8px"><b>Teams:</b> Get insights into the teams that are driving innovation in the network. Explore their roles, contributions, and impact on various projects.</p>
      <p style="padding-bottom:8px"><b>Projects:</b> Get insights into cutting-edge projects across the network. Track their progress, understand their goals, and find opportunities to contribute.</p>
      <p><b>IRL Events:</b> Explore various events and whether it's key takeaways, event highlights, or notable discussions, you'll get the scoop on everything that went down so you can stay up to speed, even if you weren't there.</p>
      </li>
      </br>
      <li>
      <p  style="padding-bottom:8px"><b>Featured Section:</b></p>
      <p>
      This section spotlights on the biggest movers and shakers in the network. Whether it's groundbreaking projects, high-impact teams, influential members, or exciting events, this section highlights the most impactful activities across the network.
      </p>
      </li>
      </ul>
      </div>`,
  },
  {
    title: 'Version 3.0.1 - Office Hours Feedback',
    tag: 'New Feature',
    date: '13, Aug 2024',
    shortContent: `
      <div style="font-size: 14px; line-height:23px;">
      <p>Exciting news!</p>
      <br/>
      <p>You can now provide feedback for every Office Hour you book by sharing your experiences, suggestions, and insights, helping us improve the network collaboration.</p>
      <p style="margin-top: 20px"> However, don't worry if you missed providing your feedback. All your missed notifications will be available on your Notifications Page, so you can catch up at your convenience by accessing the page using the bell icon on the top navigation bar.</p>
      </div>`,
  },

  {
    title: 'Version 3.0.0 - Enhancements',
    tag: 'Improvements',
    releaseType: { name: 'Major Release', icon: '/icons/star-orange.svg' },
    date: '19, Jul 2024',
    shortContent: `<ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Introducing improved mobile responsiveness and layout adaptability across all devices.</li>
      <li>We have made a few improvements to the user interface for a more intuitive and visually appealing experience</li>
        <ul style="padding-left:32px; list-style: lower-alpha !important; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
          <li>Revamp of UI/UX Design for Account Settings and Registration.</li>
          <li>Cards displayed per row in the list layout is now dynamic and arranged based on the device's width.</li>
        </ul>
      </ul>`,
  },

  {
    title: 'Version 2.1.3 - Enhancements',
    tag: 'Improvements',
    date: '12, Jul 2024',
    shortContent: `<p style="font-size: 14px; line-height:24px;">
      Users can now find the Focus Area details on the Teams and Projects detail pages.
      </p>`,
  },
  {
    title: 'Version 2.1.2 - Enhancements',
    tag: 'Improvements',
    date: '05, Jul 2024',
    shortContent: `<p style="font-size: 14px; line-height:23px;">
      <span style="font-size: 14px; line-height:23px;">Feel free to connect with your fellow attendees at the events by</span><br/>
      <ul style="padding-left:32px; margin-bottom:15px; font-size: 14px; line-height:23px; list-style: disc;">
      <li>Scheduling Office Hours</li>
      <li>Connecting via Telegram</li>
      </ul>
      <span style="font-size: 14px; line-height:23px;">Additionally, your Telegram Handles will be automatically displayed at the IRL events you attend, per the related Privacy Settings.</span>
      </p>`,
  },
  {
    title: 'Version 2.1.1 - Enhancements',
    tag: 'Improvements',
    date: '14, Jun 2024',
    shortContent: `<p style="font-size: 14px; line-height:23px;">
      We are excited to introduce office hours for teams. With this option, you can now schedule office hours with other teams to drop in, ask questions, discuss projects, or seek guidance.
      </p>`,
  },
  {
    title: 'Version 2.1.0 - Enhancements',
    tag: 'Improvements',
    date: '31, May 2024',
    shortContent: `<p style="font-size: 14px; line-height:23px;">
        <span style="font-size: 14px;line-height:23px; font-weight: 600">IRL Gatherings - Enhanced Detail Page View</span><br/>
        <ul style="padding-left:32px; font-size:14px; line-height:23px; list-style: disc;">
        <li>A dedicated "Resources" section now lists all important URLs.</li>
        <li>The "Attendees" section features UI improvements and allows searching by name, team, or project.</li>
        <li>Attendees can now tag topics of interest and filter others using these tags.</li>
        </ul>
        <br/>
        <span style="font-size: 14px;line-height:23px; font-weight: 600">Updated Authentication Service (for both the Directory & ProtoSphere)</span>
        <br/>
        <p style="padding-left: 16px; font-size:14px; line-height:23px;">We have updated our Authentication Service. Please verify and link your directory membership email to a login method of your choice. If you can't remember your membership email, <a style="text-decoration:underline; color:#156ff7" href="https://www.plnetwork.io/contact?showModal=getSupport" target="_blank"> contact us here</a> for assistance.</p>
        </p>`,
  },
  {
    title: 'Version 2.0.8 - Introducing Landing Page for IRL Gatherings',
    tag: 'Improvements',
    date: '10, May 2024',
    shortContent: `<p style="font-size: 14px; line-height:23px;">
      We're excited to unveil our new landing page dedicated to IRL Gatherings! Our new landing page serves as a one-stop destination for all upcoming IRL gatherings hosted within our network. Network members can easily navigate through a curated list of events, each accompanied by detailed information and RSVP options.
      </p>`,
  },
  {
    title: 'Version 2.0.7 - Enhancements to Project module & Member Search',
    tag: 'Improvements',
    date: '30, Apr 2024',
    shortContent: `<div>
        <ul style="list-style: disc; font-size: 14px; line-height:23px; padding-left:20px;">
        <li>We have added a new filter in Project's page to search projects based on the focus areas that they contribute to.</li>
        <ul style="padding-left: 16px; font-size: 14px; line-height:23px;">Projects are categorized into one of these categories-
        <ul style="list-style: lower-alpha; padding:revert; font-size: 14px; line-height:23px">
        <li>Digital Human Rights: Building a foundation of freedom and safety in the digital age.</li>
        <li>Public Goods: Creating more efficient and equitable structures for global progress.</li>
        <li>Advanced Technologies: Ensuring responsible advancement in AI, AR, VR, BCI, and other emerging fields.</li>
        <li>Innovation Network: Projects that facilitate collaboration, offer technical and financial support to drive research and development.</li>
        </ul>
        </ul>
        <li>We can add a member as a contributor in Project module and the contribution details would get reflected automatically in the related member details page.</li>
        <li>In addition to the current capability of searching members by member name & team name, this enhancement will allow the members to be searched using a project name as well. Every member associated with the project as a contributor would be returned in the search result.</li>
        </ul></div>`,
  },
  {
    title: 'Version 2.0.6 - Enhanced Edit feature for Teams',
    tag: 'Improvements',
    date: '19, Apr 2024',
    shortContent: `<p style="font-size: 14px; line-height:23px;">
      Team leads can use this update to make changes to the Focus and Sub focus areas within their teams. Additionally, a quick access feature to submit a support request from the directory has been enabled.
      </p>`,
  },
  {
    title: 'Version 2.0.5 - Enhanced search on Member roles',
    tag: 'Improvements',
    date: '17, Apr 2024',
    shortContent: `<div>
        <ul style="list-style: disc; font-size: 14px; line-height:23px;">
        This release is an further improvement on the filters based on member roles which was released as <a style="text-decoration:underline; color:#156ff7" href='#version-2.0.1'>Version 2.0.1</a> on 22, Mar 2024. This feature update enables users to type and search roles they are looking for into the Role filter's search bar.
        </ul></div>`,
  },
  {
    title: 'Version 2.0.4 - IRL Gatherings',
    tag: 'New Feature',
    releaseType: { name: 'Beta', icon: '/icons/dot-purple.svg' },
    date: '12, Apr 2024',
    isBeta: true,
    shortContent: `<div>
        <ul style="list-style: disc; font-size: 14px;  line-height:23px;">
        Exciting news! We've rolled out a feature (Beta) that brings detailed participation information to our IRL Gatherings. Network members can now view a list of attendees for upcoming conferences and events, empowering them to see who else is attending and facilitating networking opportunities. With this new feature, network members can now connect with like-minded individuals, plan meetups, and maximize their conference experience.
        </ul></div>`,
  },
  {
    title: 'Version 2.0.3 - Improved Member Search',
    tag: 'Improvements',
    date: '03, Apr 2024',
    shortContent: `<div>
        <ul style="list-style: disc; font-size: 14px;  line-height:23px;">
        With this update, in addition to the current capability of searching by member name, this enhancement will allow the members to be searched using a team name as well. Every member of the team would be returned in the search result.
        </ul></div>`,
  },
  {
    title: "Version 2.0.2 - Filters based on Teams' Focus areas",
    tag: 'New Feature',
    date: '29, Mar 2024',
    shortContent: `<div>
        <ul style="list-style: disc; font-size: 14px;  line-height:23px; padding-left:20px;">
        <li>Added a new filter in Team's page to search teams based on the focus areas/sub focus areas that they contribute to.</li>
        <li>Teams are categorized into one of these categories-
        <ul style="list-style: lower-alpha; padding:revert; font-size: 14px; line-height:23px">
        <li> Digital Human Rights: Building a foundation of freedom and safety in the digital age.</li>
        <li>Public Goods: Creating more efficient and equitable structures for global progress.</li>
        <li>Advanced Technologies: Ensuring responsible advancement in AI, AR, VR, BCI, and other emerging fields.</li>
        <li>Innovation Network: Teams, members, and projects that facilitate collaboration, offer technical and financial support to drive research and development.</li>
        </ul> 
        </li>
        </ul></div>`,
  },
  {
    title: 'Version 2.0.1 - Filters based on Member roles',
    tag: 'New Feature',
    date: '22, Mar 2024 ',
    shortContent: `<div id='version-2.0.1'>
        <ul style="list-style: disc; font-size: 14px; line-height:23px; padding-left:20px;">
        <li>Added a new filter in Member's page to search members based on their role.</li>
        <li>Roles that are currently supported in the filter are
        <ul style="list-style: lower-alpha; padding:revert; font-size: 14px;  line-height:23px;">
        <li>Founder/Co-Founder</li>
        <li>CEO</li>
        <li>CTO</li>
        <li>COO</li>
        </ul>
        </li>
        </ul></div>`,
  },
];

export const tagColors = [
  {
    name: 'New Feature',
    color: '#2ABC76',
  },
  {
    name: 'Improvements',
    color: '#35BAE4',
  },
  { name: 'Beta', color: '#C169D7' },
  { name: 'Fixed', color: '#4871D9' },
  { name: 'Bug fixes', color: '#4871D9' },
];

export const SOCIAL_IMAGE_URL =
  'https://plabs-assets.s3.us-west-1.amazonaws.com/images/Directory-Portal-Thumbnail-BETA-removed.png';

export const DEMO_DAY_METADATA: Record<string, { title: string; description: string; imageUrl: string }> = {
  all: {
    title: 'Protocol Labs Demo Day',
    description:
      'Protocol Labs Demo Days are virtual events featuring top, pre-selected teams from the PL network. Accredited investors review pitches asynchronously, with 1-click options to connect and invest.',
    imageUrl: 'https://plabs-assets.s3.us-west-1.amazonaws.com/images/Social_thumbnail_PL_DD_General_v2.png',
  },
  plw26: {
    title: 'Protocol Labs Demo Day W26',
    description:
      'Explore 12 teams across AI, Web3, and deep tech. Virtual and fully async — optimized for ease of review. For accredited investors and qualifying angels only.',
    imageUrl: 'https://plabs-assets.s3.us-west-1.amazonaws.com/images/Social_thumbnail_PL_DD_W26_v2.png',
  },
  ['partner26-1']: {
    title: 'Founder School & Crecimiento Demo Day',
    description:
      'An invite-only virtual event for accredited investors, featuring early-stage founders from Crecimiento and Founder School pitching AI, blockchain, and DeFi startups.',
    imageUrl: 'https://plabs-assets.s3.us-west-1.amazonaws.com/images/Social_thumbnail_PL_DD_Network_Partner_1.2.png',
  },
};

export const getDemoDayMetadata = (demoDaySlug?: string) =>
  (demoDaySlug && DEMO_DAY_METADATA[demoDaySlug]) || DEMO_DAY_METADATA.all;

export const OFFICE_HOURS_STEPS = {
  MEETING_INITIATED: {
    name: 'MEETING_INITIATED',
  },
  MEETING_SCHEDULED: {
    name: 'MEETING_SCHEDULED',
  },
  NOT_HAPPENED: {
    name: 'not-happened',
  },
  MEETING_RESCHEDULED: {
    name: 'MEETING_RESCHEDULED',
  },
};

export const TROUBLES_INFO = {
  didntHappened: {
    name: "Meeting didn't happen",
    reasons: [],
  },
  technicalIssues: {
    name: 'Faced Technical Issues',
    reasons: [],
  },
};

export const NOT_SCHEDULED_OPTIONS = [
  'Link is broken',
  'I plan to schedule soon',
  'Preferred slot is not available',
  'Other',
];

export const DIDNTHAPPENEDOPTIONS = [
  {
    name: "Meeting link didn't work",
  },
  {
    name: 'Got rescheduled',
  },
  {
    name: 'Got cancelled',
  },
  {
    name: "Member didn't show up",
  },
  {
    name: 'I could not make it',
  },
  { name: 'Call quality issues' },
  {
    name: 'Other',
  },
];

export const TECHNICALISSUESOPTIONS = [
  { name: 'Noise or disturbance during the call' },
  { name: 'Network issue' },
  { name: 'Other' },
];

export const NOTIFICATION_TYPES = {
  meetingInitiated: {
    name: 'MEETING_INITIATED',
  },
  meetingScheduled: {
    name: 'MEETING_SCHEDULED',
  },
  meetingRescheduled: {
    name: 'MEETING_RESCHEDULED',
  },
};

export const RATINGS = [
  {
    value: 1,
    backgroundColor: '#FFD9C9',
    disableColor: '#e3e3e3',
  },

  {
    value: 2,
    backgroundColor: '#FFF2C9',
    disableColor: '#f1f1f1',
  },

  {
    value: 3,
    backgroundColor: '#FFF2C9',
    disableColor: '#f1f1f1',
  },

  {
    value: 4,
    backgroundColor: '#C5F9D0',
    disableColor: '#e5e5e5',
  },

  {
    value: 5,
    backgroundColor: '#C5F9D0',
    disableColor: '#e5e5e5',
  },
];

export const FEEDBACK_RESPONSE_TYPES = {
  positive: {
    name: 'POSITIVE',
  },
  negative: {
    name: 'NEGATIVE',
  },
};

export const NOTIFICATION_REFETCH_TIME = 300000;

export const HOME_PAGE_LINKS = {
  FEATURED_REQUEST_URL: 'https://airtable.com/appgb6O7eF6mBEl8t/pagZ15qnE9hcxpuP0/form',
  FOCUSAREA_PROTOCOL_LABS_VISION_URL:
    'https://protocol.ai/blog/transcription-pl-vision-driving-a-breakthroughs-in-computing-to-push-humanity-forward/',
};

export const ALLOWED_ROLES_TO_MANAGE_IRL_EVENTS = ['DIRECTORYADMIN'];

export const IAM_GOING_POPUP_MODES = {
  ADD: 'ADD',
  EDIT: 'EDIT',
  ADMINADD: 'ADMINADD',
};

export const PLN_LOCATIONS = [
  {
    id: 1,
    location: 'Kyoto',
    flag: '&#127471;&#127477;',
    icon: '/images/irl/kyoto.svg',
    pastEvents: 7,
    upcomingEvents: 6,
    isActive: true,
  },
  {
    id: 2,
    location: 'Mumbai',
    flag: '&#127470;&#127475;',
    icon: '/images/irl/mumbai.svg',
    pastEvents: 4,
    upcomingEvents: 10,
    isActive: false,
  },
  {
    id: 3,
    location: 'Australia',
    flag: '&#127462;&#127482;',
    icon: '/images/irl/australia.svg',
    pastEvents: 2,
    upcomingEvents: 4,
    isActive: false,
  },
  {
    id: 4,
    location: 'France',
    flag: '&#127467;&#127479;',
    icon: '/images/irl/france.svg',
    pastEvents: 8,
    upcomingEvents: 2,
    isActive: false,
  },
  {
    id: 5,
    location: 'USA',
    flag: '&#127482;&#127480;',
    icon: '',
    pastEvents: 2,
    upcomingEvents: 3,
    isActive: false,
  },
  {
    id: 6,
    location: 'Bali',
    flag: '&#127470;&#127465',
    icon: '',
    pastEvents: 1,
    upcomingEvents: 6,
    isActive: false,
  },
  {
    id: 7,
    location: 'Brazil',
    flag: '&#127463;&#127479;',
    icon: '',
    pastEvents: 3,
    upcomingEvents: 2,
    isActive: false,
  },
  {
    id: 8,
    location: 'Bangalore',
    flag: '&#127470;&#127475;',
    icon: '',
    pastEvents: 5,
    upcomingEvents: 7,
    isActive: false,
  },
  {
    id: 9,
    location: 'Canberra',
    flag: '&#127462;&#127482;',
    icon: '',
    pastEvents: 4,
    upcomingEvents: 3,
    isActive: false,
  },
  {
    id: 10,
    location: 'Bangalore',
    flag: '&#127470;&#127475;',
    icon: '',
    pastEvents: 5,
    upcomingEvents: 7,
    isActive: false,
  },
  {
    id: 11,
    location: 'Canberra',
    flag: '&#127462;&#127482;',
    icon: '',
    pastEvents: 4,
    upcomingEvents: 3,
    isActive: false,
  },
];

export const IRL_ATTENDEE_FORM_ERRORS = {
  CHECKOUT_DATE_REQUIRED: 'Departure date is required',
  CHECKIN_DATE_REQUIRED: 'Arrival date is required',
  DATE_DIFFERENCE: 'Departure date should be greater than or equal to the Arrival date',
  SELECT_MEMBER: 'Please select a member',
  SELECT_GATHERING: 'At least one Gathering should be selected',
};

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const IRL_SUBMIT_FORM_LINK = 'https://eventsmanagement.labweek.io/';

export const LOGIN_BANNER_URL = 'https://plabs-assets.s3.us-west-1.amazonaws.com/images/login-banner.png';
export const IRL_DEFAULT_TOPICS =
  "AI,Apps,AR/VR,Argentina,Automation,AVS,BCI,Capital Allocation,Collaboration,Compliance,Compute,Cryptography,Culture,Decentralized IP,Decentralized Compute,Decentralized AI,DeFi,DePin,DeSci,Dev Tooling,Distributed Systems,Encryption,Events,Extended Reality,Filecoin,Funding Mechanism,Fundraising,Governance,Growth,GTM,Hackathon,Hard Tech,Human Organization,Human AI-Cooperation,Incentives,InfoSec,Interoperability,IoT,Longevity & Biotech,Marketing,Networks,Neurotech,OpSec,Partnerships,Privacy,Product Market Fit,Products,Public Goods,Real World Crypto,Retrieval,RWA,Scaling,Security,SLA's,Startups,Storage,Sustainability,Tokenomics,UI/UX,Wallet,Web3,ZK Proofs";

export const GROUP_TYPES = {
  TEAM: 'Team',
  PROJECT: 'Project',
};

export const SIGN_UP = {
  POLICY_URL: 'https://protocol.ai/legal/',
};

export const PROJECT_NAME = 'Protocol Labs Directory';
export const FOLLOW_ENTITY_TYPES = {
  LOCATION: 'EVENT_LOCATION',
  EVENT: 'EVENT',
  PROJECT: 'PROJECT',
};

export const DAILY_CHAT_LIMIT = 10;

export const DEFAULT_ASK_TAGS = [
  'User Intro',
  'Hiring',
  'Marketing',
  'Investor Intro/Funding',
  'GTM/Biz Strategy',
  'Technical Support',
  'General',
  'Vendor Intro',
  'Events/Sponsorships',
  'Global Employment',
  'People Management',
  'Tokenomics',
  'Legal & Compliance',
  'Mentorship',
  'Feedback',
];

export const IRL_AIRTABLE_FORM_LINK = 'https://airtable.com/appgb6O7eF6mBEl8t/pagYqoRNnscWBQKSp/form';

export const DEFAULT_PROJECT_TAGS = [
  { value: 'ai', label: 'AI' },
  { value: 'ai_x_crypto', label: 'AI x Crypto' },
  { value: 'bci', label: 'BCI' },
  { value: 'blockchain_infrastructure', label: 'Blockchain Infrastructure' },
  { value: 'blockchain_security', label: 'Blockchain Security' },
  { value: 'capital', label: 'Capital' },
  { value: 'collaboration', label: 'Collaboration' },
  { value: 'compute', label: 'Compute' },
  { value: 'consensus_scalability', label: 'Consensus & Scalability' },
  { value: 'consultancy', label: 'Consultancy' },
  { value: 'consumer', label: 'Consumer' },
  { value: 'creative_services', label: 'Creative Services' },
  { value: 'dao_tooling', label: 'DAO Tooling' },
  { value: 'data_tooling', label: 'Data Tooling' },
  { value: 'defi_fintech', label: 'DeFi/Fintech' },
  { value: 'decentralized_identity', label: 'Decentralized Identity' },
  { value: 'decentralized_storage', label: 'Decentralized Storage' },
  { value: 'desci', label: 'DeSci' },
  { value: 'developer_tooling', label: 'Developer Tooling' },
  { value: 'discontinued', label: 'Discontinued' },
  { value: 'education', label: 'Education' },
  { value: 'enterprise_solutions', label: 'Enterprise Solutions' },
  { value: 'events_tooling', label: 'Events Tooling' },
  { value: 'foundation', label: 'Foundation' },
  { value: 'frontier_tech', label: 'Frontier Tech' },
  { value: 'funding_mechanisms', label: 'Funding Mechanisms' },
  { value: 'gaming_metaverse', label: 'Gaming/Metaverse' },
  { value: 'governance', label: 'Governance' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'hrtech', label: 'HRTech' },
  { value: 'iot', label: 'IoT' },
  { value: 'multimedia', label: 'Multimedia' },
  { value: 'nft', label: 'NFT' },
  { value: 'productivity', label: 'Productivity' },
  { value: 'service_providers', label: 'Service Providers' },
  { value: 'social_networking', label: 'Social Networking' },
  { value: 'sustainability', label: 'Sustainability' },
  { value: 'treasury_management', label: 'Treasury Management' },
  { value: 'verifiable_storage_privacy', label: 'Verifiable Storage & Privacy' },
  { value: 'vr_ar', label: 'VR/AR' },
  { value: 'zk_proofs', label: 'ZK Proofs' },
];

export const PROJECT_README_DEFAULT =
  "## Sample Template\n### Goals \nExplain the problems, use case or user goals this project focuses on\n### Proposed Solution\nHow will this project solve the user problems & achieve it's goals\n### Milestones\n| Milestone | Milestone Description | When |\n| - | - | - |\n| content | content | content |\n| content | content | content |\n                \n### Contributing Members\n| Member Name | Member Role | GH Handle | Twitter/Telegram |\n| - | - | - | - |\n| content | content | content | content |\n| content | content | content | content |\n\n### Reference Documents\n- [Reference Document](https://plsummit23.labweek.io/)\n\n";

export const EVENTS_OPTIONS = [
  { value: 'All', label: 'All' },
  { value: 'Upcoming', label: 'Upcoming' },
  { value: 'Past', label: 'Past' },
];

export const IRL_EVENTS_DEFAULT_IMAGE = 'https://plabs-assets.s3.us-west-1.amazonaws.com/Default+IRL+event-logo.svg';

export const EVENTS_SUBSCRIPTION_URL =
  'https://plnnews.substack.com/subscribe?utm_source=menu&simple=true&next=https%3A%2F%2Fplnnews.substack.com%2F';

export const EVENTS_SUBMIT_FORM_TYPES = {
  MARK_PRESENCE: 'mark-presence',
  UPCOMING: 'upcoming',
  PAST: 'past',
  ALL: 'all',
};

export const GROUPS_URL = 'https://protosphere.plnetwork.io/groups';

export const DEMO_DAY_ANALYTICS = {
  ON_LANDING_PAGE_OPENED: 'demo-day-landing-page-opened',
  ON_LANDING_TIME_ON_PAGE: 'demo-day-landing-time-on-page',
  ON_LANDING_LOGIN_BUTTON_CLICKED: 'demo-day-landing-login-button-clicked',
  ON_LANDING_REQUEST_INVITE_BUTTON_CLICKED: 'demo-day-landing-request-invite-button-clicked',
  ON_LANDING_TEAM_CARD_CLICKED: 'demo-day-landing-team-card-clicked',
  ON_LANDING_TEAM_WEBSITE_CLICKED: 'demo-day-landing-team-website-clicked',
  ON_LANDING_INVESTOR_PROFILE_LINK_CLICKED: 'demo-day-landing-investor-profile-link-clicked',
  ON_ACCESS_DENIED_MODAL_SHOWN: 'demo-day-access-denied-modal-shown',
  ON_ACCESS_DENIED_USER_NOT_WHITELISTED_MODAL_SHOWN: 'demo-day-access-denied-user-not-whitelisted-modal-shown',
  ON_ACCESS_DENIED_REQUEST_INVITE_CLICKED: 'demo-day-access-denied-request-invite-clicked',
  ON_INVESTOR_PENDING_VIEW_PAGE_OPENED: 'demo-day-investor-pending-view-page-opened',
  ON_INVESTOR_PENDING_VIEW_GO_TO_INVESTOR_PROFILE_BUTTON_CLICKED:
    'demo-day-investor-pending-view-go-to-profile-clicked',
  ON_INVESTOR_PENDING_VIEW_ADD_TO_CALENDAR_BUTTON_CLICKED: 'demo-day-investor-pending-view-add-to-calendar-clicked',
  ON_ADD_TO_CALENDAR_MODAL_GOOGLE_CALENDAR_CLICKED: 'demo-day-add-to-calendar-modal-google-calendar-clicked',
  ON_ADD_TO_CALENDAR_MODAL_ICAL_CLICKED: 'demo-day-add-to-calendar-modal-ical-clicked',
  ON_INVESTOR_PENDING_VIEW_GO_TO_DEMO_DAY_BUTTON_CLICKED: 'demo-day-investor-pending-view-go-to-demo-day-clicked',
  ON_INVESTOR_PROFILE_PAGE_OPENED: 'demo-day-investor-profile-page-opened',
  ON_INVESTOR_PROFILE_EDIT_STARTED: 'demo-day-investor-profile-edit-started',
  ON_INVESTOR_PROFILE_UPDATED: 'demo-day-investor-profile-updated',
  ON_FOUNDER_PENDING_VIEW_PAGE_OPENED: 'demo-day-founder-pending-view-page-opened',
  ON_FOUNDER_TEAM_FUNDRAISING_CARD_CLICKED: 'demo-day-founder-team-fundraising-card-clicked',
  ON_FOUNDER_EDIT_TEAM_PROFILE_BUTTON_CLICKED: 'demo-day-founder-edit-team-profile-button-clicked',
  ON_FOUNDER_SAVE_TEAM_DETAILS_CLICKED: 'demo-day-founder-save-team-details-clicked',
  ON_FOUNDER_CANCEL_TEAM_DETAILS_CLICKED: 'demo-day-founder-cancel-team-details-clicked',
  ON_FOUNDER_DEMO_MATERIAL_UPLOAD_STARTED: 'demo-day-founder-demo-material-upload-started',
  ON_FOUNDER_DEMO_MATERIAL_UPLOAD_SUCCESS: 'demo-day-founder-demo-material-upload-success',
  ON_FOUNDER_DEMO_MATERIAL_UPLOAD_FAILED: 'demo-day-founder-demo-material-upload-failed',
  ON_FOUNDER_DEMO_MATERIAL_DELETED: 'demo-day-founder-demo-material-deleted',
  ON_FOUNDER_DEMO_MATERIAL_VIEWED: 'demo-day-founder-demo-material-viewed',
  ON_ACTIVE_VIEW_PAGE_OPENED: 'demo-day-active-view-page-opened',
  ON_ACTIVE_VIEW_TIME_ON_PAGE: 'demo-day-active-view-time-on-page',
  ON_ACTIVE_VIEW_FILTERS_APPLIED: 'demo-day-active-view-filters-applied',
  ON_ACTIVE_VIEW_TEAM_CARD_CLICKED: 'demo-day-active-view-team-card-clicked',
  ON_ACTIVE_VIEW_TEAM_PITCH_DECK_VIEWED: 'demo-day-active-view-team-pitch-deck-viewed',
  ON_ACTIVE_VIEW_TEAM_PITCH_VIDEO_VIEWED: 'demo-day-active-view-team-pitch-video-viewed',
  ON_ACTIVE_VIEW_TEAM_PITCH_VIDEO_WATCH_TIME: 'demo-day-active-view-team-pitch-video-watch-time',
  ON_ACTIVE_VIEW_LIKE_COMPANY_CLICKED: 'demo-day-active-view-like-company-clicked',
  ON_ACTIVE_VIEW_CONNECT_COMPANY_CLICKED: 'demo-day-active-view-connect-company-clicked',
  ON_ACTIVE_VIEW_INVEST_COMPANY_CLICKED: 'demo-day-active-view-invest-company-clicked',
  ON_ACTIVE_VIEW_REFER_COMPANY_CLICKED: 'demo-day-active-view-refer-company-clicked',
  ON_ACTIVE_VIEW_INTRO_COMPANY_CLICKED: 'demo-day-active-view-intro-company-clicked',
  ON_ACTIVE_VIEW_INTRO_COMPANY_CANCEL_CLICKED: 'demo-day-active-view-intro-company-cancel-clicked',
  ON_ACTIVE_VIEW_INTRO_COMPANY_CONFIRM_CLICKED: 'demo-day-active-view-intro-company-confirm-clicked',
  ON_ACTIVE_VIEW_GIVE_FEEDBACK_CLICKED: 'demo-day-active-view-give-feedback-clicked',
  ON_ACTIVE_VIEW_FEEDBACK_SUBMITTED: 'demo-day-active-view-feedback-submitted',
  ON_INVESTOR_PROFILE_ADD_TEAM_LINK_CLICKED: 'demo-day-investor-profile-add-team-link-clicked',
  ON_INVESTOR_PROFILE_TEAM_SELECTED: 'demo-day-investor-profile-team-selected',
  ON_TEAM_PROFILE_READY: 'demo-day-team-profile-ready',
  ON_PROTOCOL_LABS_LINK_CLICKED: 'demo-day-protocol-labs-link-clicked',
  ON_CONFIDENTIALITY_MODAL_SUBMITTED: 'demo-day-confidentiality-modal-submitted',
  ON_CONFIDENTIALITY_MODAL_CLOSED: 'demo-day-confidentiality-modal-closed',
  ON_ACTIVE_VIEW_WELCOME_VIDEO_VIEWED: 'demo-day-active-view-welcome-video-viewed',
  ON_ACTIVE_VIEW_TEAM_CARD_VIEWED: 'demo-day-active-view-team-card-viewed',
  ON_FOUNDER_PENDING_VIEW_WEBSITE_LINK_CLICKED: 'demo-day-founder-pending-view-website-link-clicked',
  ON_COMPLETED_VIEW_PAGE_OPENED: 'demo-day-completed-view-page-opened',
  ON_COMPLETED_VIEW_APPLY_FOR_NEXT_DEMO_DAY_CLICKED: 'demo-day-completed-view-apply-for-next-demo-day-clicked',
  ON_COMPLETED_VIEW_GIVE_FEEDBACK_CLICKED: 'demo-day-completed-view-give-feedback-clicked',
  ON_COMPLETED_VIEW_KEEP_PROFILE_UPDATED_CLICKED: 'demo-day-completed-view-keep-profile-updated-clicked',
  ON_COMPLETED_VIEW_FEEDBACK_SUBMITTED: 'demo-day-completed-view-feedback-submitted',
  ON_COMPLETED_VIEW_SHOW_MORE_LOGOS_CLICKED: 'demo-day-completed-view-show-more-logos-clicked',
  ON_COMPLETED_VIEW_SHOW_MORE_TEAMS_CLICKED: 'demo-day-completed-view-show-more-teams-clicked',
  ON_COMPLETED_VIEW_TEAM_CARD_CLICKED: 'demo-day-completed-view-team-card-clicked',
  ON_COMPLETED_VIEW_TEAM_FOLLOWED: 'demo-day-completed-view-team-followed',
  ON_COMPLETED_VIEW_TEAM_UNFOLLOWED: 'demo-day-completed-view-team-unfollowed',
  ON_ACTIVE_VIEW_SHOW_MORE_LOGOS_CLICKED: 'demo-day-active-view-show-more-logos-clicked',
  ON_INVESTOR_PROFILE_ADD_DETAILS_CLICKED: 'demo-day-investor-profile-add-details-clicked',
  ON_INVESTOR_PROFILE_NOT_AN_INVESTOR_CLICKED: 'demo-day-investor-profile-not-an-investor-clicked',
  ON_INVESTOR_COMMUNICATIONS_SETTINGS_UPDATED: 'demo-day-investor-communications-settings-updated',
  ON_DEMO_DAY_LIST_CARD_CLICKED: 'demo-day-list-card-clicked',
  ON_LANDING_INVESTORS_LINK_CLICKED: 'demo-day-landing-investors-link-clicked',
  ON_APPLICATION_MODAL_FIELD_ENTERED: 'demo-day-application-modal-field-entered',
  ON_APPLICATION_MODAL_CANCELED: 'demo-day-application-modal-canceled',
  ON_APPLICATION_MODAL_SUBMITTED: 'demo-day-application-modal-submitted',
  ON_APPLICATION_MODAL_AUTO_SUBMITTED: 'demo-day-application-modal-auto-submitted',
  ON_SUBSCRIBE_TO_DEMO_DAY_CLICKED: 'demo-day-subscribe-to-demo-day-clicked',
  ON_ACCOUNT_CREATED_SUCCESS_MODAL_CONTINUE_TO_LOGIN_CLICKED: 'demo-day-application-success-modal-continue-clicked',
  ON_INVESTOR_DRAWER_INPUT_CHANGED: 'demo-day-investor-drawer-input-changed',
  ON_INVESTOR_DRAWER_FORM_SAVED: 'demo-day-investor-drawer-form-saved',
  ON_ANALYTICS_REPORT_PAGE_OPENED: 'demo-day-analytics-report-page-opened',
  ON_ANALYTICS_REPORT_TIME_ON_PAGE: 'demo-day-analytics-report-time-on-page',
  ON_DEMO_DAY_ANALYTICS_PAGE_OPENED: 'demo-day-analytics-page-opened',
  ON_DEMO_DAY_ANALYTICS_PAGE_LEFT: 'demo-day-analytics-page-left',
  ON_DEMO_DAY_ANALYTICS_TIME_ON_PAGE: 'demo-day-analytics-time-on-page',
};

export const AI_APPS_ANALYTICS = {
  PAGE_VIEWED: 'ai_apps_page_viewed',
  CREATE_MODAL_OPENED: 'ai_apps_create_modal_opened',
  CREATE_MODAL_CLOSED: 'ai_apps_create_modal_closed',
  STARTER_KIT_DOWNLOADED: 'ai_apps_starter_kit_downloaded',
  STARTER_KIT_DOWNLOAD_FAILED: 'ai_apps_starter_kit_download_failed',
  STARTER_KIT_NOTIFICATION_CLICKED: 'ai_apps_starter_kit_notification_clicked',
  CARD_CLICKED: 'ai_apps_card_clicked',
  AUTHOR_CLICKED: 'ai_apps_author_clicked',
  DETAIL_PAGE_VIEWED: 'ai_apps_detail_page_viewed',
  OPEN_IN_NEW_TAB_CLICKED: 'ai_apps_open_in_new_tab_clicked',
  CONNECT_PAGE_VIEWED: 'ai_apps_connect_page_viewed',
  CONNECT_SIGN_IN_CLICKED: 'ai_apps_connect_sign_in_clicked',
  CONNECT_APPROVED: 'ai_apps_connect_approved',
  CONNECT_DENIED: 'ai_apps_connect_denied',
  CONNECT_EXPIRED: 'ai_apps_connect_expired',
  CONNECT_ERROR: 'ai_apps_connect_error',
  ACCESS_DENIED: 'ai_apps_access_denied',
  IFRAME_LOADED: 'ai_apps_iframe_loaded',
  IFRAME_LOAD_FAILED: 'ai_apps_iframe_load_failed',
  FEEDBACK_SUBMITTED: 'ai_apps_feedback_submitted',
  FEEDBACK_SUBMIT_FAILED: 'ai_apps_feedback_submit_failed',
  FEEDBACK_REVIEW_VIEWED: 'ai_apps_feedback_review_viewed',
  FEEDBACK_TAB_FILTERED: 'ai_apps_feedback_tab_filtered',
  FEEDBACK_EXPORTED: 'ai_apps_feedback_exported',
  FEEDBACK_STATUS_CHANGED: 'ai_apps_feedback_status_changed',
  FEEDBACK_DIALOG_OPENED: 'ai_apps_feedback_dialog_opened',
  FEEDBACK_COMMENTS_TAB_CLICKED: 'ai-apps-feedback-comments-tab-clicked',
  FEEDBACK_SCREENSHOT_CLICKED: 'ai_apps_feedback_screenshot_clicked',
  FEEDBACK_SCREENSHOT_CAPTURE_DENIED: 'ai_apps_feedback_screenshot_capture_denied',
  FEEDBACK_SCREENSHOT_CAPTURE_FAILED: 'ai_apps_feedback_screenshot_capture_failed',
  FEEDBACK_SCREENSHOT_CAPTURE_CANCELLED: 'ai_apps_feedback_screenshot_capture_cancelled',
  FEEDBACK_SCREENSHOT_REGION_SELECTED: 'ai_apps_feedback_screenshot_region_selected',
  FEEDBACK_SCREENSHOT_ADDED: 'ai_apps_feedback_screenshot_added',
  FEEDBACK_SCREENSHOT_ANNOTATOR_DISCARDED: 'ai_apps_feedback_screenshot_annotator_discarded',
  FEEDBACK_SCREENSHOT_EDIT_OPENED: 'ai_apps_feedback_screenshot_edit_opened',
  FEEDBACK_SCREENSHOT_EDIT_SAVED: 'ai_apps_feedback_screenshot_edit_saved',
  FEEDBACK_SCREENSHOT_REMOVED: 'ai_apps_feedback_screenshot_removed',
  FEEDBACK_PINS_OPENED: 'ai_apps_feedback_pins_opened',
  FEEDBACK_PIN_ADDED: 'ai_apps_feedback_pin_added',
  FEEDBACK_PIN_REMOVED: 'ai_apps_feedback_pin_removed',
  FEEDBACK_REPLY_SENT: 'ai_apps_feedback_reply_sent',
  FEEDBACK_REPLY_DELETED: 'ai_apps_feedback_reply_deleted',
  FEEDBACK_REPLY_EDITED: 'ai_apps_feedback_reply_edited',
  FEEDBACK_COMMENT_SUBMITTED: 'ai_apps_feedback_comment_submitted',
  FEEDBACK_COMMENT_EDITED: 'ai_apps_feedback_comment_edited',
  FEEDBACK_COMMENT_DELETED: 'ai_apps_feedback_comment_deleted',
  FEEDBACK_APP_CAPTURE: 'ai_apps_feedback_app_capture',
  FEEDBACK_AUTO_SHOT_REMOVED: 'ai_apps_feedback_auto_shot_removed',
  FEEDBACK_AUTO_SHOT_SKIPPED: 'ai_apps_feedback_auto_shot_skipped',
  FEEDBACK_PICK_PART_CANCELLED: 'ai_apps_feedback_pick_part_cancelled',
  FEEDBACK_SCREEN_SHARE_FALLBACK: 'ai_apps_feedback_screen_share_fallback',
  FEEDBACK_PIN_DETACHED: 'ai_apps_feedback_pin_detached',
  FEEDBACK_PIN_CROP_FAILED: 'ai_apps_feedback_pin_crop_failed',
  FEEDBACK_BRIDGE_UNAVAILABLE: 'ai_apps_feedback_bridge_unavailable',
  FEEDBACK_SCREENSHOT_TOOL_SELECTED: 'ai_apps_feedback_screenshot_tool_selected',
  FEEDBACK_IMAGE_ATTACHED: 'ai_apps_feedback_image_attached',
  FEEDBACK_TOO_LARGE: 'ai_apps_feedback_too_large',
  VIEW_FEEDBACK_CLICKED: 'ai_apps_view_feedback_clicked',
  SECRETS_PANEL_OPENED: 'ai_apps_secrets_panel_opened',
  SECRETS_DEPLOY_CLICKED: 'ai_apps_secrets_deploy_clicked',
  SECRETS_DEPLOY_SUCCEEDED: 'ai_apps_secrets_deploy_succeeded',
  SECRETS_DEPLOY_FAILED: 'ai_apps_secrets_deploy_failed',
  DRAFT_SETUP_VIEWED: 'ai_apps_draft_setup_viewed',
  MANAGE_MENU_OPENED: 'ai_apps_manage_menu_opened',
  EDIT_DETAILS_OPENED: 'ai_apps_edit_details_opened',
  EDIT_DETAILS_SAVED: 'ai_apps_edit_details_saved',
  EDIT_DETAILS_FAILED: 'ai_apps_edit_details_failed',
  FEEDBACK_SETTING_CHANGED: 'ai_apps_feedback_setting_changed',
  DEPLOYMENT_SETTINGS_OPENED: 'ai_apps_deployment_settings_opened',
  DELETE_APP_OPENED: 'ai_apps_delete_app_opened',
  DELETE_APP_CANCELLED: 'ai_apps_delete_app_cancelled',
  DELETE_APP_CONFIRMED: 'ai_apps_delete_app_confirmed',
  DELETE_APP_FAILED: 'ai_apps_delete_app_failed',
  APP_DETAILS_OPENED: 'ai_apps_app_details_opened',
  PRD_OPEN_IN_NEW_TAB_CLICKED: 'ai_apps_prd_open_in_new_tab_clicked',
  PRD_PAGE_VIEWED: 'ai_apps_prd_page_viewed',
  DEPLOYMENT_LOGS_OPENED: 'ai_apps_deployment_logs_opened',
  DEPLOYMENT_LOGS_TAB_SWITCHED: 'ai_apps_deployment_logs_tab_switched',
  DEPLOYMENT_LOGS_EXPORTED: 'ai_apps_deployment_logs_exported',
  SEARCH_APPLIED: 'ai_apps_search_applied',
  CREATOR_FILTER_SELECTED: 'ai_apps_creator_filter_selected',
  TAG_FILTER_SELECTED: 'ai_apps_tag_filter_selected',
  SORT_CHANGED: 'ai_apps_sort_changed',
  FILTERS_CLEARED: 'ai_apps_filters_cleared',
  EMPTY_RESULTS_SHOWN: 'ai_apps_empty_results_shown',
  MANAGE_ACCESS_OPENED: 'ai_apps_manage_access_opened',
  // LAB-2745: named in the ticket's Metrics section (kebab-case, unlike the older events above).
  TESTING_USERS_OPENED: 'ai-apps-testing-users-opened',
  ACCESS_SAVED: 'ai_apps_access_saved',
  ACCESS_SAVE_FAILED: 'ai_apps_access_save_failed',
  PRIVATE_BLOCKED: 'ai_apps_private_blocked',
  PUBLISHED_APP_OPENED: 'ai_apps_published_app_opened',
  PUBLISHED_APP_UNAVAILABLE: 'ai_apps_published_app_unavailable',
  ACCESS_REDEPLOY_PROMPTED: 'ai_apps_access_redeploy_prompted',
  ACCESS_REDEPLOY_CLICKED: 'ai_apps_access_redeploy_clicked',
  ACCESS_REDEPLOY_DISMISSED: 'ai_apps_access_redeploy_dismissed',
  PUBLIC_ENDPOINTS_SAVED: 'ai_apps_public_endpoints_saved',
  PUBLIC_ENDPOINTS_SAVE_FAILED: 'ai_apps_public_endpoints_save_failed',
  PUBLIC_ENDPOINTS_REDEPLOY_CLICKED: 'ai_apps_public_endpoints_redeploy_clicked',
  FEEDBACK_SHORTCUT_USED: 'ai_apps_feedback_shortcut_used',
  FEEDBACK_SHORTCUTS_HELP_OPENED: 'ai_apps_feedback_shortcuts_help_opened',
  ENVIRONMENT_SELECTED: 'ai_apps_environment_selected',
  TARGET_TEARDOWN_CLICKED: 'ai_apps_target_teardown_clicked',
  TARGET_TEARDOWN_CONFIRMED: 'ai_apps_target_teardown_confirmed',
  TARGET_TEARDOWN_FAILED: 'ai_apps_target_teardown_failed',
  DEPLOY_KEY_CREATED: 'ai_apps_deploy_key_created',
  DEPLOY_KEY_CREATE_FAILED: 'ai_apps_deploy_key_create_failed',
  DEPLOY_KEY_COPIED: 'ai_apps_deploy_key_copied',
  DEPLOY_KEY_REVOKE_OPENED: 'ai_apps_deploy_key_revoke_opened',
  DEPLOY_KEY_REVOKE_CANCELLED: 'ai_apps_deploy_key_revoke_cancelled',
  DEPLOY_KEY_REVOKED: 'ai_apps_deploy_key_revoked',
  DEPLOY_KEY_REVOKE_FAILED: 'ai_apps_deploy_key_revoke_failed',
  FEEDBACK_STATUS_FILTERED: 'ai_apps_feedback_status_filtered',
  APP_SESSION_STARTED: 'ai_apps_app_session_started',
  APP_SESSION_FAILED: 'ai_apps_app_session_failed',
};

export const MCP_ANALYTICS_EVENTS = {
  SETTINGS_SECTION_VIEWED: 'mcp-settings-section-viewed',
  SETUP_SNIPPET_COPIED: 'mcp-setup-snippet-copied',
  CONNECT_PAGE_VIEWED: 'mcp-connect-page-viewed',
  CONNECT_SIGN_IN_CLICKED: 'mcp-connect-sign-in-clicked',
  CONNECT_APPROVED: 'mcp-connect-approved',
  CONNECT_DENIED: 'mcp-connect-denied',
  CONNECT_ERROR: 'mcp-connect-error',
  AUTHORIZATION_REVOKED: 'mcp-authorization-revoked',
  AUTHORIZATION_REVOKE_FAILED: 'mcp-authorization-revoke-failed',
  WARM_PATH_FEEDBACK_OPENED: 'mcp-warm-path-feedback-opened',
  WARM_PATH_FEEDBACK_SUBMITTED: 'mcp-warm-path-feedback-submitted',
  WARM_PATH_NOTE_OPENED: 'mcp-warm-path-note-opened',
  WARM_PATH_NOTE_SUBMITTED: 'mcp-warm-path-note-submitted',
  WARM_PATH_NOTE_CLEARED: 'mcp-warm-path-note-cleared',
  // Settings → MCP connections (LAB-2995)
  CONNECTIONS_PAGE_VIEWED: 'mcp-connections-page-viewed',
  PERMISSIONS_DRAWER_OPENED: 'mcp-permissions-drawer-opened',
  SCOPE_LEVELS_SAVED: 'mcp-scope-levels-saved',
  SCOPE_LEVELS_SAVE_FAILED: 'mcp-scope-levels-save-failed',
  ACCESS_REQUEST_OPENED: 'mcp-access-request-opened',
  CONTACT_ACK_CHECKED: 'mcp-contact-ack-checked',
  // Discovery hints: launch bar + contextual hints (LAB-3033)
  HINT_SHOWN: 'mcp-hint-shown',
  HINT_DISMISSED: 'mcp-hint-dismissed',
  HINT_CONNECT_CLICKED: 'mcp-hint-connect-clicked',
  HINT_PROMPT_COPIED: 'mcp-hint-prompt-copied',
  // AI Apps page hint links (LAB-3136)
  HINT_STARTER_KIT_CLICKED: 'mcp-hint-starter-kit-clicked',
  HINT_ALLOW_CHANGES_CLICKED: 'mcp-hint-allow-changes-clicked',
};

export const EDITOR_ANALYTICS = {
  IMAGE_RESIZED: 'editor-image-resized',
};

export const SPV_SPOTLIGHT_ANALYTICS = {
  ON_PAGE_VIEWED: 'spv-spotlight-page-viewed',
  ON_TEAM_CARD_VIEWED: 'spv-spotlight-team-card-viewed',
  ON_REQUEST_ACCESS_CLICKED: 'spv-spotlight-request-access-clicked',
  ON_REQUEST_ACCESS_SUBMITTED: 'spv-spotlight-request-access-submitted',
  ON_REQUEST_ACCESS_BLOCKED: 'spv-spotlight-request-access-blocked',
  ON_REQUEST_ACCESS_FAILED: 'spv-spotlight-request-access-failed',
  ON_SIGN_IN_CLICKED: 'spv-spotlight-sign-in-clicked',
  ON_OPEN_DATA_ROOM_CLICKED: 'spv-spotlight-open-data-room-clicked',
  ON_INVESTOR_PROFILE_CLICKED: 'spv-spotlight-investor-profile-clicked',
  ON_INVESTOR_PROFILE_SAVED: 'spv-spotlight-investor-profile-saved',
  ON_CONTACT_US_CLICKED: 'spv-spotlight-contact-us-clicked',
  ON_EXPLORE_TILE_CLICKED: 'spv-spotlight-explore-tile-clicked',
  ON_FOUNDER_PROFILE_CLICKED: 'spv-spotlight-founder-profile-clicked',
  ON_TEAM_WEBSITE_CLICKED: 'spv-spotlight-team-website-clicked',
  ON_SUPPORT_EMAIL_CLICKED: 'spv-spotlight-support-email-clicked',
};

export const EXPLORE_PL_NETWORK_ANALYTICS = {
  ON_PAGE_VIEWED: 'explore-pl-network-page-viewed',
  ON_PORTFOLIO_VIEW_CHANGED: 'explore-pl-network-portfolio-view-changed',
  ON_MAP_TILE_OPENED: 'explore-pl-network-map-tile-opened',
  ON_TEAM_PROFILE_CLICKED: 'explore-pl-network-team-profile-clicked',
  ON_LIST_SHOW_ALL_TOGGLED: 'explore-pl-network-list-show-all-toggled',
  ON_LOGO_WALL_SHOW_ALL_TOGGLED: 'explore-pl-network-logo-wall-show-all-toggled',
  ON_ENTITY_CLICKED: 'explore-pl-network-entity-clicked',
  ON_SECTION_LINK_CLICKED: 'explore-pl-network-section-link-clicked',
  ON_LOGO_CLICKED: 'explore-pl-network-logo-clicked',
};

/** LAB-3264: the digest reading page `/digest?t=`. No event carries the link token. */
export const DIGEST_ANALYTICS_EVENTS = {
  ON_DIGEST_PAGE_VIEWED: 'digest-page-viewed',
  ON_DIGEST_STORY_READ: 'digest-story-read',
  ON_DIGEST_NETWORK_NEWS_CLICKED: 'digest-network-news-clicked',
  ON_DIGEST_EVENT_CLICKED: 'digest-event-clicked',
  ON_DIGEST_EVENTS_SEE_ALL_CLICKED: 'digest-events-see-all-clicked',
  ON_DIGEST_FORUM_THREAD_CLICKED: 'digest-forum-thread-clicked',
  ON_DIGEST_FORUM_OPEN_CLICKED: 'digest-forum-open-clicked',
  ON_DIGEST_MORE_CLICKED: 'digest-more-clicked',
  ON_DIGEST_LESS_CLICKED: 'digest-less-clicked',
  ON_DIGEST_UNDO_CLICKED: 'digest-undo-clicked',
  ON_DIGEST_TOPICS_SAVED: 'digest-topics-saved',
  ON_DIGEST_TOPICS_MODAL_OPENED: 'digest-topics-modal-opened',
  ON_DIGEST_TOPICS_SIGN_IN_PROMPTED: 'digest-topics-sign-in-prompted',
  // A signed-out press that needs sign-in: a forum thread (LAB-3348), More / Less (LAB-3351), Follow, Comments, Open
  // the forum, Sign in to personalize (LAB-3347).
  ON_DIGEST_SIGN_IN_PROMPTED: 'digest-sign-in-prompted',
  // LAB-3347: the reader's answer to the sign-in prompt: sign-in, sign-up or close.
  ON_DIGEST_SIGN_IN_PROMPT_ANSWERED: 'digest-sign-in-prompt-answered',
  // LAB-3312: the digest email page (/digest/email), opened from the email footer.
  ON_DIGEST_EMAIL_PAGE_VIEWED: 'digest-email-page-viewed',
  ON_DIGEST_EMAIL_UNSUBSCRIBED: 'digest-email-unsubscribed',
  ON_DIGEST_EMAIL_RESUBSCRIBED: 'digest-email-resubscribed',
  ON_DIGEST_EMAIL_FREQUENCY_CHANGED: 'digest-email-frequency-changed',
  ON_DIGEST_EMAIL_UNDO_CLICKED: 'digest-email-undo-clicked',
  ON_DIGEST_EMAIL_SAVE_FAILED: 'digest-email-save-failed',
};
