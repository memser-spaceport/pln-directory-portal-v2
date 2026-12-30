import map from 'lodash/map';
import get from 'lodash/get';
import React, { Fragment } from 'react';

import { IUserInfo } from '@/types/shared.types';
import { ITeam } from '@/types/teams.types';

import { getContactLogoByProvider } from '@/utils/profile/getContactLogoByProvider';
import { hasTeamRight } from '@/utils/team/teamRights';
import { getAnalyticsTeamInfo, getAnalyticsUserInfo, getProfileFromURL } from '@/utils/common.utils';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { useEditControl } from '@/components/page/team-details/TeamEditAccess';

import { ContactMethod } from './components/ContactMethod';
import { Divider } from '@/components/common/profile/Divider';
import { EditButton } from '@/components/common/profile/EditButton';
import { TeamProfileSocialLink } from './components/TeamProfileSocialLink';
import { DetailsSectionHeader, DetailsSectionGreyContentContainer } from '@/components/common/profile/DetailsSection';

import { KEY_TO_HANDLER } from './constants';

import s from './TeamContactInfoView.module.scss';
import { recordMemberSignal } from '@/services/member-signals/member-signals.service';

interface Props {
  team: ITeam | undefined;
  userInfo: IUserInfo | null;
  toggleIsEditMode: () => void;
}

export function TeamContactInfoView(props: Props) {
  const { team, userInfo, toggleIsEditMode } = props;
  const { contactMethod, jobReferEmail } = team ?? {};

  const analytics = useTeamAnalytics();

  const callback = (type: string, url: string) => {
    analytics.onTeamDetailContactClicked(getAnalyticsTeamInfo(team), getAnalyticsUserInfo(userInfo), type, url);
    if (team?.id) recordMemberSignal({ action: 'team-contact-click', entityType: 'team', entityId: team.id });
  };

  const onEdit = useEditControl(hasTeamRight(userInfo, team?.id, 'editTeam'), toggleIsEditMode);
  // Applications go to this address, so a Team Admin does not get it (LAB-3816).
  const canSetApplicantEmail = hasTeamRight(userInfo, team?.id, 'setApplicantEmail');

  return (
    <>
      <DetailsSectionHeader title="Contact Details">{onEdit && <EditButton onClick={onEdit} />}</DetailsSectionHeader>
      <DetailsSectionGreyContentContainer className={s.contacts}>
        {canSetApplicantEmail && jobReferEmail && (
          <>
            <div className={s.jobReferEmail}>
              <span className={s.jobReferEmailLabel}>Job Referral/Application Contact</span>
              <a href={`mailto:${jobReferEmail}`} className={s.jobReferEmailValue}>
                {jobReferEmail}
              </a>
            </div>
            <Divider />
          </>
        )}
        {contactMethod && (
          <>
            <ContactMethod callback={callback} contactMethod={contactMethod} />
            <Divider />
          </>
        )}

        {map(KEY_TO_HANDLER, (handler, key) => {
          const value = get(team, key);

          return (
            <Fragment key={key}>
              <TeamProfileSocialLink
                callback={callback}
                profile={value ? getProfileFromURL(value, handler) : ''}
                handle={value}
                type={handler}
                logo={getContactLogoByProvider(handler)}
                height={24}
                width={24}
              />
              <Divider />
            </Fragment>
          );
        })}
      </DetailsSectionGreyContentContainer>
    </>
  );
}
