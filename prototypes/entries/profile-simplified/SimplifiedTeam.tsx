'use client';

import { useState } from 'react';
import clsx from 'clsx';
import type { ITeam } from '@/types/teams.types';
import type { IMember } from '@/types/members.types';

import { BackButton } from '@/components/ui/BackButton';
import { TagsList } from '@/components/common/profile/TagsList';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';

import shell from '@/app/teams/[id]/page.module.css';

import { TeamDetailsView } from '../team-profile/TeamDetailsView';
import { TeamContactView } from '../team-profile/TeamContactView';
import { TeamOpenRolesView } from '../team-profile/TeamOpenRolesView';
import { TeamProjectsView } from '../team-profile/TeamProjectsView';
import { NewsCardView } from '../team-profile/NewsCardView';
import {
  MOCK_TEAM,
  MOCK_TEAM_FACTS,
  MOCK_MEMBERS,
  MOCK_TEAM_FOCUS_AREAS,
  MOCK_PROJECTS,
  MOCK_NEWS,
  MOCK_TEAM_ROLES,
  NEWS_LIKES,
  NEWS_VIEWS,
  commentCountFor,
} from '../team-profile/mocks';
import local from '../team-profile/TeamProfile.module.scss';
import { TeamEventsSection } from '../member-events-going/TeamEventsSection';
import { TeamPeopleCard } from './TeamPeopleCard';
import { TEAM_OFFICE_HOURS } from '../profile-agent-actions/mocks';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { FollowPill } from '../follow-shared/FollowPill';
import { FollowToast } from '../follow-shared/FollowToast';
import { useIsMobile } from '@/hooks/useIsMobile';
import { GetInTouchCard, IntroPress } from '../profile-shared/GetInTouchCard';
import type { ContactAt } from './SimplifiedMember';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';
import { TEAM_REASONS } from './reasons';
import s from './ProfileSimplified.module.scss';

const team = MOCK_TEAM as unknown as ITeam;

/* Members shown before "Show all": leads first, then the rest in roster order. */
const MEMBERS_SHOWN = 3;
const NEWS_SHOWN = 3;
/* Members who take office hours (profile-agent-actions' TEAM_OFFICE_HOURS). */
const OH_NAMES = new Set(TEAM_OFFICE_HOURS.map((p) => p.name));

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' });

/**
 * The team profile, simplified. What changed against Current:
 * 1. Membership Source, Community Affiliations and Focus Areas leave their
 *    sections and become labelled lines at the end of the header. Contact
 *    Details stays its own section, as in Current (decided 2026-12-02).
 * 2. Fund Details becomes three numbers (check size, stages, fund types),
 *    with the investment focus as one line under them.
 * 3. Members and "Meet <team>" are one card (TeamPeopleCard): office hours on
 *    the people's own rows, the intro at the end; leads first, three shown.
 * 4. Sections run in the order a visitor comes for: who's here (Members),
 *    what they're hiring for (Open roles), what they build (Projects), and
 *    where they show up (Events, last).
 */
