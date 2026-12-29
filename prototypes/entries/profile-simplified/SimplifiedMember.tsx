'use client';

import { Fragment, useState } from 'react';

import { BackButton } from '@/components/ui/BackButton';
import { Tabs } from '@/components/common/Tabs';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import { ProfileSocialLink } from '@/components/page/member-details/profile-social-link';
import { getProfileFromURL } from '@/utils/common.utils';
import { getContactLogoByProvider } from '@/utils/profile/getContactLogoByProvider';

import page from '@/app/members/[id]/page.module.scss';
import contact from '@/components/page/member-details/contact-details/ContactDetails.module.scss';

import {
  ProfileHeaderCard,
  MeetCard,
  OwnMeetCard,
  TeamsCard,
  ExperienceCard,
  ContributionsCard,
  RepositoriesCard,
} from '../member-profile/MemberProfilePrototype';
import { MemberActivity } from '../member-profile/MemberActivity';
import { MemberTeamUpdates } from '../member-profile/MemberTeamUpdates';
import { MOCK_MEMBER } from '../member-profile/mocks';
import ms from '../member-profile/MemberProfile.module.scss';
import { MemberEventsSection } from '../member-events-going/MemberEventsSection';
import { SuggestedRail, SUGGESTED_MEMBERS } from '../profile-shared/SuggestedRail';
import { GetInTouchCard, IntroPress, ScheduleMeetingPress } from '../profile-shared/GetInTouchCard';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { useRequestTime } from '../profile-shared/RequestTime/useRequestTime';
import { MAYA_REASONS } from './reasons';
import s from './ProfileSimplified.module.scss';

/* Same handles, same order and the same production link component as the
   Contact Details section — only the section around them is gone. */
const HANDLE_FIELD: Record<string, keyof typeof MOCK_MEMBER> = {
  email: 'email',
  linkedin: 'linkedinHandle',
  telegram: 'telegramHandle',
  twitter: 'twitter',
  bluesky: 'blueskyHandle',
  discord: 'discordHandle',
  github: 'githubHandle',
};

type MemberTab = 'profile' | 'activity';

/** Where the ways to reach someone sit: today's "Meet <name>" card under the header, or the rail card. */
export type ContactAt = 'page' | 'rail';

/**
 * The member profile, simplified. What changed against Current:
 * 1. Contact Details leaves its section and becomes a row of links at the
 *    end of the header.
 * 2. The page splits into two tabs under the contact card: Profile (who
 *    they are and what they built) and Activity (what they're doing now).
 * 3. Events carries upcoming and past gatherings in one section, so IRL
 *    Contributions has no section of its own.
 * 4. On her own profile, the private items (CV, job search status,
 *    verification) sit in one "Not on your public profile" card instead of
 *    being spread between public sections; each row says who sees it.
 * 5. The rail keeps only "You might be interested in"; team updates moved to
 *    the Activity tab.
 */
