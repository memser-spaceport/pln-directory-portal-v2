'use client';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { OFFICE_HOURS_FILTER_PARAM_KEY } from '@/app/constants/filters';

import { DirectoryPage } from './DirectoryPage';
import { ImpactMemberCard } from './ImpactMemberCard';
import { MembersFilters, useMembersFilterMatch } from './DirectoryFilters';
import {
  IMPACT_MEMBERS,
  MEMBER_COLLECTIONS,
  memberMark,
  memberReason,
  memberRank,
  memberInCollection,
  memberTier,
  teamOf,
  type ImpactMember,
} from './mocks';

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
      rank={memberRank}
      joinedDaysAgo={(x) => x.joinedDaysAgo}
      row={(x) => ({
        image: x.profile ?? getDefaultAvatar(x.name),
        name: x.name,
        // Team first, as on the member card (user ask, 2026-12-09).
        sub: `${x.mainTeam.name} · ${x.role}`,
      })}
      tierOf={memberTier}
      tierTitle={{ portfolio: 'In portfolio teams', other: 'Everyone else' }}
      collections={MEMBER_COLLECTIONS}
      inCollection={memberInCollection}
      filters={(scope, onClose) => <MembersFilters scope={scope} onClose={onClose} />}
      useFilterMatch={useMembersFilterMatch}
      scenarios={[
        { key: 'seed', label: 'A seed investor', search: 'seed', collection: 'investors' },
        { key: 'legal', label: 'Legal help', search: 'legal', collection: 'pl-support', collectionSearch: 'legal' },
        { key: 'neuro', label: 'A neurotech researcher', search: 'neuro', collection: 'researchers' },
      ]}
      summarize={(rows, pick) => {
        const sum = (f: (x: ImpactMember) => number) => rows.reduce((n, x) => n + f(x), 0);
        // Teams in the directory only, so the figure is the count the Teams page opens on.
        const teams = new Set(rows.map((x) => teamOf(x)?.id).filter(Boolean)).size;
        return {
          stats: [
            { value: rows.length, label: 'members' },
            { value: teams, label: 'teams', href: `/prototypes/teams-impact?members=${pick}` },
            // Was "office hours held" (meetings). As a filter it counts what it
            // narrows to: the people offering office hours.
            {
              value: rows.filter((x) => !!x.officeHours).length,
              label: 'with office hours',
              filter: OFFICE_HOURS_FILTER_PARAM_KEY,
            },
            { value: sum((x) => x.projects), label: 'projects' },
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
