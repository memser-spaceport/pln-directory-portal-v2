'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { resolveHost } from '../event-drawer-redesign/hostDirectory';

import { PEOPLE, TAIL_TEAMS } from './contributorsMocks';
import { hasLogoFile, hasRealLogo, hostLogo } from './hostLogos';

import s from './EventContributors.module.scss';

/**
 * Event contributors (2026-12-10, "add Event contributors as a section on the Events page … make
 * it look more modern, use mobbin").
 *
 * Production keeps contributors on a page of its own (/events/contributors): a wall of 36px faces
 * that only name themselves in a tooltip, and a treemap of teams. Here it is a section of the List
 * view, under the events, with the same content and the same role filter (All / Hosts / Speakers /
 * Sponsors, production's FILTER_OPTIONS):
 *  - Teams: Demo Day's logo wall ("Let's make team section like in the demo days"), LogosGrid's
 *    own classes: borderless cells, 5 columns, clipped under a fade with Show All / Show Less.
 *    Each cell is Demo Day's own logo file, drawn with
 *    LogosGrid's .logo class and nothing added ("exactly the same as on demo day"). A host team with
 *    no file there is its name in type, as the wall sets "Pantera Capital". What a team did is in the same tooltip the faces use. A
 *    team that hosted filters the list by that host and the page scrolls back up to it. About 54
 *    teams, as on production. Deviation: with 15 or fewer teams (a role picked) nothing is
 *    clipped, so the fade and the button are left out.
 *  - People: production's wall, transcribed ("Let's show users the same way"): 36px faces on a
 *    repeat(auto-fill, 36px) grid with an 8px gap, scale(1.1) on hover, the core Tooltip with the
 *    name and "As Host (n)" / "As Speaker (n)" / "As Sponsor (n)". All on desktop (production shows
 *    up to 300); 30 and a blue "+N" face on phones, as production.
 * Tried and dropped on 2026-12-10: Luma-style team tiles with counts, a printed-name people row,
 * and a role-island map.
 * It replaces the side pane's "Who hosts" card, which was the same content in a smaller box.
 *
 * 2026-12-14: search, the role switches and Show All moved to the Event contributors page
 * (ContributorsPage.tsx). Then (Dec 14 standup) the walls went too: the section is two tiles, Teams
 * and People, each opening its tab of that page. The notes below describe the removed walls.
 *
 * Search (Anuj's review, 2026-12-11: "This view makes it hard to search/filter. That is an issue w/
 * the current UX"): faces and logos only name themselves in a tooltip, so finding one contributor
 * meant hovering the whole wall. One field in the section header narrows both lists by name. While
 * it holds text, people are drawn as face + name chips, because a matched face alone still has to be
 * hovered to be read; the teams wall stops clipping, since a result can't hide under a fade.
 */

type Role = 'all' | 'host' | 'speaker' | 'sponsor';

/** A team's contributions over the last 12 months. Hosted comes from the events; the rest is mock. */
export interface TeamContribution {
  name: string;
  hosted: number;
  spoke: number;
  sponsored: number;
}

/* Speakers and sponsors aren't on the event mocks; these are per-team stand-ins. */
const EXTRA: Record<string, { spoke: number; sponsored: number }> = {
  'Protocol Labs': { spoke: 6, sponsored: 4 },
  'Filecoin Foundation': { spoke: 3, sponsored: 3 },
  'IPFS Foundation': { spoke: 2, sponsored: 0 },
  'PL Venture': { spoke: 1, sponsored: 2 },
  'DeSci Labs': { spoke: 2, sponsored: 0 },
  'PL Neurotech': { spoke: 1, sponsored: 1 },
};

export function withContributions(hostCounts: Map<string, number>): TeamContribution[] {
  // A host who is a member (the drawer's resolveHost) is a person, not a team.
  const hosts = Array.from(hostCounts)
    .filter(([name]) => resolveHost(name)?.kind !== 'member')
    .map(([name, hosted]) => ({
      name,
      hosted,
      ...(EXTRA[name] ?? { spoke: 0, sponsored: 0 }),
    }));
  return [...hosts, ...TAIL_TEAMS.filter((t) => !hostCounts.has(t.name)).map((t) => ({ ...t, hosted: 0 }))];
}

const teamCount = (t: TeamContribution, role: Role) =>
  role === 'host'
    ? t.hosted
    : role === 'speaker'
      ? t.spoke
      : role === 'sponsor'
        ? t.sponsored
        : t.hosted + t.spoke + t.sponsored;

