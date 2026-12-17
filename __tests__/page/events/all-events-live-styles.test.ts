/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3425: jsdom applies no stylesheet, so these read the compiled rules: the List's width from 1200px, shared with its
 * loading skeleton, the date column's size, the tabs' labels on one line, and the pill in the flow of its line.
 */

const root = process.cwd();
const css = (rel: string) => sass.compile(path.join(root, rel), { loadPaths: [root] }).css;
const page = css('components/page/events/all-events/AllEventsPage.module.scss');
const calendar = css('components/page/events/all-events/calendar/Calendar.module.scss');

/** The bodies of the rules whose whole selector is `selector`, outside and inside media queries. */
const rules = (sheet: string, selector: string) =>
  Array.from(sheet.matchAll(new RegExp(`(?:^|\\n)\\s*\\${selector} \\{([^}]*)\\}`, 'g')), (m) => m[1]).join('\n');

const LIST_WIDTH = 'max-width: calc((100% - 48px) * 4 / 5 + 36px);';
const desktop = (sheet: string, selector: string) =>
  Array.from(
    sheet.matchAll(new RegExp(`@media \\(min-width: 1200px\\) \\{\\s*\\${selector} \\{([^}]*)\\}`, 'g')),
    (m) => m[1],
  ).join('\n');

it.each(['.timeline', '.skeletonDay'])('%s ends at the 4th of 5 columns from 1200px, with no cap below', (selector) => {
  expect(desktop(page, selector)).toContain(LIST_WIDTH);
  expect(rules(page, selector).match(/max-width/g)).toHaveLength(1);
});

it('LAB-3576: the side column is a fixed 320px, 24px off the cards, which take the rest', () => {
  expect(desktop(page, '.listGrid')).toContain('grid-template-columns: minmax(0, 1fr) 320px;');
  expect(desktop(page, '.listGrid')).toContain('column-gap: 24px;');
  // In the grid the column sets the width, so the timeline drops its own cap.
  expect(page).toMatch(/\.listGrid \.timeline \{\s*max-width: none;/);
});

it('sets the date column at 14/20', () => {
  expect(rules(page, '.dayHeading')).toMatch(/font-size: 14px;\s*line-height: 20px;/);
});

it.each([
  // LAB-3576: 24px, so the toolbar has one control height with the 32px buttons.
  ['List | Calendar | Map', page, '.viewSwitch', '.viewBtn', '--transparent-dark-6, rgba(14, 15, 17, 0.06)', 24],
  ['Week | Month', calendar, '.modes', '.mode', '--background-neutral-subtle, #f1f5f9', 26],
])('%s: a track of short tabs whose labels stay on one line', (_name, sheet, track, tab, colour, height) => {
  expect(rules(sheet, track)).toContain('padding: 4px;');
  expect(rules(sheet, track)).toContain(colour);
  expect(rules(sheet, tab)).toContain(`height: ${height}px;`);
  expect(rules(sheet, tab)).toContain('white-space: nowrap;');
});

it.each([
  // LAB-3648: the view switch's white and shadow are its sliding pill's (PillSwitch); the active tab keeps its colour.
  ['List | Calendar | Map', page, '.viewBtn', '.viewPill'],
  // LAB-3660: Week | Month's too.
  ['Week | Month', calendar, '.mode', '.modePill'],
])('%s: the active tab is white with a shadow, and focus shows', (_name, sheet, tab, active) => {
  expect(rules(sheet, active)).toContain('background: var(--background-base-white, #ffffff);');
  expect(rules(sheet, active)).toContain('box-shadow: var(--shadow-sm,');
  expect(rules(sheet, `${tab}:focus-visible`)).toContain(
    'outline: 2px solid var(--foreground-brand-primary, #1b4dff);',
  );
});

it.each([
  ['LAB-3648', page, '.viewBtnActive'],
  ['LAB-3660', calendar, '.modeActive'],
])("%s: the switch's active tab keeps its dark label and paints no white of its own", (_ticket, sheet, active) => {
  expect(rules(sheet, active)).toContain('color: var(--foreground-neutral-primary, #0a0c11);');
  expect(rules(sheet, active)).not.toMatch(/background|box-shadow/);
});

// LAB-3660: the month pill reuses the toolbar's year pill, whose 8px bottom margin lifted it 4px above Today and the
// arrows. This only proves the calendar's override is in the compiled sheet with three classes; whether it wins, and
// that the row shares one centre line, is checked in the browser.
it("LAB-3660: the calendar's month pill drops the year pill's bottom margin", () => {
  expect(rules(calendar, '.nav .monthTrigger.monthTrigger')).toContain('margin-bottom: 0;');
});

it('keeps the pill in the flow of its line, so the time wraps beside it', () => {
  expect(rules(page, '.livePill')).toContain('display: inline-block;');
});

it('LAB-3576: a past card is dashed, unfilled, with a grey picture, and its date goes quiet', () => {
  expect(rules(page, '.cardPast.cardPast')).toContain('border-style: dashed;');
  expect(rules(page, '.cardPast.cardPast')).toContain('background: transparent;');
  expect(rules(page, '.cardPast.cardPast .thumb')).toContain('filter: grayscale(1);');
  expect(rules(page, '.timelinePast .dayHeading')).toContain('color: var(--foreground-neutral-tertiary, #8897ae);');
});

it('LAB-3576: the bar is a 40px dashed press; the Today rule a brand line with the date on it', () => {
  expect(rules(page, '.pastToggle')).toContain(
    'border: 1px dashed var(--border-neutral-muted, rgba(27, 56, 96, 0.24));',
  );
  expect(rules(page, '.pastToggle')).toContain('height: 40px;');
  expect(rules(page, '.todayRule')).toContain('color: var(--foreground-brand-primary, #1b4dff);');
  // The side column scrolls on its own once its cards outgrow the screen.
  expect(desktop(page, '.sidePane')).toContain('overflow-y: auto;');
});
