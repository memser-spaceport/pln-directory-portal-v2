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

it.each(['.timeline', '.skeletonDay'])('%s ends at the 4th city tile from 1200px, with no cap below', (selector) => {
  expect(desktop(page, selector)).toContain(LIST_WIDTH);
  expect(rules(page, selector).match(/max-width/g)).toHaveLength(1);
  // The formula stands on the city row's 5 columns and 12px gaps.
  expect(rules(page, '.cityRow')).toContain('grid-template-columns: repeat(5, minmax(0, 1fr));');
  expect(rules(page, '.cityRow')).toContain('gap: 12px;');
});

it('sets the date column at 14/20', () => {
  expect(rules(page, '.dayHeading')).toMatch(/font-size: 14px;\s*line-height: 20px;/);
});

it.each([
  ['List | Calendar | Map', page, '.viewSwitch', '--transparent-dark-6, rgba(14, 15, 17, 0.06)'],
  ['Week | Month', calendar, '.modes', '--background-neutral-subtle, #f1f5f9'],
])('%s: the shared segmented Tabs with 26px tabs on its own track (LAB-3481)', (_name, sheet, track, colour) => {
  expect(rules(sheet, track)).toContain(`--tabs-track: var(${colour});`);
  expect(rules(sheet, track)).toContain('--tabs-tab-height: 26px;');
});

const tabs = css('components/common/Tabs/Tabs.module.scss');
it('segmented Tabs (LAB-3481): a 4px track whose labels stay on one line', () => {
  expect(rules(tabs, '.segmented .list')).toContain('padding: 4px;');
  expect(rules(tabs, '.segmented .tab')).toContain('height: var(--tabs-tab-height, 32px);');
  expect(rules(tabs, '.tab')).toContain('white-space: nowrap;');
});
it('segmented Tabs: slides a white indicator with a shadow, and focus shows', () => {
  expect(rules(tabs, '.segmented .indicator')).toContain('background: var(--background-base-white, #ffffff);');
  expect(rules(tabs, '.segmented .indicator')).toContain('box-shadow: var(--shadow-sm,');
  expect(rules(tabs, '.segmented .tab:focus-visible')).toContain(
    'outline: 2px solid var(--foreground-brand-primary, #1b4dff);',
  );
});
it('segmented Tabs: moves the indicator at once with reduced motion', () => {
  expect(tabs).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.indicator \{\s*transition: none;/);
});

it('keeps the pill in the flow of its line, so the time wraps beside it', () => {
  expect(rules(page, '.livePill')).toContain('display: inline-block;');
});
