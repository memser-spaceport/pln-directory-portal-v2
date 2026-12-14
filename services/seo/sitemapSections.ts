/**
 * The sitemap's sections (LAB-3106). `/sitemap.xml` is an index of one sitemap per section, served by
 * `app/sitemaps/sitemap.ts`. Google never processed the single 5,666-URL file ("Couldn't fetch", 0 discovered pages,
 * although its live test fetched it), and per-section files also give Search Console an indexing count per kind of page.
 */
import type { MetadataRoute } from 'next';
import { DEMO_DAY_PATH, EVENTS_LIST_PATH, PAGE_ROUTES } from '@/utils/constants';
import { jobOpeningPath } from '@/services/jobs/job-detail-link';
import {
  BROWSE_ROUTES,
  browsePageCount,
  browsePageItems,
  browsePath,
  loadBrowseEntries,
  type BrowseKind,
} from '@/services/browse/browseIndex';
import { getApplicationBaseUrl } from '@/utils/seo';

const STATIC_PATHS = [
  PAGE_ROUTES.HOME,
  PAGE_ROUTES.TEAMS,
  PAGE_ROUTES.MEMBERS,
  PAGE_ROUTES.PROJECTS,
  PAGE_ROUTES.JOBS,
  EVENTS_LIST_PATH,
  DEMO_DAY_PATH,
];

type SitemapEntity = { uid: string; lastModified?: Date };

function toLastModified(value: unknown): Date | undefined {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** `dateKey` names the field that dates the page: `updatedAt` for profiles, `lastModified` for jobs. */
function parseEntities(items: unknown[], dateKey = 'updatedAt'): SitemapEntity[] {
  const entities: SitemapEntity[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object' || typeof (item as { uid?: unknown }).uid !== 'string') {
      continue;
    }
    const uid = (item as { uid: string }).uid;
    const lastModified = toLastModified((item as Record<string, unknown>)[dateKey]);
    entities.push(lastModified ? { uid, lastModified } : { uid });
  }
  return entities;
}

