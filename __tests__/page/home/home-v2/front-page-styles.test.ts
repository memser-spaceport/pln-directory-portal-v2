/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3607 (design review): jsdom applies no stylesheet, so these read the compiled rules. When a box of stories without
 * images is taller than its stories (beside a taller lead, or in a row with a taller story), each story takes its share
 * of the height, and its meta line and actions sit on its floor instead of under the text.
 */

const root = process.cwd();
const css = (rel: string) => sass.compile(path.join(root, rel), { loadPaths: [root], logger: sass.Logger.silent }).css;
const home = css('components/page/home/HomeV2/HomeV2.module.scss');
const card = css('components/page/home/TeamNews/components/NewsCard/NewsCard.module.scss');

/** The bodies of the rules whose whole selector is `selector`, outside and inside media queries. */
const rules = (sheet: string, selector: string) =>
  Array.from(
    sheet.matchAll(new RegExp(`(?:^|\\n)\\s*${selector.replace(/[.>]/g, '\\$&')} \\{([^}]*)\\}`, 'g')),
    (m) => m[1],
  ).join('\n');

it('a story in the side box or the leftover list fills its share of a stretched box', () => {
  const li = rules(home, '.frontList > li');
  expect(li).toContain('display: flex;');
  // Grows only into spare height, never shrinks: an unstretched box keeps its stories as they are.
  expect(li).toContain('flex: 1 0 auto;');
});

it('a stretched card keeps its meta line and actions on its floor', () => {
  expect(rules(card, '.cardStretch .metaLine')).toContain('margin-top: auto;');
});
