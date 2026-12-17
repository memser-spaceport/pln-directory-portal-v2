/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3418: jsdom applies no stylesheet, so these read the compiled rules: the When switch and its badge, the year
 * control, and the toolbar that stays put from tab to tab, phones included.
 */

const root = process.cwd();
const page = sass.compile(path.join(root, 'components/page/events/all-events/AllEventsPage.module.scss'), {
  loadPaths: [root],
}).css;

const escape = (selector: string) => selector.replace(/\./g, '\\.');
/** The body of the rule whose whole selector is `selector`, outside media queries. */
const rule = (selector: string) => new RegExp(`(?:^|\\n)${escape(selector)} \\{([^}]*)\\}`).exec(page)?.[1] ?? '';
/** The same, on phones. */
const phone = (selector: string) =>
  new RegExp(`@media \\(max-width: 639px\\) \\{\\s*${escape(selector)} \\{([^}]*)\\}`).exec(page)?.[1] ?? '';

it('the badge is the design system’s: full round, 12/16 500, 6px off its label', () => {
  expect(rule('.scopeCount')).toContain('margin-left: 6px;');
  expect(rule('.scopeCount')).toContain('padding: 1px 6px;');
  expect(rule('.scopeCount')).toContain('border-radius: 999px;');
  expect(rule('.scopeCount')).toContain('background: var(--background-neutral-subtle, #f1f5f9);');
  expect(rule('.scopeCount')).toMatch(/font-size: 12px;\s*line-height: 16px;\s*font-weight: 500;/);
  expect(rule('.scopeCount')).toContain('color: var(--foreground-neutral-secondary, #455468);');
});

it('Past holds the room of a three-digit badge while it has none, and the badge has no width but its own', () => {
  expect(rule('.scopeSlot')).toContain('min-width: 41px;');
  expect(rule('.scopeCount')).not.toContain('width');
  expect(rule('.scopeBtn')).toContain('padding: 8px 16px 10px;');
  expect(phone('.scopeBtn, .scopeBtn:first-child')).toContain('justify-content: center;');
});

it('LAB-3576: When is the design system’s line tabs, a 2px brand underline on the active one', () => {
  expect(rule('.scopeBtn')).toContain('border-bottom: 2px solid transparent;');
  expect(rule('.scopeBtn')).toContain('margin-bottom: -1px;');
  expect(rule('.scopeBtn')).toMatch(/font-size: 14px;\s*line-height: 20px;\s*font-weight: 500;/);
  expect(rule('.scopeBtn:first-child')).toContain('padding-left: 0;');
  expect(rule('.scopeBtnActive,\n.scopeBtnActive:hover')).toContain('color: var(--foreground-brand-primary, #1b4dff);');
  // LAB-3481: the underline is the PillSwitch pill, which slides; the active tab's own border stays transparent.
  expect(rule('.scopeBtnActive,\n.scopeBtnActive:hover')).not.toContain('border-bottom-color');
  expect(rule('.whenUnderline.whenUnderline')).toMatch(/inset: auto 0 -2px;\s*height: 2px;\s*border-radius: 0;/);
  expect(rule('.whenUnderline.whenUnderline')).toContain('background: var(--foreground-brand-primary, #1b4dff);');
  expect(rule('.scopeBtnActive .scopeCount,\n.scopeBtnActive:hover .scopeCount')).toContain(
    'background: var(--background-brand-soft-surface, #f2f5ff);',
  );
});

it('the skeleton’s date is as tall as a day’s: two lines, on phones one', () => {
  expect(rule('.dayHeading')).toContain('line-height: 20px;');
  expect(rule('.dayHeading')).toContain('flex-direction: column;');
  expect(phone('.dayHeading')).toContain('flex-direction: row;');
  expect(rule('.skeletonDate')).toContain('height: 40px;');
  expect(phone('.skeletonDate')).toContain('height: 20px;');
  // The same gap to the first card.
  expect(phone('.skeletonDay')).toContain('row-gap: 8px;');
  expect(phone('.day')).toContain('row-gap: 8px;');
});

it('a picked year’s list comes to rest under the sticky head, as measured, and the list’s own gap', () => {
  const stuck = 'var(--events-stuck, calc(var(--app-header-height, 80px) + 144px))';
  expect(rule('.layout')).toContain('margin-top: 24px;');
  expect(rule('.layout')).toContain(`scroll-margin-top: calc(${stuck} + 24px);`);
  expect(phone('.layout')).toContain('margin-top: 16px;');
  expect(phone('.layout')).toContain(`scroll-margin-top: calc(${stuck} + 16px);`);
});

it('the toolbar’s start is as tall as the switch, and wide enough for a year beside it, on every tab', () => {
  // The line tabs: 8 + 20 + 10 of padding and text (LAB-3576).
  expect(rule('.toolbarStart')).toContain('min-height: 38px;');
  expect(rule('.toolbarStart')).toContain('min-width: 384px;');
});

it('on phones the switch fills the whole row in equal halves, and no label wraps', () => {
  expect(phone('.toolbarStart')).toContain('flex: 1 1 100%;');
  expect(phone('.whenSwitch')).toContain('flex: 1 1 100%;');
  expect(phone('.scopeBtn, .scopeBtn:first-child')).toContain('flex: 1 1 0;');
  expect(rule('.viewBtn')).toContain('white-space: nowrap;');
});

it('on phones the year goes under the switch, on the row Embed is on, so the bar keeps its height', () => {
  expect(phone('.toolbarStart')).toContain('flex-wrap: wrap;');
  expect(phone('.toolbarStart')).toContain('min-height: 74px;'); // The switch, 8px and a 32px control.
  expect(phone('.toolbarStart')).toContain('min-width: 0;');
  expect(phone('.toolbarActions')).toMatch(/position: absolute;\s*right: 0;\s*bottom: 0;/);
  // Embed is placed in the bar. The bar is not sticky on its own (LAB-3550: `.controls` and `.pinned` stick).
  expect(phone('.toolbar')).toMatch(/position: relative;/);
  expect(rule('.toolbar')).not.toMatch(/sticky/);
});

it('the year is dressed as the Filters button, with a focus ring', () => {
  const year = '.yearPicker.yearPicker';
  expect(rule(year)).toContain('height: 32px;');
  expect(rule(year)).toContain('border-color: var(--border-neutral-muted, rgba(27, 56, 96, 0.24));');
  expect(rule(year)).toContain('color: var(--foreground-neutral-primary, #0a0c11);');
  expect(rule(`${year} svg`)).toContain('color: var(--foreground-neutral-secondary, #455468);');
  expect(rule(`${year}:focus-visible`)).toContain('outline: 2px solid var(--foreground-brand-primary, #1b4dff);');
});
