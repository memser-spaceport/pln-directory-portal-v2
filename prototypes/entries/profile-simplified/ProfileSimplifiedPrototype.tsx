'use client';

/**
 * Profile simplification: the member and team profiles as they are today
 * (Current, which renders the `member-profile` and `team-profile` entries
 * untouched) beside a simplified version built from the same sections.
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
 * - Review band: member-profile's `demoSwitch*` classes.
 */

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import MemberProfilePrototype from '../member-profile/MemberProfilePrototype';
import TeamProfilePrototype from '../team-profile/TeamProfilePrototype';
import band from '../member-profile/MemberProfile.module.scss';
import { SimplifiedMember } from './SimplifiedMember';
import { SimplifiedTeam } from './SimplifiedTeam';
import { CenteredMember, CenteredTeam } from './CenteredLayout';
import s from './ProfileSimplified.module.scss';

type Profile = 'member' | 'team';
type Version = 'current' | 'simplified' | 'centered';
type Viewer = 'visitor' | 'owner';
type Contact = 'page' | 'rail';

export default function ProfileSimplifiedPrototype() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const profile: Profile = searchParams?.get('profile') === 'team' ? 'team' : 'member';
  const versionParam = searchParams?.get('version');
  const version: Version = versionParam === 'current' || versionParam === 'centered' ? versionParam : 'simplified';
  const viewer: Viewer = searchParams?.get('viewer') === 'owner' ? 'owner' : 'visitor';
  const contactAt: Contact = searchParams?.get('contact') === 'rail' ? 'rail' : 'page';

  /* The state lives in the URL so a reviewer can share the exact frame. The
     Current pages read their own params (viewer, oh), so switching profile
     or version starts from a clean query. */
  const setParam = (key: 'profile' | 'version' | 'viewer' | 'contact', value: string) => {
    const params = new URLSearchParams();
    const next = { profile, version, viewer, contact: contactAt, [key]: value };
    if (next.profile !== 'member') params.set('profile', next.profile);
    if (next.version !== 'simplified') params.set('version', next.version);
    if (next.viewer !== 'visitor' && next.profile === 'member' && next.version !== 'current')
      params.set('viewer', next.viewer);
    if (next.contact === 'rail' && next.version === 'simplified') params.set('contact', next.contact);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  if (!mounted) return <div className={s.root} />;

  return (
    <div className={s.root}>
      <div className={clsx(band.demoSwitch, s.band)}>
        <Switch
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
          ]}
          onChange={(v) => setParam('version', v)}
        />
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
        {profile === 'member' && version !== 'current' && (
          <Switch
            label="Viewer"
            value={viewer}
            options={[
              ['visitor', 'Visitor'],
              ['owner', 'Own profile'],
            ]}
            onChange={(v) => setParam('viewer', v)}
          />
        )}
      </div>

      {version === 'current' ? (
        profile === 'member' ? (
          <MemberProfilePrototype />
        ) : (
          <TeamProfilePrototype />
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

function Switch<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className={band.demoSwitchGroup}>
      <span className={band.demoSwitchLabel}>{label}</span>
      <div className={band.demoSwitchRow}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            className={clsx(band.demoSwitchBtn, { [band.active]: v === value })}
            onClick={() => onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
