'use client';

import { placeholderLogo } from '../teams/placeholderLogo';
import { DirectoryPage } from './DirectoryPage';
import { ImpactTeamCard } from './ImpactTeamCard';
import { TeamNewsRow } from './TeamNewsRow';
import { QUICK_AREAS, TeamsFilters, useTeamsFilterMatch } from './DirectoryFilters';
import {
  IMPACT_MEMBERS,
  IMPACT_TEAMS,
  MEMBER_COLLECTIONS,
  NEW_WINDOW_DAYS,
  TEAM_COLLECTIONS,
  memberInCollection,
  memberTier,
  teamOf,
  teamMark,
  teamReason,
  teamRank,
  teamInCollection,
  teamTier,
  type ImpactTeam,
} from './mocks';

export default function TeamsImpactPrototype() {
  return (
    <DirectoryPage<ImpactTeam>
      title="Teams"
      noun="teams"
      searchPlaceholder="Search for a team"
      items={IMPACT_TEAMS}
      idOf={(x) => x.id}
      nameOf={(x) => x.name ?? ''}
      matches={(x, q) =>
        (x.name ?? '').toLowerCase().includes(q) ||
        (x.shortDescription ?? '').toLowerCase().includes(q) ||
        (x.industryTags ?? []).some((tag) => tag.title.toLowerCase().includes(q))
      }
      rank={teamRank}
      joinedDaysAgo={(x) => x.joinedDaysAgo}
      row={(x) => ({
        image: x.logo ?? placeholderLogo(x.name),
        name: x.name ?? '',
        // Focus area first (user ask, 2026-12-09), as plain text: its events-page
        // colour dot came out the same day — not a design-system colour.
        sub: [x.focusArea, `${x.members} members`].filter(Boolean).join(' · '),
        square: true,
      })}
      tierOf={teamTier}
      tierTitle={{ portfolio: 'Portfolio teams', other: 'Other teams' }}
      collections={TEAM_COLLECTIONS}
      inCollection={teamInCollection}
      // Startups are the longest collection, so they read by focus area (standup 2026-12-21),
      // in the quick filter's order.
      groupsFor={(pick) =>
        pick === 'startups' ? { titles: QUICK_AREAS, of: (x) => x.focusArea, filter: 'focusAreas' } : null
      }
      filters={(scope, onClose) => <TeamsFilters scope={scope} onClose={onClose} />}
      useFilterMatch={useTeamsFilterMatch}
      scenarios={[
        { key: 'seed', label: 'A seed fund', search: 'seed', collection: 'funds' },
        { key: 'hiring', label: 'Help hiring', search: 'hiring', collection: 'pl-support' },
        { key: 'neuro', label: 'A neurotech lab', search: 'neuro', collection: 'research' },
      ]}
      summarize={(rows) => {
        const sum = (f: (x: ImpactTeam) => number) => rows.reduce((n, x) => n + f(x), 0);
        const recent = rows.filter((x) => x.joinedDaysAgo <= 30).length;
        return {
          stats: [
            { value: rows.length, label: 'teams' },
            { value: sum((x) => x.members), label: 'members' },
            { value: sum((x) => x.projects), label: 'projects' },
            { value: sum((x) => x.postsThisMonth), label: 'posts this month' },
            { value: recent, label: 'joined this month' },
          ],
        };
      }}
      // Members' "N teams" figure lands here as ?members=<group>: the teams those
      // members are on (Anuj's review, 2026-12-11).
      scopeFromUrl={(params) => {
        const key = params.get('members');
        if (!key) return null;
        const inGroup =
          key === 'recent'
            ? (x: (typeof IMPACT_MEMBERS)[number]) => x.joinedDaysAgo <= NEW_WINDOW_DAYS
            : key === 'portfolio' || key === 'other'
              ? (x: (typeof IMPACT_MEMBERS)[number]) => memberTier(x) === key
              : (x: (typeof IMPACT_MEMBERS)[number]) => memberInCollection(x, key);
        const name =
          key === 'recent'
            ? 'members new this month'
            : key === 'portfolio'
              ? 'members in portfolio teams'
              : key === 'other'
                ? 'everyone else'
                : MEMBER_COLLECTIONS.find((c) => c.key === key)?.title;
        if (!name) return null;
        const ids = new Set(
          IMPACT_MEMBERS.filter(inGroup)
            .map((x) => teamOf(x)?.id)
            .filter((id): id is string => !!id),
        );
        return { label: `Teams of ${name}`, ids };
      }}
      href="/prototypes/team-profile"
      reason={teamReason}
      mark={teamMark}
      renderNews={(rows) => <TeamNewsRow teams={rows} teamHref="/prototypes/team-profile" />}
      renderCard={(x, line) => <ImpactTeamCard team={x} line={line} />}
    />
  );
}
