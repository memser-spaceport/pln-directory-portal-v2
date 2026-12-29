/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/* LAB-3481: jsdom applies no stylesheet, so these read the compiled rules of the label swap. */
const root = process.cwd();
const css = sass.compile(path.join(root, 'components/common/TextSwap/TextSwap.module.scss'), { loadPaths: [root] }).css;

it('stacks the labels in one grid cell and clips the slide', () => {
  expect(css).toMatch(/\.root \{\s*display: inline-grid;\s*overflow: hidden;/);
  expect(css).toMatch(/\.label \{\s*grid-area: 1\/1;/);
  expect(css).toMatch(/\.label\[data-text\]::before,\s*\.label \[data-text\]::before \{\s*content: attr\(data-text\);/);
});

it('slides over 220ms: a later label comes up from below, an earlier one down from above', () => {
  expect(css).toMatch(/transform 220ms/);
  expect(css).toMatch(/\.label\[data-pos=before\] \{\s*transform: translateY\(-100%\);/);
  expect(css).toMatch(/\.label\[data-pos=after\] \{\s*transform: translateY\(100%\);/);
});

it('fades instead of sliding with reduced motion', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.label \{\s*transition: opacity 220ms ease;/);
});
