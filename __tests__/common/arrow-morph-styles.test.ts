/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/* LAB-3481: jsdom applies no stylesheet, so these read the compiled rules of the static chevron. */
const root = process.cwd();
const css = sass.compile(path.join(root, 'components/common/ArrowMorph/ArrowMorph.module.scss'), {
  loadPaths: [root],
}).css;
const rule = (selector: string) =>
  new RegExp(`(?:^|\\n)\\s*${selector.replace(/[.()]/g, '\\$&')} \\{([^}]*)\\}`).exec(css)?.[1] ?? '';

it('draws the chevron with the link colour', () => {
  expect(rule('.root path')).toContain('stroke: currentColor;');
  expect(rule('.root path')).toContain('stroke-width: 1.5;');
});

it('does not change on hover or keyboard focus', () => {
  expect(css).not.toMatch(/transition|transform|@keyframes|animation/);
  // No rule reaches into the chevron from the link's hover or focus.
  expect(css).not.toMatch(/\.host:(hover|focus-visible) [^{]/);
});

it('replaces the underline', () => {
  expect(css).toMatch(
    /\.host\.host\.host,\s*\.host\.host\.host:hover,\s*\.host\.host\.host:focus-visible \{\s*text-decoration: none;/,
  );
});
