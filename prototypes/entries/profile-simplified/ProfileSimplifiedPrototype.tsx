'use client';

/**
 * Profile simplification: the member and team profiles as they are today
 * (Current, which renders the `member-profile` and `team-profile` entries
 * without their own review switches) beside a simplified version built from the same sections.
 *
 * Reuse map
 * - Current: `MemberProfilePrototype`, `TeamProfilePrototype` (whole pages).
 * - Member, simplified: `ProfileHeaderCard`, `MeetCard`, `OwnMeetCard`,
 *   `TeamsCard`, `ExperienceCard`, `ContributionsCard`, `RepositoriesCard`
 *   (member-profile), `MemberActivity` + `MemberTeamUpdates` (member-profile),
 *   `MemberEventsSection` (member-events-going), `SuggestedRail`
 *   (profile-shared), production `Tabs`, `DetailsSection`, `ProfileSocialLink`.
 * - Team, simplified: `TeamDetailsView`, `TeamMembersView`,
 *   `TeamOpenRolesView`, `TeamProjectsView`, `NewsCardView` (team-profile),
 *   `TeamEventsSection` (member-events-going).
 * - Team, tabs (`TabbedTeam`): the same sections in the Cover version's frame,
 *   production `Tabs`, `FeedDetailModal` (newsfeed-v0) for a story.
 * - Member, tabs (`TabbedMember`): the member sections in that same frame
 *   (`TabbedFrame`), production `PostCard` and `CommentCard` in the Forum tab.
 *   `TabbedMemberLean` (?layout=two|one) is the same page in two calmer layouts.
 * - Review bar: lab-3484-researcher-registry's black `previewBar`, pinned to
 *   the bottom (2026-12-05; it was member-profile's `demoSwitch*` band on top).
 */

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import MemberProfilePrototype from '../member-profile/MemberProfilePrototype';
import TeamProfilePrototype from '../team-profile/TeamProfilePrototype';
import bar from '../lab-3484-researcher-registry/ResearcherRegistry.module.scss';
import { SimplifiedMember } from './SimplifiedMember';
import { SimplifiedTeam } from './SimplifiedTeam';
import { CenteredMember, CenteredTeam } from './CenteredLayout';
import { TabbedTeam, TEAM_TABS } from './TabbedTeam';
import { TabbedMember, MEMBER_TABS } from './TabbedMember';
import { TabbedMemberLean } from './TabbedMemberLean';
import s from './ProfileSimplified.module.scss';

type Profile = 'member' | 'team';
type Version = 'current' | 'simplified' | 'centered' | 'tabs';
type Viewer = 'visitor' | 'owner';
type Contact = 'page' | 'rail';
/* Member, Tabs: the first take, then the two from the 2026-12-28 standup. */
type Layout = 'first' | 'two' | 'one';

/* The simplified and cover team pages have no team-member view. */
const hasOfficeHoursState = (profile: Profile, version: Version) =>
  profile === 'member' && (version === 'current' || version === 'tabs');
const hasViewer = (profile: Profile, version: Version) =>
  profile === 'member' || version === 'current' || version === 'tabs';

