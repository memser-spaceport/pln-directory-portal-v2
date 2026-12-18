import { readFileSync } from 'fs';
import path from 'path';

/* LAB-3481: the Home links that leave the page end in the static chevron; buttons that stay on the page do not. */
const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
const HOME = 'components/page/home/HomeV2';

it.each([
  ['RolesSection.tsx', 'See all {total} jobs'],
  ['EventsSection.tsx', "See all {total} {total === 1 ? 'event' : 'events'}"],
  ['NetworkUpdates.tsx', 'See all news'],
  ['ThisWeekList.tsx', "'See all updates'}"],
  ['DealsSection.tsx', 'See all {total} deals'],
])('%s: "See all" carries the chevron', (file, label) => {
  const src = read(`${HOME}/${file}`);
  expect(src).toContain("import { ArrowMorph, arrowMorphHost } from '@/components/common/ArrowMorph';");
  const at = src.lastIndexOf(label);
  expect(at).toBeGreaterThan(-1);
  // The morph follows the label inside the same link, and the link has the host class.
  expect(src.slice(at, at + 200)).toMatch(/<ArrowMorph \/>\s*<\/Link>/);
  expect(src.slice(Math.max(0, at - 500), at)).toContain('arrowMorphHost');
});

it('ThisWeekList: the header "See all updates" carries the morph, with no static arrow', () => {
  const src = read(`${HOME}/ThisWeekList.tsx`);
  expect(src).toMatch(
    /className=\{clsx\(s\.sideLink, arrowMorphHost\)\}[^>]*>\s*See all updates\s*<ArrowMorph \/>\s*<\/Link>/,
  );
  expect(src).not.toContain('M3 8h10M9 4l4 4-4 4');
});

it('DealsSection: no static arrow is left', () => {
  expect(read(`${HOME}/DealsSection.tsx`)).not.toContain('ArrowRightIcon');
});
