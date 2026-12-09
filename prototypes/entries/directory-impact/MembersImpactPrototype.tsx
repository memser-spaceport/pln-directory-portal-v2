'use client';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import { DirectoryPage, topCounts } from './DirectoryPage';
import { ImpactMemberCard } from './ImpactMemberCard';
import {
  IMPACT_MEMBERS,
  MEMBER_COLLECTIONS,
  MEMBER_GROUPS,
  memberFacts,
  memberMark,
  memberReason,
  memberImpact,
  memberInCollection,
  memberTier,
  type ImpactMember,
} from './mocks';

const REGIONS = ['Europe', 'North America', 'Asia', 'Africa', 'Middle East'];

export default function MembersImpactPrototype() {
  return (
    <DirectoryPage<ImpactMember>
      title="Members"
      noun="members"
      searchPlaceholder="Search by Member Name, Team, or Project"
      items={IMPACT_MEMBERS}
      idOf={(x) => x.id}
      nameOf={(x) => x.name}
      matches={(x, q) =>
        x.name.toLowerCase().includes(q) ||
        x.mainTeam.name.toLowerCase().includes(q) ||
        x.role.toLowerCase().includes(q) ||
        x.skills.some((sk) => sk.title.toLowerCase().includes(q))
      }
      impact={memberImpact}
      joinedDaysAgo={(x) => x.joinedDaysAgo}
      facts={memberFacts}
      row={(x) => ({
        image: x.profile ?? getDefaultAvatar(x.name),
        name: x.name,
        // Team first, as on the member card (user ask, 2026-12-09).
        sub: `${x.mainTeam.name} · ${x.role}`,
      })}
      tierOf={memberTier}
      tierTitle={{ priority: 'In flagship teams', portfolio: 'In portfolio teams', other: 'Everyone else' }}
      tierDescription={{ priority: 'People on the teams at the centre of the network', portfolio: 'People on teams PL has backed' }}
      group={{ title: 'Role', options: MEMBER_GROUPS, of: (x) => x.group }}
      collections={MEMBER_COLLECTIONS}
      inCollection={memberInCollection}
      extraFilter={{ title: 'Region', options: REGIONS, of: (x) => x.region }}
      scenarios={[
        { key: 'seed', label: 'A seed investor', search: 'seed', collection: 'investors' },
        { key: 'legal', label: 'Legal help', search: 'legal', collection: 'pl-support', collectionSearch: 'legal' },
        { key: 'neuro', label: 'A neurotech researcher', search: 'neuro', collection: 'researchers' },
      ]}
      summarize={(rows) => {
        const sum = (f: (x: ImpactMember) => number) => rows.reduce((n, x) => n + f(x), 0);
        const teams = new Set(rows.map((x) => x.mainTeam.name)).size;
        return {
          stats: [
            `${rows.length} members`,
            `${teams} teams`,
            `${sum((x) => x.scheduleMeetingCount)} office hours held`,
            `${sum((x) => x.projects)} projects`,
          ],
          groups: [
            { title: 'Teams', items: topCounts(rows.map((x) => x.mainTeam.name), 4) },
            { title: 'Top skills', items: topCounts(rows.flatMap((x) => x.skills.map((sk) => sk.title)), 5) },
            { title: 'Regions', items: topCounts(rows.map((x) => x.region), 4) },
          ],
        };
      }}
      href="/prototypes/member-profile"
      reason={memberReason}
      mark={memberMark}
      renderCard={(x, line) => <ImpactMemberCard member={x} line={line} />}
    />
  );
}