export function SimplifiedTeam({ contactAt = 'page' }: { contactAt?: ContactAt }) {
  const [allMembers, setAllMembers] = useState(false);
  const roster = [...MOCK_MEMBERS].sort((a, b) => Number(b.teamLead) - Number(a.teamLead));
  const members = allMembers ? roster : roster.slice(0, MEMBERS_SHOWN);
  const news = MOCK_NEWS.slice(0, NEWS_SHOWN);
  const intro = useRequestIntro();
  const isMobile = useIsMobile();
  const size = isMobile ? 's' : 'xs';
  const teamName = team.name ?? 'this team';
  const teamIntroUid = team.id ?? 'protocol-labs';
  const [following, setFollowing] = useState(false);
  const [followToast, setFollowToast] = useState(false);
  const toggleFollow = () =>
    setFollowing((prev) => {
      const next = !prev;
      setFollowToast(next);
      if (next) setTimeout(() => setFollowToast(false), 4000);
      return next;
    });
  const introState = {
    requested: intro.requested(teamIntroUid),
    onRequest: () => intro.request({ uid: teamIntroUid, name: teamName, kind: 'team' as const }),
  };
  /* Right rail: the team's reasons, then the intro as the card's one press
     (glossy). Office hours stay on the people's own rows in Members — each
     books a named person, so they can't move to a team-level card. */
  const touch = (className: string) => (
    <GetInTouchCard reasons={TEAM_REASONS} className={className}>
      <IntroPress name={teamName} primary requested={introState.requested} onRequest={introState.onRequest} />
    </GetInTouchCard>
  );

  return (
    <div className={local.layout}>
      <div className={`${shell.teamDetail} ${local.mainCol}`}>
        <BackButton to="/prototypes/teams" />
        <div className={shell.teamDetail__container}>
          <div className={shell.teamDetail__Container__details}>
            <TeamDetailsView
              team={team}
              facts={MOCK_TEAM_FACTS}
              afterAbout={<HeaderFacts />}
              /* Current's visitor header, unchanged: Follow alone in the
                 corner (Ask AI is off in the one-actions-area default). */
              headerAction={
                <div className={`${local.followHeader} ${local.followClusterMobile}`}>
                  <div className={local.headerActionRow}>
                    <div className={local.followCol}>
                      <FollowPill following={following} onToggle={toggleFollow} name={teamName} size={size} />
                      {isMobile && (
                        <p className={`${local.followCaption} ${following ? local.followCaptionHidden : ''}`}>
                          Follow to get updates &amp; announcements
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              }
            />
          </div>

          {/* Members + "Meet <team>" as one card, in the actions area's slot
              (first under the header): office hours on the people's own rows,
              the intro at the end. See TeamPeopleCard. */}
          {contactAt === 'rail' && touch(s.touchInPage)}

          <div className={shell.teamDetail__container__member}>
            <TeamPeopleCard
              teamId={team.id ?? ''}
              teamName={teamName}
              members={members as unknown as IMember[]}
              total={roster.length}
              officeHours={OH_NAMES}
              size={size}
              intro={contactAt === 'rail' ? undefined : introState}
              footer={
                roster.length > MEMBERS_SHOWN ? (
                  <button type="button" className={s.showAll} onClick={() => setAllMembers((v) => !v)}>
                    {allMembers ? 'Show fewer' : `Show all ${roster.length} members`}
                  </button>
                ) : undefined
              }
            />
          </div>

          {team.isFund && <FundStats />}

          <div className={shell.teamDetail__container__contact}>
            <TeamContactView team={team} />
          </div>

          {/* Apply wears the glossy primary, like Schedule Meeting above. */}
          <TeamOpenRolesView
            group={MOCK_TEAM_ROLES}
            applyClassName={clsx(office.primaryButton, mp.scheduleBtn, size === 's' && mp.scheduleBtnS)}
          />

          <TeamProjectsView team={team} projects={MOCK_PROJECTS} />

          <TeamEventsSection teamName={team.name ?? 'This team'} />
        </div>
      </div>

      <aside className={local.rail}>
        <div className={local.railBackSpacer} aria-hidden="true">
          <BackButton to="/prototypes/teams" />
        </div>
        {contactAt === 'rail' && touch(clsx(s.touchInRail, s.teamTouch))}
        <div className={local.newsPanel}>
          <DetailsSectionHeader title={`${team.name} News (${MOCK_NEWS.length})`} />
          <div className={local.newsList}>
            {news.map((item) => (
              <NewsCardView
                key={item.uid}
                item={item}
                flat
                hideTeam
                views={NEWS_VIEWS[item.uid] ?? 0}
                likes={NEWS_LIKES[item.uid] ?? 0}
                comments={commentCountFor(item.uid)}
              />
            ))}
          </div>
          {/* Current's two exits, kept: the team's archive and the network feed. */}
          <div className={local.newsFooter}>
            <button type="button" className={local.viewAll}>
              View all news ({MOCK_NEWS.length})
            </button>
            <a href="/prototypes/homepage?state=signed-in&view=news" className={local.viewFeed}>
              All network updates ↗
            </a>
          </div>
        </div>
      </aside>
      {intro.layer}
      {followToast && (
        <FollowToast>
          You&apos;re following <strong>{teamName}</strong> — you&apos;ll get its updates in your feed.
        </FollowToast>
      )}
    </div>
  );
}

/* What were three sections (Membership Source, Community Affiliations,
   Focus Areas), as the header's last block. The values are badges: production's
   TagsList, which the Membership Source and Community Affiliations sections
   already draw them with. */
function HeaderFacts() {
  const lines: [string, { title: string }[]][] = [
    ['Focus areas', MOCK_TEAM_FOCUS_AREAS],
    ['Membership', MOCK_TEAM.membershipSources],
    ['Communities', MOCK_TEAM.communityAffiliations],
  ];
  return (
    <div className={s.teamFacts}>
      <dl className={s.factLines}>
        {lines.map(([label, values]) => (
          <div key={label} className={s.factLine}>
            <dt className={s.factLabel}>{label}</dt>
            <dd className={s.factValue}>
              <TagsList tags={values} tagsToShow={5} classes={{ tag: s.fullTag }} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* Fund Details' four rows, as three numbers and a line. */
function FundStats() {
  const p = MOCK_TEAM.investorProfile;
  const stages = p.investInStartupStages;
  const stats: [string, string][] = [
    ['Typical check', usd.format(+p.typicalCheckSize)],
    ['Stages', stages.length > 1 ? `${stages[0]} – ${stages[stages.length - 1]}` : stages[0]],
    ['Fund type', p.investInFundTypes.join(', ')],
  ];
  return (
    <DetailsSection>
      <DetailsSectionHeader title="Fund details" />
      <div className={s.stats}>
        {stats.map(([label, value]) => (
          <DetailsSectionGreyContentContainer key={label} className={s.stat}>
            <span className={s.statLabel}>{label}</span>
            <span className={s.statValue}>{value}</span>
          </DetailsSectionGreyContentContainer>
        ))}
      </div>
      <p className={s.statFocus}>
        <span className={s.factLabel}>Invests in</span> {p.investmentFocus.join(', ')}
      </p>
    </DetailsSection>
  );
}