export default function ProfileSimplifiedPrototype() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const profile: Profile = searchParams?.get('profile') === 'team' ? 'team' : 'member';
  const versionParam = searchParams?.get('version');
  const version: Version =
    versionParam === 'current' || versionParam === 'centered' || versionParam === 'tabs' ? versionParam : 'simplified';
  const tabParam = searchParams?.get('tab');
  const teamTab = TEAM_TABS.find((t) => t === tabParam) ?? 'overview';
  const memberTab = MEMBER_TABS.find((t) => t === tabParam) ?? 'overview';
  const viewer: Viewer = searchParams?.get('viewer') === 'owner' ? 'owner' : 'visitor';
  /* `oh=0`, the name the member-profile entry already gives this state. */
  const officeHours = searchParams?.get('oh') === '0' ? 'off' : 'on';
  const layoutParam = searchParams?.get('layout');
  const layout: Layout = layoutParam === 'two' || layoutParam === 'one' ? layoutParam : 'first';
  const contactAt: Contact = searchParams?.get('contact') === 'rail' ? 'rail' : 'page';

  /* The state lives in the URL so a reviewer can share the exact frame. The
     Current member page reads `oh` itself, on mount. */
  const setParam = (key: 'profile' | 'version' | 'viewer' | 'contact' | 'tab' | 'officeHours' | 'layout', value: string) => {
    const params = new URLSearchParams();
    const next = {
      profile,
      version,
      viewer,
      contact: contactAt,
      tab: tabParam ?? 'overview',
      officeHours,
      layout,
      [key]: value,
    };
    if (key === 'profile') {
      next.viewer = 'visitor';
      next.tab = 'overview';
    }
    if (next.profile !== 'member') params.set('profile', next.profile);
    if (next.version !== 'simplified') params.set('version', next.version);
    if (next.viewer !== 'visitor' && hasViewer(next.profile as Profile, next.version as Version))
      params.set('viewer', next.viewer);
    if (next.officeHours === 'off' && hasOfficeHoursState(next.profile as Profile, next.version as Version))
      params.set('oh', '0');
    if (next.layout !== 'first' && next.profile === 'member' && next.version === 'tabs')
      params.set('layout', next.layout);
    if (next.contact === 'rail' && next.version === 'simplified') params.set('contact', next.contact);
    if (next.tab !== 'overview' && next.version === 'tabs') params.set('tab', next.tab);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  if (!mounted) return <div className={s.root} />;

  return (
    <div className={s.root}>
      <div className={clsx(bar.previewBar, s.reviewBar)} role="group" aria-label="Prototype controls">
        <Switch
          first
          label="Profile"
          value={profile}
          options={[
            ['member', 'Member'],
            ['team', 'Team'],
          ]}
          onChange={(v) => setParam('profile', v)}
        />
        <Switch
          label="Version"
          value={version}
          options={[
            ['current', 'Current'],
            ['simplified', 'Simplified'],
            ['centered', 'Cover'],
            ['tabs', 'Tabs'],
          ]}
          onChange={(v) => setParam('version', v)}
        />
        {version === 'tabs' && profile === 'member' && (
          <Switch
            label="Layout"
            value={layout}
            options={[
              ['first', 'First'],
              ['two', 'Two columns'],
              ['one', 'One column'],
            ]}
            onChange={(v) => setParam('layout', v)}
          />
        )}
        {version === 'simplified' && (
          <Switch
            label="Get in touch"
            value={contactAt}
            options={[
              ['page', 'In page'],
              ['rail', 'Right rail'],
            ]}
            onChange={(v) => setParam('contact', v)}
          />
        )}
        {hasViewer(profile, version) && (
          <Switch
            label="Viewer"
            value={viewer}
            options={[
              ['visitor', 'Visitor'],
              ['owner', profile === 'member' ? 'Own profile' : 'Team member'],
            ]}
            onChange={(v) => setParam('viewer', v)}
          />
        )}
        {hasOfficeHoursState(profile, version) && (
          <Switch
            label="Office hours"
            value={officeHours}
            options={[
              ['on', 'On'],
              ['off', 'None'],
            ]}
            onChange={(v) => setParam('officeHours', v)}
          />
        )}
      </div>

      {version === 'current' ? (
        profile === 'member' ? (
          <MemberProfilePrototype key={`${viewer}-${officeHours}`} hideReviewBand isOwner={viewer === 'owner'} />
        ) : (
          <TeamProfilePrototype key={viewer} hideDemoBar initialView={viewer === 'owner' ? 'member' : 'public'} />
        )
      ) : version === 'tabs' ? (
        profile === 'member' && layout !== 'first' ? (
          <TabbedMemberLean
            key={`${viewer}-${layout}`}
            layout={layout}
            isOwner={viewer === 'owner'}
            hasOfficeHours={officeHours === 'on'}
            tab={memberTab}
            onTab={(v) => setParam('tab', v)}
          />
        ) : profile === 'member' ? (
          <TabbedMember
            key={viewer}
            isOwner={viewer === 'owner'}
            hasOfficeHours={officeHours === 'on'}
            tab={memberTab}
            onTab={(v) => setParam('tab', v)}
          />
        ) : (
          <TabbedTeam key={viewer} isMember={viewer === 'owner'} tab={teamTab} onTab={(v) => setParam('tab', v)} />
        )
      ) : version === 'centered' ? (
        profile === 'member' ? (
          <CenteredMember isOwner={viewer === 'owner'} />
        ) : (
          <CenteredTeam />
        )
      ) : profile === 'member' ? (
        <SimplifiedMember isOwner={viewer === 'owner'} contactAt={contactAt} />
      ) : (
        <SimplifiedTeam contactAt={contactAt} />
      )}
    </div>
  );
}

/* One group in the black review bar: a grey label, then the options as
   white-on-black pills, the picked one inverted. Groups after the first get
   the registry's divider. */
function Switch<T extends string>({
  label,
  value,
  options,
  onChange,
  first = false,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
  first?: boolean;
}) {
  return (
    <>
      <span className={clsx(bar.previewLabel, !first && bar.previewLabelGap)}>{label}</span>
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === value}
          className={clsx(bar.previewBtn, { [bar.previewBtnOn]: v === value })}
          onClick={() => onChange(v)}
        >
          {text}
        </button>
      ))}
    </>
  );
}
