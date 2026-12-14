import { FOCUS_AREAS } from '@/components/page/explore-pl-network/data/content';
import { ISLANDS } from '@/components/page/explore-pl-network/data/islands';
import type { PortfolioTeam } from '@/components/page/explore-pl-network/data/portfolio';

type FocusAreaId = (typeof FOCUS_AREAS)[number]['id'];

/** One logo in a card's pile: the team's own Directory logo, in colour. */
export type FocusAreaLogo = { name: string; logo: string };

/** Each focus area's logo pile, built on the server (LAB-3591) so the 284 rows' Directory logos stay there. */
export type FocusAreaLogoPiles = Record<FocusAreaId, FocusAreaLogo[]>;

/**
 * Marketing's four island ids mapped to the directory's own top-level focus-area titles, which is what
 * `/teams?focusAreas=` and `/projects?focusAreas=` match. Marketing calls one of them "Neurotechnology"; the directory
 * calls it "Neurotech" (read from `GET /v1/focus-areas` on dev, 2026-11-04).
 */
export const FOCUS_AREA_DIRECTORY_TITLE: Record<FocusAreaId, string> = {
  'digital-human-rights': 'Digital Human Rights',
  'economies--governance': 'Economies & Governance',
  'ai--robotics': 'AI & Robotics',
  neurotech: 'Neurotech',
};

/** How many logos the card's pile shows. */
export const FOCUS_LOGO_PILE = 4;

const ISLAND_COLOR: Record<string, string> = Object.fromEntries(ISLANDS.map((i) => [i.id, i.color]));

export interface FocusAreaCard {
  id: FocusAreaId;
  /** Marketing's name and line, as the card shows them. */
  name: string;
  line: string;
  /** The directory title the links filter by. */
  directoryTitle: string;
  teamsHref: string;
  /** Null when the directory has no project in this area, so the card offers no door to an empty list. */
  projectsHref: string | null;
  /** The island's colour, which the logo pile sits on. */
  color: string;
  /**
   * The directory's teams in this area, the number `teamsHref` lists (LAB-3162). Null when the counts couldn't be
   * loaded: the card then shows no number rather than one its link contradicts.
   */
  count: number | null;
  /**
   * The pile: the first teams on this island with their own Directory logo, in colour on white (LAB-3174; it was the
   * map's white tiles on the island colour). Island teams, so the card still matches its patch of the map.
   */
  logos: FocusAreaLogo[];
}

/**
 * Each area's pile, on the server: the first teams on its island with their own Directory logo, in colour on white
 * (LAB-3174; it was the map's white tiles on the island colour), at most `FOCUS_LOGO_PILE`. Island teams, so a card
 * still matches its patch of the map.
 */
export function buildFocusAreaLogoPiles(teams: PortfolioTeam[]): FocusAreaLogoPiles {
  return Object.fromEntries(
    FOCUS_AREAS.map((area) => [
      area.id,
      teams
        .filter((t) => t.island === area.id && t.directoryLogo)
        .slice(0, FOCUS_LOGO_PILE)
        .map((t) => ({ name: t.name, logo: t.directoryLogo! })),
    ]),
  ) as FocusAreaLogoPiles;
}

/**
 * One card per focus area, in marketing's order: the name and line, the links, the area's team count and its logo pile
 * (`buildFocusAreaLogoPiles`). `projectCounts` (projects per directory title) drops the Projects link for an area with none;
 * without it (the counts failed to load) every card keeps its link. `teamCounts` (teams per directory title, as the
 * Teams link lists them) is the card's number; without it the card has none.
 */
export function buildFocusAreaCards(
  logoPiles: FocusAreaLogoPiles,
  projectCounts?: Record<string, number> | null,
  teamCounts?: Record<string, number> | null,
): FocusAreaCard[] {
  return FOCUS_AREAS.map((area) => {
    const directoryTitle = FOCUS_AREA_DIRECTORY_TITLE[area.id];
    const hasProjects = !projectCounts || (projectCounts[directoryTitle] ?? 0) > 0;
    return {
      id: area.id,
      name: area.name,
      line: area.line,
      directoryTitle,
      teamsHref: `/teams?focusAreas=${encodeURIComponent(directoryTitle)}`,
      projectsHref: hasProjects ? `/projects?focusAreas=${encodeURIComponent(directoryTitle)}` : null,
      color: ISLAND_COLOR[area.id] ?? 'var(--foreground-brand-primary, #1b4dff)',
      count: teamCounts?.[directoryTitle] ?? null,
      logos: logoPiles[area.id],
    };
  });
}
