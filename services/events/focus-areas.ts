/**
 * The events portal's four focus areas (LAB-3404). The portal tags an event with the code and shows the name
 * (`pln-events`, `utils/constants.ts`), so the code is what a filter link keeps and the name is what a reader sees.
 */
const FOCUS_AREA_NAMES: Record<string, string> = {
  FA1: 'Digital Human Rights',
  FA2: 'Economies & Governance',
  FA3: 'AI & Robotics',
  FA4: 'Neurotech',
};

/** "FA4" for any spelling of the tag ("fa4", " FA4 "); null for a tag that is not a focus area. */
export function toFocusAreaCode(tag: string): string | null {
  const code = tag.trim().toUpperCase();
  return code in FOCUS_AREA_NAMES ? code : null;
}

/** "Neurotech" for "FA4"; any other text as it is. */
export function focusAreaName(value: string): string {
  const code = toFocusAreaCode(value);
  return code ? FOCUS_AREA_NAMES[code] : value;
}

/** The four codes in the events portal's order, the order of the pill row and the Focus area filter (LAB-3540). */
export const FOCUS_AREA_CODES = Object.keys(FOCUS_AREA_NAMES);

/**
 * Each focus area's colour (LAB-3540 section 2): the calendar bars and cards, the map dots, the pill dots and the tags.
 * Page constants, not design-system tokens yet. PL Infra is not a focus area (section 0.4).
 */
export const FOCUS_AREA_COLORS: Record<string, string> = {
  FA1: '#e8890c',
  FA2: '#0a9952',
  FA3: '#7b4dff',
  FA4: '#e0457b',
};

/** The colour of an event with no focus area. */
export const NO_FOCUS_AREA_COLOR = '#8897ae';

/**
 * The generated cover's colours for each focus area, tone on tone (LAB-3576): deep (the figure's sides, the wash
 * start), mid (the figure's top) and light (the wash end).
 */
export const FOCUS_AREA_COVERS: Record<string, [string, string, string]> = {
  FA1: ['#e8890c', '#ff9b4a', '#ffe2b0'],
  FA2: ['#0a9952', '#36d6a6', '#bff8df'],
  FA3: ['#5a1dff', '#8b7bff', '#d6c9ff'],
  FA4: ['#e0457b', '#ff6f9e', '#ffd0e0'],
};

/** The known focus area codes of an event, without repeats, in its own order. */
const knownCodes = (codes: string[]): string[] =>
  Array.from(new Set(codes.map(toFocusAreaCode).filter((code): code is string => !!code)));

/** The event's areas with the ones the page is filtered to first (LAB-3540 section 3). */
export function sortFocusAreas(codes: string[], preferred: string[] = []): string[] {
  const known = knownCodes(codes);
  return [...known.filter((code) => preferred.includes(code)), ...known.filter((code) => !preferred.includes(code))];
}

/** The area that colours an event: the first one the page is filtered to, else its first area; null with none. */
export const leadFocusArea = (codes: string[], preferred: string[] = []): string | null =>
  sortFocusAreas(codes, preferred)[0] ?? null;

/** The event's colour under the page's focus filter; grey with no focus area. */
export function focusAreaColor(codes: string[], preferred: string[] = []): string {
  const lead = leadFocusArea(codes, preferred);
  return lead ? FOCUS_AREA_COLORS[lead] : NO_FOCUS_AREA_COLOR;
}
