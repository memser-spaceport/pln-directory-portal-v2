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
