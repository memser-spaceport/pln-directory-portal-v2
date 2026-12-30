'use client';
import Tabs from '@/components/ui/tabs';
import { useEffect, useMemo, useRef, useState } from 'react';
import SingleSelect from '@/components/form/single-select';
import TeamBasicInfo from '../team-form-info/team-basic-info';
import TeamProjectsInfo from '../team-form-info/team-projects-info';
import TeamSocialInfo from '../team-form-info/team-social-info';
import { useRouter } from 'next/navigation';
import { getTeamsFormOptions, saveRegistrationImage } from '@/services/registration.service';
import { getTeamInitialValue, transformRawInputsToFormObj, transformTeamApiToFormObj } from '@/utils/team.utils';
import { isJobReferEmailChanged } from '@/utils/team/isJobReferEmailChanged';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { useCurrentUserStore } from '@/services/auth/store';
import { compareObjsIfSame, getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import SearchableSingleSelect from '@/components/form/searchable-single-select';
import { updateTeam } from '@/services/teams.service';
import { getMemberRolesForTeam, manageTeamMembersQuery } from '@/services/members.service';
import { teamRoleOf, withPendingChanges, withRole, type TeamRole } from '@/utils/team/teamRoles';
import Cookies from 'js-cookie';
import { toast } from '@/components/core/ToastContainer';
import { projectDetailsSchema, socialSchema, basicInfoSchema } from '@/schema/team-forms';
import Modal from '@/components/core/modal';
import SettingsAction from './actions';
import { validatePariticipantsEmail } from '@/services/participants-request.service';
import { ENROLLMENT_TYPE } from '@/utils/constants';
import { useSettingsAnalytics } from '@/analytics/settings.analytics';
import AlertMessage from './alert-message';
import TeamsMemberInfo from './teams-member-info';
import { useMobileNavVisibility } from '@/hooks/useMobileNavVisibility';
import { useSearchParams } from 'next/navigation';

function ManageTeamsSettings(props: any) {
  //props
  const teams = props.teams ?? [];
  const selectedTeam = props.selectedTeam;
  const userInfo = props?.userInfo ?? {};
  /* "Friend of PL" is shown to a Directory Admin only, so nobody else's save has it. */
  const canSetPlnFriend = isAdminUser(useCurrentUserStore().currentUser);
  /* The stored members: what a change is compared with and what Undo goes back to. A refused save reads them again. */
  const [membersReadAgain, setMembersReadAgain] = useState<any[] | null>(null);
  const membersDetail = useMemo(
    () => membersReadAgain ?? props?.membersDetail ?? [],
    [membersReadAgain, props?.membersDetail],
  );
  //variables
  const steps = [
    { name: 'basic', label: 'BASIC' },
    { name: 'team details', label: 'TEAM DETAILS' },
    { name: 'social', label: 'SOCIAL' },
    { name: 'members', label: `MEMBERS (${membersDetail.length})`, count: membersDetail.length },
  ];
  const [activeTab, setActiveTab] = useState({ name: 'basic', label: 'BASIC' });
  const router = useRouter();
  const searchParams = useSearchParams();
  const formRef = useRef<HTMLFormElement | null>(null);
  const [allData, setAllData] = useState({
    technologies: [],
    fundingStage: [],
    membershipSources: [],
    industryTags: [],
    focusAreas: [],
    isError: false,
  });
  const [teamMembers, setTeamMembers] = useState(structuredClone(membersDetail));
  const [isInvestmentFund, setIsInvestmentFund] = useState(false);

  const [allMembers, setAllMembers] = useState(() =>
    (props?.allMembers || []).filter((member: any) => !membersDetail.some((m: any) => m.id === member.uid)),
  );

  const [errors, setErrors] = useState({ basicErrors: [], socialErrors: [], projectErrors: [] });
  const tabsWithError = {
    basic: errors.basicErrors.length > 0,
    'team details': errors.projectErrors.length > 0,
    social: errors.socialErrors.length > 0,
  };
  const errorDialogRef = useRef<HTMLDialogElement>(null);
  const initialValues = useMemo(() => getTeamInitialValue(selectedTeam, membersDetail), [selectedTeam, membersDetail]);
  const [content, setContent] = useState(initialValues?.basicInfo.longDescription ?? '');
  const analytics = useSettingsAnalytics();
  const [isAlertInfoDismissed, setIsAlertInfoDismissed] = useState(false);
  useMobileNavVisibility(true);

  const handleTabClick = (v: string) => {
    analytics.recordTeamProfileFormEdit(getAnalyticsUserInfo(userInfo), v.toUpperCase());
    setActiveTab({ name: v, label: v.toUpperCase() });
  };

  const onTeamChanged = (team: any) => {
    const uid = team?.id;
    if (uid === selectedTeam.uid) {
      return false;
    }
    let proceed = true;
    const isSame = onFormChange();
    if (!isSame) {
      proceed = confirm('There are some unsaved changes. Do you wish to continue');
    }
    if (!proceed) {
      return proceed;
    }

    triggerLoader(true);
    window.location.href = `/settings/teams?id=${uid}`;
    analytics.recordManageTeamsTeamChange(team, getAnalyticsUserInfo(userInfo));
  };

  const onModalClose = () => {
    if (errorDialogRef.current) {
      errorDialogRef.current.close();
    }
  };
  const onShowErrorModal = () => {
    if (errorDialogRef.current) {
      errorDialogRef.current.showModal();
    }
  };

  const onResetForm = async (e?: any) => {
    const isSame = onFormChange();
    if (isSame) {
      e.preventDefault();
      toast.info('There are no changes to reset');
      return;
    }
    const proceed = confirm('Do you want to reset the changes ?');
    if (!proceed) {
      e.preventDefault();
      return;
    }
    document.dispatchEvent(new CustomEvent('reset-team-register-form'));
    setTeamMembers(structuredClone(membersDetail));
    setErrors({ basicErrors: [], socialErrors: [], projectErrors: [] });
  };
  const validateForm = (schema: any, data: any) => {
    const validationResponse = schema.safeParse(data);
    if (!validationResponse.success) {
      const formattedErrors = validationResponse?.error?.errors?.map((error: any) => error.message);
      return { success: false, errors: formattedErrors };
    }
    return { success: true, errors: [] };
  };
  const validateBasicInfo = async (formattedData: any) => {
    const errors = [];
    formattedData.requestorEmail = 'test@test.com';
    const validationResponse = validateForm(basicInfoSchema, formattedData);
    if (formattedData.name.trim() !== initialValues.basicInfo.name.trim()) {
      const nameVerification = await validatePariticipantsEmail(formattedData.name, ENROLLMENT_TYPE.TEAM);

      if (!nameVerification.isValid) {
        errors.push('Name Already exists!');
      }
    }
    const imageFile = formattedData?.teamProfile;
    if (!validationResponse.success) {
      errors.push(...validationResponse.errors);
    }

    if (imageFile.name) {
      if (!['image/jpeg', 'image/png'].includes(imageFile.type)) {
        errors.push('Please upload image in jpeg or png format');
      } else {
        if (imageFile.size > 4 * 1024 * 1024) {
          errors.push('Please upload a file less than 4MB');
        }
      }
    }
    return errors;
  };

  const validateSocial = async (formattedData: any) => {
    let errors = [];
    const validationResponse = validateForm(socialSchema, formattedData);
    if (!validationResponse?.success) {
      errors.push(...validationResponse.errors);
    }
    return errors;
  };

  const validateProjectsInfo = async (formattedData: any) => {
    let errors = [];
    const validationResponse = validateForm(projectDetailsSchema, formattedData);
    if (!validationResponse.success) {
      errors.push(...validationResponse.errors);
    }

    return errors;
  };

  const onFormSubmitted = async (e: any) => {
    try {
      triggerLoader(true);
      e.stopPropagation();
      e.preventDefault();
      analytics.recordTeamProfileFormEdit(getAnalyticsUserInfo(userInfo), 'COMPLETED');
      if (!formRef.current) {
        triggerLoader(false);
        return;
      }
      const formData = new FormData(formRef.current);
      const formValues = Object.fromEntries(formData);
      formValues.longDescription = content;
      formValues.teamMemberRoles = teamMembers.map((member: any) => member.teams);
      const formattedInputValues = transformRawInputsToFormObj(formValues);
      formattedInputValues.isFund = isInvestmentFund;
      if (!canSetPlnFriend) {
        delete formattedInputValues.plnFriend;
      }
      analytics.recordManageTeamSave('save-click', getAnalyticsUserInfo(userInfo), formattedInputValues);
      const basicInfoErrors: any = await validateBasicInfo({ ...formattedInputValues });
      const projectInfoErrors: any = await validateProjectsInfo({ ...formattedInputValues });
      const socialInfoErrors: any = await validateSocial({ ...formattedInputValues });
      const allErrors = [...basicInfoErrors, ...projectInfoErrors, ...socialInfoErrors];
      if (allErrors.length > 0) {
        setErrors({
          basicErrors: basicInfoErrors,
          projectErrors: projectInfoErrors,
          socialErrors: socialInfoErrors,
        });
        onShowErrorModal();
        triggerLoader(false);
        analytics.recordManageTeamSave('validation-error', getAnalyticsUserInfo(userInfo), formattedInputValues);
        return;
      }
      setErrors({ basicErrors: [], socialErrors: [], projectErrors: [] });
      const isBothSame = onFormChange();
      if (isBothSame) {
        toast.info('There are no changes to save');
        triggerLoader(false);
        return;
      }

      if (formattedInputValues.teamFocusAreas) {
        formattedInputValues.focusAreas = [...formattedInputValues.teamFocusAreas];
        delete formattedInputValues.teamFocusAreas;
      }

      if (formattedInputValues.teamProfile && formattedInputValues.teamProfile.size > 0) {
        const imgResponse = await saveRegistrationImage(formattedInputValues.teamProfile);
        const image = imgResponse?.image;
        formattedInputValues.logoUid = image.uid;
        formattedInputValues.logoUrl = image.url;
        const imgEle: any = document.getElementById('team-info-basic-image');
        if (imgEle) {
          imgEle.value = image.url;
        }
      } else if (
        selectedTeam?.logo?.uid &&
        selectedTeam?.logo?.url &&
        formattedInputValues.imageFile === selectedTeam?.logo?.url
      ) {
        formattedInputValues.logoUid = selectedTeam?.logo?.uid;
        formattedInputValues.logoUrl = selectedTeam?.logo?.url;
      }

      delete formattedInputValues.teamProfile;
      delete formattedInputValues.imageFile;
      if (!isJobReferEmailChanged(formattedInputValues.jobReferEmail, selectedTeam?.jobReferEmail)) {
        delete formattedInputValues.jobReferEmail;
      }
      const payload = {
        participantType: 'TEAM',
        referenceUid: selectedTeam?.uid,
        uniqueIdentifier: selectedTeam?.name,
        newData: { ...formattedInputValues },
      };

      const authToken = Cookies.get('authToken');
      if (!authToken) {
        return;
      }
      const { isError, status, message } = await updateTeam(payload, JSON.parse(authToken), selectedTeam.uid);
      triggerLoader(false);
      if (isError) {
        toast.error(
          ((status === 403 || status === 409) && message) ||
            'Team updated failed. Something went wrong, please try again later',
        );
        analytics.recordManageTeamSave('save-error', getAnalyticsUserInfo(userInfo), payload);
        /* The member list is out of date: read it again. The rest of the form stays as typed. */
        if (status === 409) {
          const fresh = await getMemberRolesForTeam(manageTeamMembersQuery(selectedTeam.uid), selectedTeam.uid);
          if (fresh.data) {
            setMembersReadAgain(fresh.data.formattedData);
            setTeamMembers((pending: any) =>
              withPendingChanges<any>(structuredClone(fresh.data.formattedData), pending),
            );
          }
        }
      } else {
        /*  if (actionRef.current) {
            actionRef.current.style.visibility = 'hidden';
          } */
        toast.success('Team updated successfully');
        analytics.recordManageTeamSave('save-success', getAnalyticsUserInfo(userInfo), payload);
        window.location.href = `/settings/teams?id=${selectedTeam.uid}`;
      }
    } catch (e) {
      triggerLoader(false);
      toast.error('Team updated failed. Something went wrong, please try again later');
      analytics.recordManageTeamSave('save-error', getAnalyticsUserInfo(userInfo));
    }
  };
  const numberOfChanges = teamMembers.filter((member: any) => Boolean(member.teams.status))?.length;

  const handleRoleChange = (memberUid: string, role: TeamRole) => {
    setIsAlertInfoDismissed(false);

    const member = teamMembers.find((m: any) => m.id === memberUid);
    if (!member) return;
    const isNewMember = member.teams?.status === 'Add';

    if (!isNewMember) {
      const before = teamRoleOf(membersDetail.find((m: any) => m.id === memberUid)?.teams);
      analytics.recordManageTeamsMemberTeamLeadToggleChange({
        loggedInUser: getAnalyticsUserInfo(userInfo),
        memberName: member.name,
        teamName: selectedTeam.name,
        isTeamLeadBefore: before === 'lead',
        isTeamLeadNow: role === 'lead',
        roleBefore: before,
        roleNow: role,
      });
    }

    setTeamMembers(
      teamMembers.map((m: any) =>
        m.id === memberUid ? { ...m, teams: withRole(m.teams, role, isNewMember ? 'Add' : 'Update') } : m,
      ),
    );
  };

  const handleRemoveMember = (memberUid: string) => {
    setIsAlertInfoDismissed(false);

    const member = teamMembers.find((m: any) => m.id === memberUid);

    if (member?.teams?.status == 'Add') {
      setTeamMembers((prevMembers: any) => prevMembers.filter((m: any) => m.id !== memberUid)); //Removing the newly added member from the team
      toast.success(`New member ${member.name} removed.`);
      return;
    }

    const memberDetail = membersDetail.find((member: any) => member.id === memberUid);
    const params: any = { loggedInUser: getAnalyticsUserInfo(userInfo) };
    const updatedMembers = teamMembers.map((member: any) => {
      if (member.id !== memberUid) return member;
      const isMemberRemoved = member?.teams?.status === 'Delete';
      params.memberName = member.name;
      params.isMemberRemoved = isMemberRemoved;
      params.teamName = selectedTeam.name;
      params.teamLead = memberDetail?.teams?.teamLead;
      const updatedMember = {
        ...member,
        teams: {
          ...member.teams,
          status: isMemberRemoved ? '' : 'Delete',
          ...(member.teams?.status && {
            teamLead: memberDetail?.teams?.teamLead,
            teamAdmin: memberDetail?.teams?.teamAdmin,
          }),
        },
      };
      isMemberRemoved ? analytics.recordManageTeamsMemberRemove(params) : analytics.recordManageTeamsMemberUndo(params);
      return updatedMember;
    });
    setTeamMembers(updatedMembers);
  };

  const onFormChange = () => {
    if (formRef.current) {
      const formData = new FormData(formRef.current);
      const formValues = Object.fromEntries(formData);
      const apiObjs = transformTeamApiToFormObj({ ...initialValues });
      const formattedInputValues = transformRawInputsToFormObj(formValues);
      // formattedInputValues.longDescription = content;
      delete formattedInputValues.teamProfile;
      formattedInputValues.teamMemberRoles = teamMembers;
      if (!formattedInputValues.teamFocusAreas) {
        formattedInputValues.teamFocusAreas = [];
      }
      if (!formattedInputValues.imageFile) {
        formattedInputValues.imageFile = '';
      }
      const isBothSame = compareObjsIfSame(apiObjs, formattedInputValues);

      return isBothSame;
    }
  };

  useEffect(() => {
    analytics.recordTeamProfileFormEdit(getAnalyticsUserInfo(userInfo), 'BASIC');
    getTeamsFormOptions()
      .then((data) => {
        if (!data.isError) {
          setAllData(data as any);
        }
      })
      .catch((e) => console.error(e));
  }, []);

  useEffect(() => {
    triggerLoader(false);
  }, [initialValues]);

  useEffect(() => {
    function handleNavigate(e: any) {
      const url = e.detail.url;
      let proceed = true;
      const isSame = onFormChange();
      if (!isSame) {
        proceed = confirm('There are some unsaved changes. Do you want to proceed?');
      }
      if (!proceed) {
        return;
      }
      triggerLoader(true);
      router.push(url);
      router.refresh();
    }
    document.addEventListener('settings-navigate', handleNavigate);
    return function () {
      document.removeEventListener('settings-navigate', handleNavigate);
    };
  }, [initialValues]);

  useEffect(() => {
    setAllMembers(
      (props?.allMembers || []).filter(
        (member: any) => !teamMembers.some((teamMember: any) => teamMember.id === member.uid),
      ),
    );
  }, [teamMembers]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) {
      setActiveTab({ name: tab, label: tab.toUpperCase() });

      const params = new URLSearchParams(searchParams.toString());
      params.delete('tab');
      const nextParams = params.toString();

      router.replace(nextParams ? `?${nextParams}` : '?id=' + selectedTeam.uid);
    }
  }, [router, searchParams, selectedTeam.uid]);

  const isAlertInfo = isAlertInfoDismissed ? false : Boolean(numberOfChanges) ? true : false;
  return (
    <>
      <form noValidate onSubmit={onFormSubmitted} onReset={onResetForm} ref={formRef} className="ms">
        <div className="ms__head">
          <div className="ms__member-selection">
            <div className="ms__member-selection__dp">
              <SearchableSingleSelect
                arrowImgUrl="/icons/arrow-down.svg"
                displayKey="name"
                id="manage-teams-settings"
                onChange={(item: any) => onTeamChanged(item)}
                name=""
                formKey="name"
                onClear={() => {}}
                options={teams}
                selectedOption={selectedTeam}
                uniqueKey="id"
                iconKey="imageFile"
                defaultImage="/icons/team-default-profile.svg"
              />
            </div>
          </div>

          <div className="ms__tab">
            <div className="ms__tab__desktop">
              <Tabs
                errorInfo={tabsWithError}
                activeTab={activeTab.name}
                onTabClick={(v) => handleTabClick(v)}
                tabs={steps}
              />
            </div>
            <div className="ms__tab__mobile">
              <SingleSelect
                arrowImgUrl="/icons/arrow-down.svg"
                uniqueKey="name"
                onItemSelect={(item: any) => setActiveTab(item)}
                displayKey="label"
                options={steps}
                selectedOption={activeTab}
                id="settings-teams-steps"
              />
            </div>
          </div>
        </div>
        <div className="ms__content">
          <div className={`${activeTab.name !== 'basic' ? 'hidden' : ''}`}>
            <TeamBasicInfo
              isEdit={true}
              errors={errors.basicErrors}
              initialValues={initialValues.basicInfo}
              longDesc={content}
              setLongDesc={setContent}
              userInfo={userInfo}
              isInvestmentFund={isInvestmentFund}
              setIsInvestmentFund={setIsInvestmentFund}
            />
          </div>
          <div className={`${activeTab.name !== 'team details' ? 'hidden' : ''}`}>
            <TeamProjectsInfo
              userInfo={userInfo}
              isInvestmentFund={isInvestmentFund}
              errors={errors.projectErrors}
              protocolOptions={allData?.technologies}
              fundingStageOptions={allData?.fundingStage}
              membershipSourceOptions={allData?.membershipSources}
              industryTagOptions={allData?.industryTags}
              focusAreas={allData?.focusAreas}
              initialValues={initialValues.projectsInfo}
              showFocusArea={true}
            />
          </div>
          <div className={`${activeTab.name !== 'social' ? 'hidden' : ''}`}>
            <TeamSocialInfo initialValues={initialValues.socialInfo} errors={errors.socialErrors} />
          </div>
          <div className={`${activeTab.name !== 'members' ? 'hidden' : ''}`}>
            <TeamsMemberInfo
              teamMembers={teamMembers}
              handleRoleChange={handleRoleChange}
              handleRemoveMember={handleRemoveMember}
              membersDetail={membersDetail}
              setTeamMembers={setTeamMembers}
              initialValues={initialValues}
              allMembers={allMembers}
              selectedTeam={selectedTeam}
            />
          </div>
        </div>
        {isAlertInfo && <AlertMessage isMemberTab={true} onClickClose={() => setIsAlertInfoDismissed(true)} />}
        {activeTab.name !== 'members' && <AlertMessage isMemberTab={false} />}
        <SettingsAction />
      </form>

      <Modal modalRef={errorDialogRef} onClose={() => onModalClose()}>
        <div className="error">
          <h2 className="error__title">Validation Errors</h2>
          <div className="error__info">
            <img width="16" height="16" src="/icons/alert-red.svg" />
            <p>Some fields require your attention. Please review the fields below & submit again.</p>
          </div>
          {errors.basicErrors.length > 0 && (
            <div className="error__item">
              <h3 className="error__item__title">Basic Info</h3>
              <ul className="error__item__list">
                {errors.basicErrors.map((v, i) => (
                  <li className="error__item__list__msg" key={`basic-error-${i}`}>
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {errors.projectErrors.length > 0 && (
            <div className="error__item">
              <h3 className="error__item__title">Project Info</h3>
              <ul className="error__item__list">
                {errors.projectErrors.map((v, i) => (
                  <li className="error__item__list__msg" key={`basic-error-${i}`}>
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {errors.socialErrors.length > 0 && (
            <div className="error__item">
              <h3 className="error__item__title">Social Info</h3>
              <ul className="error__item__list">
                {errors.socialErrors.map((v, i) => (
                  <li className="error__item__list__msg" key={`basic-error-${i}`}>
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>
      <style jsx>
        {`
          .error {
            width: calc(100vw - 32px);
            height: auto;
            padding: 16px;
          }
          .error__info {
            color: #0f172a;
            background: #dd2c5a1a;
            padding: 8px 16px;
            font-size: 14px;
            font-weight: 400;
            display: flex;
            gap: 8px;
            align-items: center;
            margin: 24px 0 18px 0;
          }
          .error__item {
            padding: 8px 0;
          }
          .error__item__title {
            font-size: 15px;
            font-weight: 600;
          }
          .error__item__list {
            padding: 8px 16px;
          }
          .error__item__list__msg {
            font-size: 12px;
            color: #ef4444;
          }
          .fa {
            position: sticky;
            border-top: 2px solid #ff820e !important;
            margin: 0;
            width: 100%;
            flex-direction: column;
            bottom: 0px;
            padding: 16px;
            left: auto;
            background: white;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .fa__info {
            display: flex;
            color: #64748b;
            font-size: 14px;
            font-weight: 500;
            align-items: center;
            gap: 6px;
          }

          .fa__action {
            display: flex;
            gap: 16px;
          }
          .fa__action__save {
            padding: 10px 24px;
            background: #156ff7;
            color: white;
            font-size: 14px;
            font-weight: 500;
            border-radius: 8px;
          }
          .fa__action__cancel {
            padding: 10px 24px;
            background: white;
            color: #0f172a;
            font-size: 14px;
            border: 1px solid #cbd5e1;
            font-weight: 500;
            border-radius: 8px;
          }

          .hidden {
            visibility: hidden;
            height: 0;
            overflow: hidden;
          }
          .ms {
            width: 100%;
            margin-bottom: 0px;
            height: 100%;
          }
          .ms__tab__desktop {
            display: none;
          }
          .ms__tab__mobile {
            display: block;
            padding: 0 24px;
          }
          .ms__head {
            background: white;
            //position: sticky;
            //top: 128px;
            z-index: 3;
            padding-bottom: 8px;
          }

          .ms__member-selection {
            padding: 0 24px;
            padding-top: 8px;
            display: flex;
            justify-content: space-between;
            gap: 4px;
            width: 100%;
          }

          .ms__member-selection__dp {
            width: 100%;
          }

          .ms__sc {
            height: 72px;
            position: sticky;
            border: 2px solid #ff820e;
            margin: 0 24px;
            width: calc(100% - 48px);
            bottom: 16px;
            border-radius: 8px;
            padding: 16px;
            left: auto;
            background: white;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .ms__sc__info {
            display: flex;
            color: #64748b;
            font-size: 14px;
            font-weight: 500;
            align-items: center;
            gap: 6px;
          }
          .ms__sc__action {
            display: flex;
            gap: 6px;
          }
          .ms__sc__action__save {
            padding: 10px 24px;
            background: #156ff7;
            color: white;
            font-size: 14px;
            font-weight: 500;
            border-radius: 8px;
          }
          .ms__sc__action__cancel {
            padding: 10px 24px;
            background: white;
            color: #0f172a;
            font-size: 14px;
            border: 1px solid #cbd5e1;
            font-weight: 500;
            border-radius: 8px;
          }
          .ms__tab {
            padding-top: 10px;
          }
          .ms__content {
            padding-bottom: 32px;
            height: fit-content;
            min-height: calc(100svh - 128px);
          }
          .ms :global(.fa) {
            border-top: ${activeTab.name !== 'members' ? 0 : isAlertInfo ? 0 : '2px solid #ff820e'};
          }
          @media (min-width: 1024px) {
            .error {
              width: 60vw;
              padding: 24px;
            }
            .ms {
              width: 656px;
              border: 1px solid #e2e8f0;
            }
            .ms__tab {
              padding-top: 0px;
            }
            .ms__head {
              //top: 128.5px;
              padding-bottom: 0;
            }
            .ms__member-selection {
              padding: 8px 16px;
            }

            .ms__member-selection__dp {
              width: 250px;
            }
            .cs {
              width: 656px;
            }
            .ms__tab {
              border-bottom: 1px solid #e2e8f0;
            }
            .ms__tab__desktop {
              display: block;
            }
            .ms__tab__mobile {
              display: none;
            }
            .fa {
              height: 68px;
              flex-direction: row;
              left: auto;
              justify-content: center;
              align-items: center;
            }
          }
        `}
      </style>
    </>
  );
}

export default ManageTeamsSettings;
