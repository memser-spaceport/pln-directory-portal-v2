import { FOCUS_AREA_CODES, focusAreaName } from './focus-areas';

/*
 * The calendars pages' addresses (LAB-3663), in one place so every link and the routes (LAB-3667) agree:
 * the Calendars page, a focus area's page by the slug of its name, and a custom calendar's page by its uid.
 */

export const EVENT_CALENDARS_PATH = '/events/calendars';
export const FOCUS_AREA_CALENDARS_PATH = `${EVENT_CALENDARS_PATH}/focus-areas`;

/** "economies-governance" for "Economies & Governance". */
const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** A focus area's slug from its code: FA1 digital-human-rights, FA2 economies-governance, FA3 ai-robotics, FA4 neurotech. */
export const focusAreaSlug = (code: string) => slugOf(focusAreaName(code));

/** The code for a focus area slug; null for any other text. */
export function focusAreaCodeFromSlug(slug: string): string | null {
  return FOCUS_AREA_CODES.find((code) => focusAreaSlug(code) === slug.toLowerCase()) ?? null;
}

export const focusAreaCalendarHref = (code: string) => `${FOCUS_AREA_CALENDARS_PATH}/${focusAreaSlug(code)}`;

export const customCalendarHref = (uid: string) => `${EVENT_CALENDARS_PATH}/${encodeURIComponent(uid)}`;
