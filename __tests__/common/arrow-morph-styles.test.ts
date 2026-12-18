/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/* LAB-3481: jsdom applies no stylesheet, so these read the compiled rules of the chevron morph. */
const root = process.cwd();
const css = sass.compile(path.join(root, 'components/common/ArrowMorph/ArrowMorph.module.scss'), {
  loadPaths: [root],
}).css;
const rule = (selector: string) =>
  new RegExp(`(?:^|\\n)\\s*${selector.replace(/[.()]/g, '\\$&')} \\{([^}]*)\\}`).exec(css)?.[1] ?? '';

it('rests as a chevron: no shaft, the head 3px left', () => {
  expect(rule('.shaft')).toContain('transform: scaleX(0);');
  expect(rule('.shaft')).toContain('transform-origin: right center;');
  expect(rule('.head')).toContain('transform: translateX(-3px);');
});

it('becomes an arrow on hover and on keyboard focus, in 190ms', () => {
  expect(css).toMatch(/\.host:hover \.shaft,\s*\.host:focus-visible \.shaft \{\s*transform: scaleX\(1\);/);
  expect(css).toMatch(/\.host:hover \.head,\s*\.host:focus-visible \.head \{\s*transform: translateX\(0\);/);
  expect(rule('.root path')).toContain('transition: transform 190ms ease-out;');
  expect(rule('.root path')).toContain('transform-box: fill-box;');
});

it('replaces the underline', () => {
  expect(css).toMatch(
    /\.host\.host\.host,\s*\.host\.host\.host:hover,\s*\.host\.host\.host:focus-visible \{\s*text-decoration: none;/,
  );
});

it('changes at once with reduced motion', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.root path \{\s*transition: none;/);
});
