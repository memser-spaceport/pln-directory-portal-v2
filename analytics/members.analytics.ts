import { IAnalyticsMemberInfo, IMember } from '@/types/members.types';
import { IAnalyticsProjectInfo } from '@/types/project.types';
import { IAnalyticsTeamInfo, IAnalyticsUserInfo } from '@/types/shared.types';
import { MEMBER_ANALYTICS_EVENTS } from '@/utils/constants';
import { useCurrentUserStore } from '@/services/auth/store';
import { usePostHog } from 'posthog-js/react';
import { OnboardingWizardStep } from '@/services/onboarding/store';

export const useMemberAnalytics = () => {
  const postHogProps = usePostHog();

  const captureEvent = (eventName: string, eventParams = {}) => {
    try {
      if (postHogProps?.capture) {
        const allParams = { ...eventParams };
        const userInfo = useCurrentUserStore.getState().currentUser;
        const loggedInUserUid = userInfo?.uid;
        const loggedInUserEmail = userInfo?.email;
        const loggedInUserName = userInfo?.name;
        postHogProps.capture(eventName, { ...allParams, loggedInUserUid, loggedInUserEmail, loggedInUserName });
      }
    } catch (e) {
      console.error(e);
    }
  };

  function onOfficeHourClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_OFFICEHOURS_CLICKED, params);
  }

  function onAddOfficeHourClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_OFFICEHOURS_CLICKED, params);
  }

  function onEditOfficeHourClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_EDIT_OFFICEHOURS_CLICKED, params);
  }

  function onSubmitUpdatedOfficeHours(payload: any) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_SUBMIT_UPDATED__OFFICEHOURS, payload);
  }

  function onProjectContributionEditClicked(member: IMember) {
    const params = {
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_PROJECT_CONTRIBUTIONS_EDIT, params);
  }

  function onProjectContributionAddlicked(member: IMember) {
    const params = {
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_PROJECT_CONTRIBUTIONS_ADD, params);
  }

  function onGithubSeeAllClicked(member: any, user: IAnalyticsUserInfo | null) {
    const params = {
      ...member,
      user,
    };

    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_GITHUB_PROJECT_VIEW_ALL_CLICKED, params);
  }

  function onGithubProjectItemClicked(member: any, user: IAnalyticsUserInfo | null) {
    const params = {
      ...member,
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_GITHUB_PROJECT_ITEM_CLICKED, params);
  }

  function onEditProfileClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };

    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_EDIT_PROFILE_CLICKED, params);
  }

  function onAddExperienceClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_EXPERIENCE_CLICKED, params);
  }

  function onSocialProfileLinkClicked(
    user: IAnalyticsUserInfo | null,
    member: IAnalyticsMemberInfo | null,
    type: string,
    link: string,
  ) {
    const params = {
      user,
      ...member,
      type,
      link,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_SOCIAL_LINK_CLICKED, params);
  }

  function onLearnMoreClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };

    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_LEARN_MORE_BTN_CLICKED, params);
  }

  function onTeamsSeeAllClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_TEAMS_SEE_ALL_CLICKED, params);
  }

  function onTeamClicked(
    user: IAnalyticsUserInfo | null,
    member: IAnalyticsMemberInfo | null,
    team: IAnalyticsTeamInfo | null,
  ) {
    const params = {
      user,
      ...member,
      team,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_TEAM_CLICKED, params);
  }

  function onSeeAllProjectContributionsClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_PROJECT_CONTRIBUTIONS_SEE_ALL_CLICKED, params);
  }

  function onProjectClicked(
    user: IAnalyticsUserInfo | null,
    member: IAnalyticsMemberInfo | null,
    project: IAnalyticsProjectInfo | null,
  ) {
    const params = {
      user,
      ...member,
      project,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_PROJECT_CLICKED, params);
  }

  function onUpdateGitHubHandle(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_GITHUB_HANDLE_UPDATE_CLICKED, params);
  }

  function onMemberCardClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null, viewType: string) {
    const params = {
      user,
      ...member,
      viewType,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_MEMEBR_CLICKED, params);
  }

  function onMemberListFiltersApplied(user: IAnalyticsUserInfo | null, name: string, value: string, page = 'Members') {
    const params = {
      user,
      page,
      name,
      value,
      nameAndValue: `${name}-${value}`,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_FILTERS_APPLIED, params);
  }

  function onViewTypeClicked(user: IAnalyticsUserInfo | null, option: string) {
    const params = {
      option,
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_VIEW_TYPE_CLICKED, params);
  }

  function onSearchClicked(searchValue: string, user: IAnalyticsUserInfo | null) {
    const params = {
      searchValue,
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_SEARCH_CLICKED, params);
  }

  function onSorByClicked(user: IAnalyticsUserInfo | null, option: string) {
    const params = {
      option,
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_SORT_CLICKED, params);
  }

  function onMemberRoleFilterSelectAllClicked(user: IAnalyticsUserInfo | null) {
    const params = {
      page: 'Members',
      filterName: 'Roles',
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_ROLE_FILTER_SELECT_ALL, params);
  }

  function onMemberRoleFilterSearchError(user: IAnalyticsUserInfo | null, searchQuery: string, reason: any) {
    const params = {
      page: 'Members',
      filterName: 'Roles',
      user,
      searchText: searchQuery,
      reason,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_ROLE_FILTER_SEARCH_ERROR, params);
  }

  function onMemberRoleFilterSearchCalled(user: IAnalyticsUserInfo | null, searchQuery: string) {
    const params = {
      page: 'Members',
      filterName: 'Roles',
      user,
      searchText: searchQuery,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_ROLE_FILTER_SEARCH_CALLED, params);
  }

  function onFilterToggleClicked(page: string, option: string, value: boolean, user: IAnalyticsUserInfo | null) {
    const params = {
      page,
      user,
      option,
      value,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_FILTER_TOGGLE_CLICKED, params);
  }

  function onTagSelected(page: string, title: string, user: IAnalyticsUserInfo | null, value: string) {
    const params = {
      page,
      title,
      user,
      value,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_FILTER_TAG_SELECTED, params);
  }

  function onClearAllClicked(page: string, query: any, user: IAnalyticsUserInfo | null) {
    const params = {
      page,
      user,
      query,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_FILTER_CLEAR_ALL_CLICKED, params);
  }

  function onShowFilterResultClicked(user: IAnalyticsUserInfo | null) {
    const params = {
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_VIEW_FILTER_RESULT_CLICKED, params);
  }

  function onFilterCloseClicked(user: IAnalyticsUserInfo | null) {
    const params = {
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_LIST_CLOSE_FILTER_PANEL_CLICKED, params);
  }

  function onMemberEditBySelf(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_EDIT_BY_SELF, params);
  }

  function onMemberEditByAdmin(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_EDIT_BY_ADMIN, params);
  }

  function onMemberDetailsBioReadMoreClicked(member: IAnalyticsMemberInfo | null) {
    const params = {
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BIO_READ_MORE_CLICKED, params);
  }

  function onMemberDetailsBioReadLessClicked(member: IAnalyticsMemberInfo | null) {
    const params = {
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BIO_READ_LESS_CLICKED, params);
  }

  function onMemberDetailsBioEditClicked(member: IAnalyticsMemberInfo | null, user: IAnalyticsUserInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BIO_EDIT_CLICKED, params);
  }

  function onMemberDetailsBioEditCancelClicked(member: IAnalyticsMemberInfo | null, user: IAnalyticsUserInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BIO_EDIT_CANCEL_CLICKED, params);
  }

  function onMemberDetailsBioEditSaveClicked(member: IAnalyticsMemberInfo | null, user: IAnalyticsUserInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BIO_EDIT_SAVE_CLICKED, params);
  }

  function recordBioSave(
    type: string,
    member: IAnalyticsMemberInfo | null,
    user: IAnalyticsUserInfo | null,
    payload?: any,
  ) {
    const params = {
      type,
      user,
      member,
      ...payload,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BIO_EDIT_RECORD_SAVE, params);
  }

  function onClickSeeMoreIrlContribution(user: IAnalyticsUserInfo | null) {
    const params = {
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.ON_CLICK_SEE_MORE_BUTTON_IRL_CONTRIBUTIONS, params);
  }

  function onClickEventIrlContribution(user: IAnalyticsUserInfo | null) {
    const params = {
      user,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAILS_ON_CLICK_IRL_CONTRIBUTIONS, params);
  }

  function onEditExperienceSaveClicked(
    user: IAnalyticsUserInfo | null,
    member: IAnalyticsMemberInfo | null,
    experience: any,
    status: string,
  ) {
    const params = {
      user,
      ...member,
      experience,
      status,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_EDIT_EXPERIENCE_SAVE_CLICKED, params);
  }

  function onAddExperienceSaveClicked(
    user: IAnalyticsUserInfo | null,
    member: IAnalyticsMemberInfo | null,
    experience: any,
    status: string,
  ) {
    const params = {
      user,
      ...member,
      experience,
      status,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_EXPERIENCE_SAVE_CLICKED, params);
  }

  function onDeleteExperienceSaveClicked(
    user: IAnalyticsUserInfo | null,
    member: IAnalyticsMemberInfo | null,
    experience: any,
    status: string,
  ) {
    const params = {
      user,
      ...member,
      experience,
      status,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_DELETE_EXPERIENCE_SAVE_CLICKED, params);
  }

  function onExplorePlNetworkCLicked(params: Record<string, string | null>) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_EXPLORE_PL_NETWORK_CLICKED, params);
  }

  function onOpenProfileByRecommendationEmailLink(
    utmSource: string,
    utmMedium: string,
    utmCode: string,
    recommendedMember: string,
    targetId: string,
    targetEmail: string,
  ) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAILS_BY_RECOMMENDATION_EMAIL_LINK, {
      utmSource,
      utmMedium,
      utmCode,
      recommendedMember,
      targetId,
      targetEmail,
    });
  }

  function onOnboardingWizardOpen() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_OPEN);
  }

  function onOnboardingWizardClose(step: OnboardingWizardStep) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_CLOSE, {
      step,
    });
  }

  function onOnboardingWizardComplete() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_COMPLETE);
  }

  function onOnboardingWizardFinishClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_FINISH_CLICKED);
  }

  function onOnboardingWizardNextClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_NEXT_CLICKED);
  }

  function onOnboardingWizardStartClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_START_CLICKED);
  }

  function onOnboardingWizardBrowseFilesClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_WIZARD_START_CLICKED);
  }

  function onSubscribeToRecommendationsClicked(element: 'bar' | 'widget') {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_SUBSCRIBE_TO_RECOMMENDATIONS_CLICKED, {
      element,
    });
  }

  function onCloseSubscribeToRecommendationsClicked(element: 'bar' | 'widget') {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_CLOSE_SUBSCRIBE_TO_RECOMMENDATIONS_CLICKED, {
      element,
    });
  }

  function onGoToCompleteProfileClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_GO_TO_COMPLETE_PROFILE_CLICKED);
  }

  function onCloseCompleteProfileClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_CLOSE_COMPLETE_PROFILE_CLICKED);
  }

  function onEditProfileDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_PROFILE_DETAILS_EDIT_CLICKED);
  }

  function onSaveProfileDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_PROFILE_DETAILS_SAVE_CLICKED);
  }

  function onPrimaryTeamChanged(params: {
    previousTeam?: { value: string; label: string; role: string } | null;
    newTeam?: { value: string; label: string; role?: string } | null;
    previousRole?: string | null;
    newRole?: string | null;
  }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_PRIMARY_TEAM_CHANGED, params);
  }

  function onEditContactDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_CONTACT_DETAILS_EDIT_CLICKED);
  }

  function onSaveContactDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_CONTACT_DETAILS_SAVE_CLICKED);
  }

  /**
   * A member changed their own job search status.
   *
   * **The answer itself is never in the payload.** `jobSearchStatus` is private
   * (see JOB_SEARCH_STATUS_OPTIONS in services/jobs/job-board-viewer.ts), so
   * this counts the act and not the value. What it measures is whether the
   * profile card gets used outside an application at all, which is the whole
   * reason that card exists.
   *
   * `source` is a parameter rather than a literal in here: the job-board
   * profile drawer writes the same field and can adopt this event without the
   * helper claiming every change came from the profile.
   */
  function onJobSearchStatusChanged(params: { source: string }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_JOB_SEARCH_STATUS_CHANGED, params);
  }

  function onAddExperienceDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_ADD_CLICKED);
  }

  function onEditExperienceDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_EDIT_CLICKED);
  }

  function onDeleteExperienceDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_DELETE_CLICKED);
  }

  function onSaveExperienceDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_EXPERIENCE_DETAILS_SAVE_CLICKED);
  }

  /* ---------------------------------------------- filling Experience from a CV --- */

  /**
   * Someone came back with a newer CV.
   *
   * One value, because there is one press. The empty-row pill that used to sit
   * beside it is gone — the drop area stands open there now, so there is no
   * door to record and an impression is not an intent. The header button is the
   * only place a person still declares "I want to do this again", which is why
   * it is the only place this fires.
   */
  function onCvImportOpened(entry: 'header-button') {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_OPENED, { entry });
  }

  /**
   * What the parser found. `experiences_found` against `experiences_selected`
   * later in the funnel is the one number that says whether the extraction is
   * any good — a document that yields five rows of which one is ever kept is a
   * parser problem wearing a UI problem's clothes.
   */
  function onCvImportParseSucceeded(params: {
    experiences_found: number;
    skills_found: number;
    has_role: boolean;
    has_location: boolean;
  }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_PARSE_SUCCEEDED, params);
  }

  /** The document was read and carried no positions. Not a failure. */
  function onCvImportParseEmpty() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_PARSE_EMPTY);
  }

  /** The read didn't come back. Categories are `CvParseFailure`'s, minus
   *  `aborted` — a cancel is its own event. */
  function onCvImportParseFailed(failure_category: 'rejected' | 'server' | 'network') {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_PARSE_FAILED, { failure_category });
  }

  /**
   * What was actually kept.
   *
   * `experiences_offered` travels with `experiences_selected` so the pair can be
   * read without joining back to the parse event, and `duplicates_overridden`
   * counts the rows someone re-ticked after being told they already had them —
   * if that number is high, the duplicate rule is matching things that aren't
   * the same job.
   */
  function onCvImportSaved(params: {
    experiences_selected: number;
    experiences_offered: number;
    duplicates_overridden: number;
    skills_saved: number;
    filled_role: boolean;
    filled_location: boolean;
  }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_SAVED, params);
  }

  function onCvImportSaveFailed(params: { experiences_selected: number }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_SAVE_FAILED, params);
  }

  /**
   * Where they left. `reading` is someone who changed their mind about the file;
   * `review` is someone who saw what we extracted and didn't want it — which is
   * the more interesting number, and the one no other event can tell you.
   */
  function onCvImportCancelled(stage: 'panel' | 'reading' | 'review') {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_IMPORT_CANCELLED, { stage });
  }

  function onCvPreviewOpened() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_PREVIEW_OPENED);
  }

  function onCvRemoved() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_REMOVED);
  }

  function onCvReplaceStarted() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.CV_REPLACE_STARTED);
  }

  function onMemberCustomSkillAdded() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_CUSTOM_SKILL_ADDED);
  }

  function onAddContributionDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_ADD_CLICKED);
  }

  function onEditContributionDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_EDIT_CLICKED);
  }

  function onDeleteContributionDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_DELETE_CLICKED);
  }

  function onSaveContributionDetailsClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.INLINE_PROFILE_EDITOR_CONTRIBUTION_DETAILS_SAVE_CLICKED);
  }

  function onConnectLinkedInClicked() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_CONNECT_LINKEDIN_CLICKED);
  }

  function onSuccessLinkedInVerification() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_CONNECT_LINKEDIN_SUCCESS);
  }

  function onErrorLinkedInVerification() {
    captureEvent(MEMBER_ANALYTICS_EVENTS.ONBOARDING_CONNECT_LINKEDIN_FAILED);
  }

  function onFixBrokenOfficeHoursLinkClicked(params: Record<string, string | null>) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_FIX_BROKEN_OFFICEHOURS_LINK_CLICKED, params);
  }

  function onBrokenOfficeHoursLinkBookAttemptClicked(params: Record<string, string | null>) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_BROKEN_OFFICEHOURS_LINK_BOOK_ATTEMPT_CLICKED, params);
  }

  function onMembersFiltersChange(filters: URLSearchParams) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_FILTERS_CHANGE, filters);
  }

  function onMembersOHFilterToggled(params: { page: string; option: string; value: string }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_OH_FILTER_TOGGLED, params);
  }

  function onMembersTopicsFilterSearched(params: { page: string; searchText: string }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_TOPICS_FILTER_SEARCHED, params);
  }

  function onMembersTopicsFilterSelected(params: { page: string; topics: string[] }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_TOPICS_FILTER_SELECTED, params);
  }

  function onMembersRolesFilterSearched(params: { page: string; searchText: string }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_ROLES_FILTER_SEARCHED, params);
  }

  function onMembersRolesFilterSelected(params: { page: string; roles: string[] }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_ROLES_FILTER_SELECTED, params);
  }

  function onPortCoFounderFilterToggled(params: { page: string; value: boolean }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_PORTCO_FOUNDER_FILTER_TOGGLED, params);
  }

  function onPortCoFounderFilterVisible(params: { page: string }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBERS_PORTCO_FOUNDER_FILTER_VISIBLE, params);
  }

  function onClickBookWithOther(params: any) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAILS_ON_CLICK_BOOK_WITH_OTHER, params);
  }

  function onAddYourRoleClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_YOUR_ROLE_CLICKED, params);
  }

  function onAddYourLocationClicked(user: IAnalyticsUserInfo | null, member: IAnalyticsMemberInfo | null) {
    const params = {
      user,
      ...member,
    };
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_YOUR_LOCATION_CLICKED, params);
  }

  function onAddTeamDropdownClicked(context: 'profile-edit' | 'signup') {
    const eventName =
      context === 'profile-edit'
        ? MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_TEAM_DROPDOWN_CLICKED
        : MEMBER_ANALYTICS_EVENTS.SIGNUP_ADD_TEAM_DROPDOWN_CLICKED;
    captureEvent(eventName, { context });
  }

  function onAddTeamModalCancel(teamName: string) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_TEAM_MODAL_CANCEL, { teamName });
  }

  function onAddTeamModalSubmit(teamName: string, websiteAddress?: string) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_ADD_TEAM_MODAL_SUBMIT, {
      teamName,
      websiteAddress,
      hasWebsite: !!websiteAddress,
    });
  }

  function onPrimaryRoleSelected(role: string) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_PRIMARY_ROLE_SELECTED, { role });
  }

  function onPrimaryTeamSelected(teamName: string, teamUid: string) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_DETAIL_PRIMARY_TEAM_SELECTED, {
      teamName,
      teamUid,
    });
  }

  /* Member viewers page (LAB-3547). Counts, uids and flags only: never a viewer's name. */
  function onMemberViewersPageViewed(params: {
    memberUid: string;
    viewerCount: number;
    investorCount: number;
    missing: string[];
    utm_source: string | null;
    utm_campaign: string | null;
  }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_VIEWERS_PAGE_VIEWED, params);
  }

  function onMemberViewersMemberClicked(params: {
    memberUid: string;
    viewerUid: string;
    position: number;
    isInvestor: boolean;
  }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_VIEWERS_MEMBER_CLICKED, params);
  }

  function onMemberViewersUpdateProfileClicked(params: { memberUid: string; missing: string[] }) {
    captureEvent(MEMBER_ANALYTICS_EVENTS.MEMBER_VIEWERS_UPDATE_PROFILE_CLICKED, params);
  }

  return {
    onMemberViewersPageViewed,
    onMemberViewersMemberClicked,
    onMemberViewersUpdateProfileClicked,
    onOfficeHourClicked,
    onProjectContributionEditClicked,
    onProjectContributionAddlicked,
    onGithubSeeAllClicked,
    onGithubProjectItemClicked,
    onEditProfileClicked,
    onSocialProfileLinkClicked,
    onLearnMoreClicked,
    onTeamsSeeAllClicked,
    onTeamClicked,
    onSeeAllProjectContributionsClicked,
    onProjectClicked,
    onUpdateGitHubHandle,
    onMemberCardClicked,
    onMemberListFiltersApplied,
    onViewTypeClicked,
    onSearchClicked,
    onSorByClicked,
    onMemberRoleFilterSelectAllClicked,
    onMemberRoleFilterSearchError,
    onMemberRoleFilterSearchCalled,
    onFilterToggleClicked,
    onTagSelected,
    onClearAllClicked,
    onShowFilterResultClicked,
    onFilterCloseClicked,
    onMemberEditBySelf,
    onMemberEditByAdmin,
    onMemberDetailsBioReadMoreClicked,
    onMemberDetailsBioReadLessClicked,
    onMemberDetailsBioEditClicked,
    onMemberDetailsBioEditSaveClicked,
    onMemberDetailsBioEditCancelClicked,
    recordBioSave,
    onClickSeeMoreIrlContribution,
    onClickEventIrlContribution,
    onAddOfficeHourClicked,
    onEditOfficeHourClicked,
    onAddExperienceClicked,
    onEditExperienceSaveClicked,
    onAddExperienceSaveClicked,
    onDeleteExperienceSaveClicked,
    onOpenProfileByRecommendationEmailLink,
    onOnboardingWizardOpen,
    onOnboardingWizardClose,
    onOnboardingWizardComplete,
    onSubscribeToRecommendationsClicked,
    onCloseSubscribeToRecommendationsClicked,
    onGoToCompleteProfileClicked,
    onCloseCompleteProfileClicked,
    onEditProfileDetailsClicked,
    onSaveProfileDetailsClicked,
    onPrimaryTeamChanged,
    onEditContactDetailsClicked,
    onJobSearchStatusChanged,
    onSaveContactDetailsClicked,
    onAddExperienceDetailsClicked,
    onDeleteExperienceDetailsClicked,
    onSaveExperienceDetailsClicked,
    onCvImportOpened,
    onCvImportParseSucceeded,
    onCvImportParseEmpty,
    onCvImportParseFailed,
    onCvImportSaved,
    onCvImportSaveFailed,
    onCvImportCancelled,
    onCvPreviewOpened,
    onCvRemoved,
    onCvReplaceStarted,
    onMemberCustomSkillAdded,
    onEditExperienceDetailsClicked,
    onAddContributionDetailsClicked,
    onSaveContributionDetailsClicked,
    onDeleteContributionDetailsClicked,
    onEditContributionDetailsClicked,
    onOnboardingWizardFinishClicked,
    onOnboardingWizardNextClicked,
    onOnboardingWizardStartClicked,
    onOnboardingWizardBrowseFilesClicked,
    onConnectLinkedInClicked,
    onExplorePlNetworkCLicked,
    onSuccessLinkedInVerification,
    onErrorLinkedInVerification,
    onSubmitUpdatedOfficeHours,
    onFixBrokenOfficeHoursLinkClicked,
    onBrokenOfficeHoursLinkBookAttemptClicked,
    onMembersFiltersChange,
    onMembersOHFilterToggled,
    onMembersTopicsFilterSearched,
    onMembersTopicsFilterSelected,
    onMembersRolesFilterSearched,
    onMembersRolesFilterSelected,
    onPortCoFounderFilterToggled,
    onPortCoFounderFilterVisible,
    onClickBookWithOther,
    onAddYourRoleClicked,
    onAddYourLocationClicked,
    onAddTeamDropdownClicked,
    onAddTeamModalCancel,
    onAddTeamModalSubmit,
    onPrimaryRoleSelected,
    onPrimaryTeamSelected,
  };
};