export function SimplifiedMember({ isOwner, contactAt = 'page' }: { isOwner: boolean; contactAt?: ContactAt }) {
  const [tab, setTab] = useState<MemberTab>('profile');
  const intro = useRequestIntro();
  const requestTime = useRequestTime();
  const firstName = MOCK_MEMBER.name.split(' ')[0];
  const suggestions = <SuggestedRail kind="member" items={SUGGESTED_MEMBERS} />;
  const onRequestIntro = () => intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' });
  /* Right rail: the reasons, then the MeetCard's two flows as presses —
     Schedule Meeting the primary, the intro the bordered secondary. On her
     own profile she sees the reasons only (she can't book herself); her
     office hours card stays in the page. */
  const touch = (className: string) => (
    <GetInTouchCard reasons={MAYA_REASONS} className={className}>
      {!isOwner && (
        <>
          <ScheduleMeetingPress href={MOCK_MEMBER.officeHours} name={MOCK_MEMBER.name} />
          <IntroPress
            name={MOCK_MEMBER.name}
            primary={false}
            requested={intro.requested(MOCK_MEMBER.id)}
            onRequest={onRequestIntro}
          />
        </>
      )}
    </GetInTouchCard>
  );

  return (
    <div className={ms.pageBackdrop}>
      <div className={page.memberDetail}>
        <div className={page.container}>
          <div className={page.content}>
            <BackButton to="/members" />
            <div className={page.memberDetail__container}>
              <ProfileHeaderCard
                actionsAt="one"
                isOwner={isOwner}
                isAdmin={isOwner}
                hasOfficeHours
                introRequested={intro.requested(MOCK_MEMBER.id)}
                onRequestIntro={() => intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' })}
                onAskAi={() => {}}
                askAbout={<HeaderLinks />}
              />

              {contactAt === 'rail' && touch(s.touchInPage)}

              {isOwner ? (
                <OwnMeetCard hasOfficeHours />
              ) : contactAt === 'rail' ? null : (
                <MeetCard
                  canIntro
                  canRequestTime
                  hasOfficeHours
                  showIntro
                  timeRequested={requestTime.requested(MOCK_MEMBER.id)}
                  onRequestTime={() => requestTime.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name })}
                  introRequested={intro.requested(MOCK_MEMBER.id)}
                  onRequestIntro={() => intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' })}
                />
              )}

              {isOwner && <OwnerOnlyCard />}

              <Tabs
                value={tab}
                onValueChange={(v) => setTab(v as MemberTab)}
                tabs={[
                  { value: 'profile', label: 'Profile' },
                  { value: 'activity', label: 'Activity' },
                ]}
                classes={{ root: s.tabs }}
              />

              {tab === 'profile' ? (
                <>
                  <TeamsCard />
                  <ExperienceCard />
                  <ContributionsCard />
                  <RepositoriesCard />
                </>
              ) : (
                <>
                  <MemberEventsSection viewer={isOwner ? 'owner' : 'member'} firstName={firstName} />
                  <MemberActivity />
                  <MemberTeamUpdates teams={MOCK_MEMBER.teams} firstName={firstName} />
                </>
              )}

              <div className={ms.suggestionsMobile}>{suggestions}</div>
            </div>
          </div>

          <div className={page.desktopOnly}>
            <div style={{ visibility: 'hidden' }}>
              <BackButton to="/members" />
            </div>
            <div className={ms.rail}>
              {contactAt === 'rail' && touch(s.touchInRail)}
              {suggestions}
            </div>
          </div>
        </div>
      </div>
      {intro.layer}
      {requestTime.layer}
    </div>
  );
}

/* Contact Details' content, at the end of the header. */
function HeaderLinks() {
  const handles = Object.keys(HANDLE_FIELD).filter((k) => !!MOCK_MEMBER[HANDLE_FIELD[k]]);
  return (
    <div className={s.headerLinks}>
      <div className={`${contact.content} ${s.linkWrap}`}>
        {handles.map((item) => {
          const handle = (MOCK_MEMBER[HANDLE_FIELD[item]] as string) ?? '';
          return (
            <Fragment key={item}>
              <ProfileSocialLink
                profile={getProfileFromURL(handle, item)}
                height={24}
                width={24}
                callback={() => {}}
                type={item}
                handle={handle}
                logo={getContactLogoByProvider(item)}
              />
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/* The items that production spreads through the page (Your CV,
   Verification, Job Search Status), as one card for the owner. Visitors to
   the profile never see it. The card used to be called "Only visible to
   you", but the CV is not private: it goes to the hiring team when she
   applies or says she's interested (job-board consent line). So the title
   only promises what holds for all three rows, that they are not on the
   public profile, and each row says who sees it. */
const OWNER_ROWS = [
  {
    label: 'CV',
    value: 'maya-okonkwo-cv.pdf · updated Oct 2026',
    audience: 'Shared with hiring teams when you apply',
    action: 'Replace',
  },
  { label: 'Job search status', value: 'Open to opportunities', audience: 'Only you', action: 'Edit' },
  { label: 'Verification', value: 'Verified with LinkedIn', audience: 'Only you', action: null },
];

export function OwnerOnlyCard() {
  return (
    <DetailsSection classes={{ root: ms.card }}>
      <DetailsSectionHeader title="Not on your public profile" />
      <DetailsSectionGreyContentContainer>
        <ul className={s.ownerRows}>
          {OWNER_ROWS.map((row) => (
            <li key={row.label} className={s.ownerRow}>
              <span className={s.ownerLabel}>{row.label}</span>
              <span className={s.ownerValue}>
                {row.value}
                <span className={s.ownerAudience}>{row.audience}</span>
              </span>
              {row.action && (
                <button type="button" className={s.ownerAction}>
                  {row.action}
                </button>
              )}
            </li>
          ))}
        </ul>
      </DetailsSectionGreyContentContainer>
    </DetailsSection>
  );
}
