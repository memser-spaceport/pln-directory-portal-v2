'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { resolveHost } from '../event-drawer-redesign/hostDirectory';

import { PEOPLE, TAIL_TEAMS, teamWallLogo } from './contributorsMocks';
import { hasLogoFile, hostLogo } from './hostLogos';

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
 * Tiles (2026-12-14): Teams and People, each one link to its tab of the Event contributors page.
 *
 * 2026-12-16 ("improve contributions section … using mobbin"): the 2x2 thumbnail, description and
 * chevron became a preview over a footer. Four thumbnails said nothing about 67 teams or 130 people,
 * and the descriptions repeated the section's subtitle.
 *  - Teams: a hairline logo grid (ReadMe's and Linear's customer grids on Mobbin). Demo Day's files are
 *    drawn white; a host with no wordmark there is its mark beside its name.
 *  - People: a wall of faces (Meetup's Members card), each photo once.
 *  - The last row fades out: there are more behind the link. Nothing inside the preview is a link.
 *  - The footer has the count beside the title and how many hosted, spoke and sponsored.
 */
const roleLine = (list: { hosted: number; spoke: number; sponsored: number }[]) =>
  [
    `${list.filter((c) => c.hosted > 0).length} hosted`,
    `${list.filter((c) => c.spoke > 0).length} spoke`,
    `${list.filter((c) => c.sponsored > 0).length} sponsored`,
  ].join(' · ');

/* Three rows at the widest layout: 4 logos or 10 faces across. Narrower cards clip the rest. */
const LOGO_CELLS = 12;
const FACES = 30;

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
  const logoTeams = teams.filter((t) => teamWallLogo(t.name) || hasLogoFile(t.name)).slice(0, LOGO_CELLS);
  const faces = people.filter((p, i) => people.findIndex((o) => o.photo === p.photo) === i).slice(0, FACES);
  const tiles = [
    {
      key: 'teams',
      href: teamsHref,
      title: 'Teams',
      count: teams.length,
      meta: roleLine(teams),
      preview: (
        <span className={s.logoGrid}>
          {logoTeams.map((t) => {
            const wordmark = teamWallLogo(t.name);
            return (
              <span key={t.name} className={s.logoCell}>
                {wordmark ? (
                  <img className={s.logoWordmark} src={wordmark} alt="" />
                ) : (
                  <>
                    <img className={s.logoMark} src={hostLogo(t.name)} alt="" />
                    <span className={s.logoName}>{t.name}</span>
                  </>
                )}
              </span>
            );
          })}
        </span>
      ),
    },
    {
      key: 'people',
      href: peopleHref,
      title: 'People',
      count: people.length,
      meta: roleLine(people),
      preview: (
        <span className={s.faceGrid}>
          {faces.map((p) => (
            <img key={p.uid} src={p.photo} alt="" />
          ))}
        </span>
      ),
    },
  ];
  return (
    <ul className={s.tiles}>
      {tiles.map((tile) => (
        <li key={tile.key}>
          <Link href={tile.href} className={s.tile}>
            <span className={s.preview} aria-hidden>
              {tile.preview}
            </span>
            <span className={s.tileFoot}>
              <span className={s.tileText}>
                <span className={s.tileTitle}>
                  {tile.title} <span className={s.tileCount}>{tile.count}</span>
                </span>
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
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