async function fetchJson(url: string): Promise<unknown | null> {
  try {
    const response = await fetch(url, { next: { revalidate: 3600 } });
    if (!response.ok) {
      return null;
    }
    // Awaited here so a 200 with a body that isn't JSON lands in the catch, not in the caller.
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchEntities(path: string, listKey: string): Promise<SitemapEntity[]> {
  const apiBase = process.env.DIRECTORY_API_URL;
  if (!apiBase) {
    return [];
  }

  const withDates = await fetchJson(`${apiBase}${path}?pagination=false&select=uid,updatedAt`);
  const withDatesItems = (withDates as { [key: string]: unknown } | null)?.[listKey];
  if (Array.isArray(withDatesItems)) {
    return parseEntities(withDatesItems);
  }

  const fallback = await fetchJson(`${apiBase}${path}?pagination=false&select=uid`);
  const fallbackItems = (fallback as { [key: string]: unknown } | null)?.[listKey];
  if (!Array.isArray(fallbackItems)) {
    return [];
  }
  return parseEntities(fallbackItems);
}

async function fetchJobCrawlIndex(): Promise<SitemapEntity[]> {
  const apiBase = process.env.DIRECTORY_API_URL;
  if (!apiBase) {
    return [];
  }

  const data = await fetchJson(`${apiBase}/v1/job-openings/crawl-index`);
  const jobs = (data as { jobs?: unknown } | null)?.jobs;
  if (!Array.isArray(jobs)) {
    return [];
  }
  // The posting's own date (LAB-3094). Its `updatedAt` is the nightly sync, so a job without `lastModified` gets no
  // lastmod rather than that.
  return parseEntities(jobs, 'lastModified');
}

/**
 * Projects have no crawl index, and the list drops `updatedAt` from `select` (it answers `select=uid,updatedAt` with uid
 * and logo only), so the full list dates them (LAB-3610). If it can't be read, the undated list stands in.
 */
async function fetchProjects(): Promise<SitemapEntity[]> {
  const apiBase = process.env.DIRECTORY_API_URL;
  if (!apiBase) {
    return [];
  }

  const data = await fetchJson(`${apiBase}/v1/projects?pagination=false`);
  const items = (data as { projects?: unknown } | null)?.projects;
  if (Array.isArray(items)) {
    return parseEntities(items);
  }
  return fetchEntities('/v1/projects', 'projects');
}

/**
 * A listing's crawl index: the profiles meant to be indexed, `{ <listKey>: [{ uid, updatedAt }] }`. Until the API serves
 * it, the full list stands in, so the sitemap never loses a section.
 *
 * - Teams (LAB-3087): the full list included the `L0` teams, which the API refuses to a logged-out visitor: 931 sitemap
 *   URLs that each rendered an error page.
 * - Members (LAB-3096): leaves out profiles with no photo and no bio, which the member page marks `noindex`.
 */
async function fetchCrawlIndex(path: string, listKey: string): Promise<SitemapEntity[]> {
  const apiBase = process.env.DIRECTORY_API_URL;
  if (!apiBase) {
    return [];
  }

  const data = await fetchJson(`${apiBase}${path}/crawl-index`);
  const items = (data as { [key: string]: unknown } | null)?.[listKey];
  if (Array.isArray(items)) {
    return parseEntities(items);
  }
  return fetchEntities(path, listKey);
}

const BROWSE_KINDS: BrowseKind[] = ['teams', 'members', 'projects'];

/** Each listing's profiles with their dates: the same reads as its section sitemap. */
const DATED_PROFILES: Record<BrowseKind, () => Promise<SitemapEntity[]>> = {
  teams: () => fetchCrawlIndex('/v1/teams', 'teams'),
  members: () => fetchCrawlIndex('/v1/members', 'members'),
  projects: fetchProjects,
};

type SitemapPage = { path: string; lastModified?: Date };

/** The latest of the dates, or undefined when none is known: never the time the sitemap is built. */
function newest(dates: (Date | undefined)[]): Date | undefined {
  let latest: Date | undefined;
  for (const date of dates) {
    if (date && (!latest || date > latest)) latest = date;
  }
  return latest;
}

/**
 * A listing and every page of its browse index (LAB-3093). Nothing else links to page 2 onwards but page 1, and Search
 * Console still called `/teams/browse` "unknown to Google" ten days after release. Page 1 is listed even when the API
 * can't be read. Each page is dated by the newest profile on it, the listing by its newest profile (LAB-3610).
 */
async function listingPages(kind: BrowseKind): Promise<{ listing: SitemapPage; browse: SitemapPage[] }> {
  const [entries, profiles] = await Promise.all([loadBrowseEntries(kind), DATED_PROFILES[kind]()]);
  const dates = new Map(profiles.map((profile) => [profile.uid, profile.lastModified]));
  const pageCount = entries ? browsePageCount(entries.length) : 1;
  const browse = Array.from({ length: pageCount }, (_, i) => ({
    path: browsePath(kind, i + 1),
    lastModified: entries ? newest(browsePageItems(entries, i + 1).map((entry) => dates.get(entry.uid))) : undefined,
  }));
  return { listing: { path: BROWSE_ROUTES[kind], lastModified: newest([...dates.values()]) }, browse };
}

/** The static pages and browse pages. A page gets a `lastmod` only from a real date (LAB-3610). */
async function staticPages(): Promise<SitemapPage[]> {
  const [listings, jobs] = await Promise.all([Promise.all(BROWSE_KINDS.map(listingPages)), fetchJobCrawlIndex()]);
  const dated = new Map<string, Date | undefined>([
    ...listings.map(({ listing }): [string, Date | undefined] => [listing.path, listing.lastModified]),
    [PAGE_ROUTES.JOBS, newest(jobs.map((job) => job.lastModified))],
  ]);
  return [
    ...STATIC_PATHS.map((path) => ({ path, lastModified: dated.get(path) })),
    ...listings.flatMap(({ browse }) => browse),
  ];
}

// No changefreq or priority anywhere (LAB-3094): Google ignores both. lastmod is the one field it reads.
function entityEntries(entities: SitemapEntity[], pathPrefix: string, baseUrl: string): MetadataRoute.Sitemap {
  return entities.map((entity) => ({
    url: `${baseUrl}${pathPrefix}/${entity.uid}`,
    ...(entity.lastModified ? { lastModified: entity.lastModified } : {}),
  }));
}

export const SITEMAP_SECTIONS = ['pages', 'teams', 'members', 'projects', 'jobs'] as const;

export type SitemapSection = (typeof SITEMAP_SECTIONS)[number];

export function isSitemapSection(value: string): value is SitemapSection {
  return (SITEMAP_SECTIONS as readonly string[]).includes(value);
}

/** The entries of one section, each fetched on its own so a slow list never holds up the others. */
export async function sitemapSection(section: SitemapSection): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getApplicationBaseUrl();
  if (!baseUrl) {
    return [];
  }

  switch (section) {
    case 'pages':
      return (await staticPages()).map((page) => ({
        url: `${baseUrl}${page.path}`,
        ...(page.lastModified ? { lastModified: page.lastModified } : {}),
      }));
    case 'teams':
    case 'members':
    case 'projects':
      return entityEntries(await DATED_PROFILES[section](), BROWSE_ROUTES[section], baseUrl);
    case 'jobs':
      return (await fetchJobCrawlIndex()).map((job) => ({
        url: `${baseUrl}${jobOpeningPath(job.uid)}`,
        ...(job.lastModified ? { lastModified: job.lastModified } : {}),
      }));
  }
}

/** Where a section's sitemap is served: `generateSitemaps` in `app/sitemaps/sitemap.ts` puts it at `/sitemaps/sitemap/<id>.xml`. */
export function sitemapSectionPath(section: SitemapSection): string {
  return `/sitemaps/sitemap/${section}.xml`;
}

/** The `<sitemapindex>` that `/sitemap.xml` answers with, one `<sitemap>` per section. */
export function sitemapIndexXml(baseUrl: string): string {
  // Without a base URL the locations would be relative, which a sitemap index may not contain: list nothing.
  const sections = baseUrl ? SITEMAP_SECTIONS : [];
  const entries = sections
    .map((section) => `<sitemap><loc>${baseUrl}${sitemapSectionPath(section)}</loc></sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
}
