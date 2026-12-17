import { ISLANDS, MAP_STATES } from '@/components/page/explore-pl-network/data/islands';
import { PORTFOLIO_FALLBACK, type PortfolioTeam } from '@/components/page/explore-pl-network/data/portfolio';
import { directoryUrl, displayNameOf, toPortfolioTile } from '@/components/page/explore-pl-network/data/directoryUrl';
import { mergePortfolio } from '@/components/page/explore-pl-network/data/mergePortfolio';
import { EXPLORE_PORTFOLIO_TEAM_COUNT } from '@/services/explore-pl-network/constants';

describe('Explore PL Network fallback data', () => {
  it('has the portfolio the SPV tile advertises', () => {
    expect(PORTFOLIO_FALLBACK).toHaveLength(EXPLORE_PORTFOLIO_TEAM_COUNT);
  });

  it("keeps marketing's row order, which MAP_STATES indexes", () => {
    // Generated from islands.ts PORTFOLIO; a reorder would move every tile.
    expect(PORTFOLIO_FALLBACK.map((r) => r.id)).toMatchSnapshot();
  });

  it('matches 259 rows to a directory uid', () => {
    expect(PORTFOLIO_FALLBACK.filter((r) => r.uid)).toHaveLength(259);
  });

  it('puts every row on a known island', () => {
    const islands = new Set<string>(ISLANDS.map((i) => i.id));
    expect(PORTFOLIO_FALLBACK.filter((r) => !islands.has(r.island))).toEqual([]);
  });

  it('only places rows that exist, on every map state', () => {
    for (const [key, flat] of Object.entries(MAP_STATES)) {
      expect(flat.length % 3).toBe(0);
      for (let i = 0; i < flat.length; i += 3) {
        if (flat[i] >= PORTFOLIO_FALLBACK.length)
          throw new Error(`MAP_STATES['${key}'] points at missing row ${flat[i]}`);
      }
    }
  });

  it('has a state for every year on the strip and every category', () => {
    for (let year = 2014; year <= 2026; year++) expect(MAP_STATES[String(year)]).toBeDefined();
    for (const island of ISLANDS) expect(MAP_STATES[`2026:${island.id}`]).toBeDefined();
  });
});

describe('directoryUrl', () => {
  const matched = PORTFOLIO_FALLBACK.find((r) => r.uid)!;
  const unmatched = PORTFOLIO_FALLBACK.find((r) => !r.uid)!;
  const team = (row: typeof matched, source: PortfolioTeam['source']): PortfolioTeam => ({ ...row, source });

  it('links a team the API returned to its directory profile, relative to this environment', () => {
    expect(directoryUrl(team(matched, 'db'))).toBe(`/teams/${matched.uid}`);
  });

  it('falls back to a directory search by name', () => {
    expect(directoryUrl(team(unmatched, 'fallback'))).toBe(`/teams?searchBy=${encodeURIComponent(unmatched.name)}`);
  });

  it('links a project entry to its directory project page', () => {
    const oso = PORTFOLIO_FALLBACK.find((r) => r.name === 'Open Source Observer')!;
    expect(directoryUrl(team(oso, 'fallback'))).toBe('/projects/clot4l6jm001lwi028b7jmwk8');
  });

  it('searches for a team with a uid the API did not return (e.g. inactive)', () => {
    expect(directoryUrl(team(matched, 'fallback'))).toBe(`/teams?searchBy=${encodeURIComponent(matched.name)}`);
  });

  it("shows the merged name: the directory's where matched, marketing's otherwise", () => {
    expect(displayNameOf(team(matched, 'db'))).toBe(matched.name);
    expect(displayNameOf(team(unmatched, 'fallback'))).toBe(unmatched.name);
  });
});

// LAB-3591: the server sends each tile its profile link and only the fields the map, its card and the list draw.
describe('toPortfolioTile', () => {
  // A merge with every kind of row: Directory teams (with and without their own logo), fallback-only teams, a uid the
  // API left out, and the project entry.
  const withUid = PORTFOLIO_FALLBACK.filter((r) => r.uid);
  const merged = mergePortfolio(
    PORTFOLIO_FALLBACK,
    withUid.slice(0, 200).map((r, i) => ({
      id: r.uid!,
      teamUid: r.uid!,
      name: `${r.name} (Directory)`,
      logoUrl: i % 2 ? `https://s3/${r.uid}.png` : null,
      mapLogoUrl: null,
      island: r.island,
      startYear: r.startYear,
      endYear: r.endYear,
      oneLiner: null,
      stage: i % 3 ? 'Seed' : null,
      website: null,
    })),
  );
  const tiles = merged.map(toPortfolioTile);

  it('keeps every row, in the merged order (MAP_STATES indexes it)', () => {
    expect(tiles.map((t) => t.id)).toEqual(merged.map((t) => t.id));
  });

  it('links each tile where the client used to, from the same row', () => {
    expect(tiles.map((t) => t.href)).toEqual(merged.map(directoryUrl));
    expect(new Set(merged.map((t) => t.source))).toEqual(new Set(['db', 'fallback']));
    expect(tiles.some((t) => t.href.startsWith('/projects/'))).toBe(true);
    expect(tiles.some((t) => t.href.startsWith('/teams?searchBy='))).toBe(true);
  });

  it('is the merged row less uid, projectUid, source and directoryLogo, plus the link', () => {
    merged.forEach((team, i) => {
      const { uid, projectUid, source, directoryLogo, ...drawn } = team;
      // toEqual: a field the row holds as undefined (a DB team with no stage on either side) is left off the tile.
      expect(tiles[i]).toEqual({ ...drawn, href: directoryUrl(team) });
      expect(Object.keys(tiles[i]).every((key) => key === 'href' || key in drawn)).toBe(true);
    });
    expect(merged.some((t) => t.directoryLogo)).toBe(true);
  });
});
