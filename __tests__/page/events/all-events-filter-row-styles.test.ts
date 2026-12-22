/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3750: which filter controls show at which width, read from the compiled rules (jsdom applies no stylesheet). From
 * 1024px the one filter row, Share by the title and the chips of areas and cities; below it the pill rows and the
 * toolbar's Share, as before.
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

it('shows the filter row from 1024px and the pill rows below it', () => {
  expect(row).toMatch(/\.row \{ display: none;/);
  expect(row).toContain(`${FROM_1024} { .row { display: flex; } }`);
  expect(page).toContain(`${FROM_1024} { .pillRows { display: none; } }`);
});

it('shows one Share: by the title from 1024px, in the toolbar below it', () => {
  expect(page).toContain(`${FROM_1024} { .toolbarShare { display: none; } }`);
  expect(page).toContain('.toolbarShare { display: contents; }');
  // Share has no rule of its own that hides it: such a rule lost to the Filters button's `display` in some builds.
  expect(css('all-events/ShareMenu.module.scss')).not.toContain('display: none');
});

it('hides the title’s Share, and the chips of areas and cities, below 1024px', () => {
  expect(page).toContain(`${BELOW_1024} { .headerShare { display: none; } }`);
  expect(page).toContain(`${BELOW_1024} { .headerActionsWide { display: none; } }`);
  // Doubled, to beat `.chip` and `.chips`.
  expect(page).toContain(`${BELOW_1024} { .wideOnly.wideOnly { display: none; } }`);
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

it('keeps Share at the right of the title when the filter rail leaves little room', () => {
  expect(page).toContain(`${FROM_1024} { .header { flex-wrap: nowrap; } }`);
  expect(page).toContain(`${FROM_1024} { .headerActions { flex: none; } }`);
});

it('cuts a very long city short with an ellipsis', () => {
  const picker = css('all-events/LocationPicker/LocationPicker.module.scss');
  expect(picker).toContain('.city { max-width: 220px; overflow: hidden; text-overflow: ellipsis; }');
});
