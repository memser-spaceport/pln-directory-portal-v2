/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3750: which filter controls show at which width, read from the compiled rules (jsdom applies no stylesheet). From
 * 1024px the one filter row and the chips of areas and cities; below it the pill rows, and the Filters bar with the view
 * and Submissions (LAB-3823).
 */

const root = process.cwd();
const css = (rel: string) =>
  sass
    .compile(path.join(root, 'components/page/events', rel), { loadPaths: [root] })
    .css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ');
const page = css('all-events/AllEventsPage.module.scss');
const row = css('all-events/FilterRow/FilterRow.module.scss');
const pills = css('focus-areas/FocusPills.module.scss');

const FROM_1024 = '@media (min-width: 1024px)';
const BELOW_1024 = '@media (max-width: 1023px)';
const PHONE = page.match(/@media[^{]*(?= \{ \.title \{)/)?.[0];

it('shows the filter row from 1024px and the pill rows below it', () => {
  expect(row).toMatch(/\.row \{ display: none;/);
  expect(row).toContain(`${FROM_1024} { .row { display: flex; } }`);
  expect(page).toContain(`${FROM_1024} { .pillRows { display: none; } }`);
});

it('shows Share at every width, an icon alone on phones (LAB-3823)', () => {
  expect(page).not.toMatch(/\.headerShare \{[^}]*display: none/);
  expect(page).toContain(`${PHONE} { .headerShare .filtersBtn { justify-content: center; width: 32px; padding: 0; }`);
  expect(page.match(/\.shareLabel \{ display: none; \}/g)).toHaveLength(1);
  // Share has no rule of its own that hides it: such a rule lost to the Filters button's `display` in some builds.
  expect(css('all-events/ShareMenu.module.scss')).not.toContain('display: none');
});

it('shows one of the two Submissions: the toolbar’s from 1024px, the Filters bar’s below it (LAB-3823)', () => {
  expect(page).toMatch(/\.toolbarActions \{ display: none;/);
  expect(page).toContain(`${FROM_1024} { .toolbarActions { display: flex; } }`);
  expect(page).toContain(`${FROM_1024} { .mobileFilters { display: none; } }`);
});

it('gives Filters, the view and Submissions room on phones: 32px high, a plus below 430px, no view icon below 360px', () => {
  expect(page).toContain('.mobileBar > div button { height: 32px; padding-inline: 10px; }');
  expect(page).toContain(`${PHONE} { .mobileSubmit.mobileSubmit { height: 32px; } }`);
  expect(page).toContain('@media (max-width: 359px) { .mobileBar .mobileViewLabel .viewIcon { display: none; } }');
  const menu = css('all-events/SubmissionsMenu.module.scss');
  expect(menu).toContain('@media (max-width: 429px) { .label { display: none; } .plus { display: block; }');
});

it('shows one chip row per width: in the sticky head below 1024px, under it from there (LAB-3823)', () => {
  expect(page).toContain(`${BELOW_1024} { .chips { display: none; } }`);
  expect(page).toContain('@media (min-width: 1024px) { .stickyChips { display: none; } }');
  expect(page).toContain('.stickyChipsNone { display: none; }');
});

it('keeps the sticky head’s chips on one line that scrolls sideways (LAB-3823)', () => {
  const chips = css('../../common/filters/AppliedFilterChips/AppliedFilterChips.module.scss');
  const scrolling = chips.match(/\.scrolling \{([^}]*)\}/)?.[1] ?? '';
  expect(scrolling).toContain('flex-wrap: nowrap;');
  expect(scrolling).toContain('overflow-x: auto;');
});

it('never wraps: the areas shrink and scroll, More filters keeps its size at the far right', () => {
  const rule = (sheet: string, selector: string) =>
    sheet.match(new RegExp(`(?:^|\\} )${selector.replace(/\./g, '\\.')} \\{([^}]*)\\}`))?.[1] ?? '';
  expect(rule(row, '.row')).not.toContain('wrap');
  const areas = rule(pills, '.barAreas');
  expect(areas).toContain('min-width: 0;');
  expect(areas).toContain('overflow-x: auto;');
  const more = rule(row, '.moreFilters.moreFilters');
  expect(more).toContain('flex: none;');
  expect(more).toContain('margin-left: auto;');
  expect(more).toContain('height: 28px;');
});

it('lights the row the keyboard is on, and not a ticked one', () => {
  const picker = css('all-events/LocationPicker/LocationPicker.module.scss');
  expect(picker).toMatch(/\.option\.option\.optionLit \{ background: var\(--background-neutral-subtle/);
  expect(picker.match(/\.optionOn \{([^}]*)\}/)?.[1]).not.toContain('background');
});

it('keeps Share at the right of the title when the description leaves little room', () => {
  expect(page).not.toMatch(/\.header \{[^}]*flex-wrap/);
  expect(page).toContain('.headerShare { flex: none; }');
});

it('cuts a very long city short with an ellipsis', () => {
  const picker = css('all-events/LocationPicker/LocationPicker.module.scss');
  expect(picker).toContain('.city { max-width: 220px; overflow: hidden; text-overflow: ellipsis; }');
});

it('shows the tiles above the list only below 1200px, and a closed panel not at all (LAB-3823)', () => {
  const tiles = css('all-events/SideTiles/SideTiles.module.scss');
  expect(tiles).toContain('@media (min-width: 1200px) { .strip { display: none; } }');
  // The panel's own `display` would beat the attribute's.
  expect(tiles).toContain('.panel[hidden] { display: none; }');
  // An event's row in a tile is a finger's height; in the side column it is as it was.
  expect(tiles).toContain('--side-row-height: 44px;');
  expect(css('all-events/NearYouCard/NearYouCard.module.scss')).toContain('min-height: var(--side-row-height, 0);');
});
