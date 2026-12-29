/**
 * @jest-environment node
 */
/**
 * The Projects filter panel in the phone filter sheet (LAB-3653 review): the sheet scrolls, so the panel's body has
 * no height, max-height or overflow of its own there, and no room left for the panel's footer, which the sheet does
 * not render. Two classes, so it beats both bodies' single-class rules in any CSS chunk order.
 */
import path from 'path';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');

it('lets the sheet, not the panel, scroll the Projects filters', () => {
  const css = sass.compile(path.join(root, 'components/page/projects/project-filter.module.scss'), {
    loadPaths: [root],
    style: 'expanded',
  }).css;
  const rule = css.match(/^\.body\.sheetBody \{([^}]*)\}/m)?.[1] ?? '';
  expect(rule).toMatch(/height: auto;/);
  expect(rule).toMatch(/max-height: none;/);
  expect(rule).toMatch(/min-height: 0;/);
  expect(rule).toMatch(/overflow: visible;/);
  expect(rule).toMatch(/padding-bottom: 20px;/);
});