const personCount = (p: (typeof PEOPLE)[number], role: Role) =>
  role === 'host'
    ? p.hosted
    : role === 'speaker'
      ? p.spoke
      : role === 'sponsor'
        ? p.sponsored
        : p.hosted + p.spoke + p.sponsored;

export type ContributorsView = 'walls' | 'tiles';

export function EventContributors({
  teams,
}: {
  teams: TeamContribution[];
  /** Ignored since 2026-12-14: tiles are the only treatment. Kept so callers still type-check. */
  view?: ContributorsView;
  /** Ignored since 2026-12-14: the section no longer lists teams; the page's rail filters by host. */
  onPickHost?: (name: string) => void;
}) {
  /* 2026-12-14 standup: the section under the list "should have just two tiles linking to" the Event
     contributors page. The logo and face walls (and their review switch) are gone: browsing, search and
     filters live on the page (ContributorsPage.tsx). The dark ground and horizon stay. */
  const pathname = usePathname();
  const teamsHref = `${pathname}?page=contributors&tab=teams`;
  const peopleHref = `${pathname}?page=contributors`;

  const allTeams = [...teams].sort((a, b) => teamCount(b, 'all') - teamCount(a, 'all') || a.name.localeCompare(b.name));
  const people = [...PEOPLE].sort((a, b) => personCount(b, 'all') - personCount(a, 'all'));

  return (
    <div className={s.zone}>
      {/* A horizon between the events and the contributors (2026-12-10). Decorative only. */}
      <div className={s.horizon} aria-hidden />
      <section id="event-contributors-section" className={s.root} aria-labelledby="event-contributors">
        <header className={s.head}>
          <div className={s.headText}>
            <h2 id="event-contributors" className={s.title}>
              Event contributors
            </h2>
            <p className={s.sub}>Teams and people who hosted, spoke at or sponsored an event in the last 12 months</p>
          </div>
        </header>
        <ContributorTiles teams={allTeams} people={people} teamsHref={teamsHref} peopleHref={peopleHref} />
      </section>
    </div>
  );
}

/**
 * Tiles (2026-12-14, "an alternative view … showing tiles like this but with team logos and members and
 * navigating to teams and members pages", after the R&D mock's Browse tiles: a 2×2 mosaic, a title, a
 * line, counts and a chevron). Two tiles, Teams and People; each opens its tab of the Event
 * contributors page. The teams mosaic takes the four teams with real logos (hostLogos), each on its
 * own tile (white marks on the inverted one); Demo Day's wall files are white marks for a dark wall.
 */
function ContributorTiles({
  teams,
  people,
  teamsHref,
  peopleHref,
}: {
  teams: TeamContribution[];
  people: typeof PEOPLE;
  teamsHref: string;
  peopleHref: string;
}) {
  const logoTeams = teams.filter((t) => hasLogoFile(t.name)).slice(0, 4);
  const teamHosts = teams.filter((t) => t.hosted > 0).length;
  const peopleHosts = people.filter((p) => p.hosted > 0).length;
  const tiles = [
    {
      key: 'teams',
      href: teamsHref,
      title: 'Teams',
      line: "The teams behind the network's events, from Protocol Labs to the funds that sponsor them.",
      meta: `${teams.length} teams · ${teamHosts} hosted an event`,
      mosaic: logoTeams.map((t) => (
        <span key={t.name} className={clsx(s.tileCell, s.tileLogo, hasRealLogo(t.name) && s.tileLogoDark)}>
          <img src={hostLogo(t.name)} alt="" />
        </span>
      )),
    },
    {
      key: 'people',
      href: peopleHref,
      title: 'People',
      line: 'Members who hosted, spoke at or sponsored an event. Open a profile to see what else they do.',
      meta: `${people.length} people · ${peopleHosts} hosted an event`,
      mosaic: people.slice(0, 4).map((p) => (
        <span key={p.uid} className={s.tileCell}>
          <img src={p.photo} alt="" />
        </span>
      )),
    },
  ];
  return (
    <ul className={s.tiles}>
      {tiles.map((tile) => (
        <li key={tile.key}>
          <Link href={tile.href} className={s.tile}>
            <span className={s.mosaic} aria-hidden>
              {tile.mosaic}
            </span>
            <span className={s.tileText}>
              <span className={s.tileTitle}>{tile.title}</span>
              <span className={s.tileLine}>{tile.line}</span>
              <span className={s.tileMeta}>{tile.meta}</span>
            </span>
            <span className={s.tileGo} aria-hidden>
              <svg className={s.tileChevron} width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M6 3.5 10.5 8 6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
