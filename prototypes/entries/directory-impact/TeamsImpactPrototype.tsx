'use client';

import { placeholderLogo } from '../teams/placeholderLogo';
import { DirectoryPage, topCounts } from './DirectoryPage';
import { ImpactTeamCard } from './ImpactTeamCard';
import {
  FOCUS_AREAS,
  IMPACT_TEAMS,
  TEAM_COLLECTIONS,
  teamFacts,
  teamMark,
  teamReason,
  teamImpact,
  teamTier,
  type ImpactTeam,
} from './mocks';

// A short, real slice of the industry tags the cards carry.
const TAGS = ['Infrastructure', 'Storage', 'AI', 'Neurotech', 'Public Goods'];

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
      impact={teamImpact}
      joinedDaysAgo={(x) => x.joinedDaysAgo}
      facts={teamFacts}
      row={(x) => ({
        image: x.logo ?? placeholderLogo(x.name),
        name: x.name ?? '',
        // Focus area first (user ask, 2026-12-09), as plain text: its events-page
        // colour dot came out the same day — not a design-system colour.
        sub: `${x.focusArea} · ${x.members} members`,
        square: true,
      })}
      tierOf={teamTier}
      tierTitle={{ priority: 'Flagship teams', portfolio: 'Portfolio teams', other: 'Other teams' }}
      tierDescription={{ priority: 'The teams at the centre of the network', portfolio: 'Teams PL has backed' }}
      group={{ title: 'Focus area', options: FOCUS_AREAS, of: (x) => x.focusArea }}
      collections={TEAM_COLLECTIONS}
      inCollection={(x, key) => (x.collections ?? []).includes(key)}
      extraFilter={{
        title: 'Tags',
        options: TAGS,
        // A team can carry several tags; the filter matches on its first one in
        // this list, which is enough for a mock rail.
        of: (x) => TAGS.find((tag) => (x.industryTags ?? []).some((it) => it.title === tag)) ?? '',
      }}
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
            `${rows.length} teams`,
            `${sum((x) => x.members)} members`,
            `${sum((x) => x.projects)} projects`,
            `${sum((x) => x.postsThisMonth)} posts this month`,
            ...(recent ? [`${recent} joined this month`] : []),
          ],
          groups: [
            { title: 'Focus areas', items: topCounts(rows.map((x) => x.focusArea)) },
            { title: 'Top tags', items: topCounts(rows.flatMap((x) => (x.industryTags ?? []).map((t) => t.title)), 5) },
            {
              title: 'Most projects',
              items: [...rows]
                .filter((x) => x.projects > 0)
                .sort((a, b) => b.projects - a.projects)
                .slice(0, 3)
                .map((x) => ({ label: x.name ?? '', count: x.projects })),
            },
          ],
        };
      }}
      href="/prototypes/team-profile"
      reason={teamReason}
      mark={teamMark}
      renderCard={(x, line) => <ImpactTeamCard team={x} line={line} />}
    />
  );
}
