/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/* LAB-3705 design check: the calendars layouts that jsdom cannot show, compiled. */
const root = process.cwd();
const compile = (file: string) =>
  sass
    .compile(path.join(root, 'components/page/events/calendars', file), { loadPaths: [root] })
    .css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ');
/** The rules inside one media query, every block of it. */
const inside = (css: string, query: string) =>
  css
    .split('@media ')
    .filter((block) => block.startsWith(`${query} {`))
    .join(' ');

it('on a portrait tablet the header buttons drop under the text rather than squeeze it', () => {
  const css = inside(compile('CalendarHeader/CalendarHeader.module.scss'), '(min-width: 640px) and (max-width: 959px)');
  expect(css).toContain('.body { flex-wrap: wrap; row-gap: 16px; }');
  expect(css).toContain('.text { flex: 1 1 260px; }');
});

it('on phones the intro holds one height over its steps, so Next stays put', () => {
  const css = compile('CalendarsIntro/CalendarsIntro.module.scss');
  expect(inside(css, '(max-width: 639px)')).toContain('.copy { min-height: 98px; }');
  expect(inside(css, '(max-width: 389px)')).toContain('.copy { min-height: 120px; }');
  // The narrower rule comes last, or the phone's would win under 390px.
  expect(css.indexOf('min-height: 120px')).toBeGreaterThan(css.indexOf('min-height: 98px'));
});

it('the empty state’s text is balanced, so no word is left alone', () => {
  expect(compile('CalendarsPage/CalendarsPage.module.scss')).toMatch(/\.emptyText \{[^}]*text-wrap: balance;/);
});

it('the empty state is low: its text takes the width of the block, with 24px around (LAB-3807)', () => {
  const css = compile('CalendarsPage/CalendarsPage.module.scss');
  expect(css).toMatch(/\.empty \{[^}]*gap: 4px; padding: var\(--spacing-xl, 24px\);/);
  expect(css).toMatch(/\.emptyIcon \{[^}]*height: 40px;/);
  expect(css).not.toMatch(/\.emptyText \{[^}]*max-width/);
});

/** The declarations of the rule with exactly this selector, e.g. `.border.neutral`, as "prop: value" strings. */
const decls = (css: string, selector: string) => {
  const at = css.indexOf(` ${selector} {`) >= 0 ? css.indexOf(` ${selector} {`) : css.indexOf(`${selector} {`);
  expect(at).toBeGreaterThanOrEqual(0);
  const body = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
  return body
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean);
};

it('a calendar page’s Share has Edit and Delete’s size and look: the border neutral Button, size s (LAB-3680)', () => {
  const button = sass
    .compile(path.join(root, 'components/common/Button/Button.module.scss'), { loadPaths: [root] })
    .css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ');
  const page = compile('CalendarPage/CalendarPage.module.scss');
  const share = decls(page, '.share.share');
  // All Events' Filters look is 32px tall; the Button's height comes from its padding.
  expect(share).toContain('height: auto');
  const look = [
    ...decls(button, '.small, .medium'),
    ...decls(button, '.border').filter((d) => !d.startsWith('background')),
    ...decls(button, '.border.neutral'),
  ];
  look.forEach((d) => expect(share).toContain(d));
  expect(share).toContain('background: white');
  expect(decls(page, '.share.share:hover')).toEqual(decls(button, '.border.neutral:hover:not(:disabled)'));
  expect(decls(page, '.share.share:active')).toEqual(decls(button, '.border.neutral:active:not(:disabled)'));
});

it('the focus areas are two rows of two at every width, as the prototype since 2026-12-16 (LAB-3683)', () => {
  const css = compile('CalendarsPage/CalendarsPage.module.scss');
  expect(decls(css, '.cards')).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
  // No width puts them four across, which cut their descriptions.
  expect(css).not.toMatch(/\.cards \{[^}]*repeat\(4/);
});
