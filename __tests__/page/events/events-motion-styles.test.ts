/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3648: the motion that lives in CSS, read from the compiled rules (jsdom applies no stylesheet): the cards'
 * entrance and the empty state's fade on the Event contributors page, the card's press, the All Events tiles' hover and
 * easing, and the view switch's transition. Each is off under reduced motion.
 */

const root = process.cwd();
const css = (rel: string) => sass.compile(path.join(root, rel), { loadPaths: [root] }).css;
const contributors = css('components/page/events/contributors/ContributorsPage.module.scss');
const card = css('components/page/events/contributors/ContributorCard.module.scss');
const tiles = css('components/page/events/contributors/EventContributorsSection.module.scss');
const allEvents = css('components/page/events/all-events/AllEventsPage.module.scss');
const pillSwitch = css('components/ui/PillSwitch/PillSwitch.module.scss');

/** The bodies of the rules whose whole selector is `selector`, outside any media query. */
const rules = (sheet: string, selector: string) =>
  Array.from(sheet.matchAll(new RegExp(`(?:^|\\n)\\${selector} \\{([^}]*)\\}`, 'g')), (m) => m[1]).join('\n');
/** The body of the media query `query`, with its rules. */
const media = (sheet: string, query: string) =>
  Array.from(sheet.matchAll(new RegExp(`@media ${query.replace(/[()]/g, '\\$&')} \\{([\\s\\S]*?)\\n\\}`, 'g')), (m) =>
    m[1].replace(/\s+/g, ' '),
  ).join('\n');
const REDUCED = '(prefers-reduced-motion: reduce)';

describe('the contributors page', () => {
  it('raises a card in by 8px over 200ms on ease-out-quint, and not under reduced motion', () => {
    expect(rules(contributors, '.cardEnter')).toMatch(/animation: \S+ 200ms cubic-bezier\(0\.23, 1, 0\.32, 1\) both;/);
    const name = rules(contributors, '.cardEnter').match(/animation: (\S+) /)?.[1];
    expect(contributors).toMatch(
      new RegExp(`@keyframes ${name} \\{\\s*from \\{\\s*opacity: 0;\\s*transform: translateY\\(8px\\);`),
    );
    expect(media(contributors, REDUCED)).toContain('.cardEnter { animation: none; }');
  });

  it('fades the empty state in over 150ms, and not under reduced motion', () => {
    expect(rules(contributors, '.empty')).toMatch(/animation: \S+ 150ms ease-out both;/);
    const name = rules(contributors, '.empty').match(/animation: (\S+) /)?.[1];
    expect(contributors).toMatch(new RegExp(`@keyframes ${name} \\{\\s*from \\{\\s*opacity: 0;\\s*\\}`));
    expect(media(contributors, REDUCED)).toContain('.empty { animation: none; }');
  });

  it('pops a leaving chip out against the chip row', () => {
    expect(rules(contributors, '.chips.chips')).toContain('position: relative;');
  });

  it('sinks a card to 98% on a press in 100ms, with no transition under reduced motion', () => {
    expect(rules(card, '.card')).toMatch(
      /transition: border-color 0\.15s ease, box-shadow 0\.15s ease, transform 100ms ease-out;/,
    );
    expect(rules(card, '.card:active')).toContain('transform: scale(0.98);');
    expect(media(card, REDUCED)).toContain('.card { transition: none; }');
  });
});

describe('the All Events tiles', () => {
  it('lift and nudge only for a mouse', () => {
    const hover = media(tiles, '(hover: hover) and (pointer: fine)');
    expect(hover).toContain('.tile:hover { transform: translateY(-4px);');
    expect(hover).toContain('.tile:hover .tileGo {');
    expect(hover).toContain('transform: translateX(4px);');
    expect(rules(tiles, '.tile:hover')).toBe('');
    expect(rules(tiles, '.tile:hover .tileGo')).toBe('');
  });

  it('move on ease-out-quint in 200ms', () => {
    for (const selector of ['.tile', '.tileGo']) {
      expect(rules(tiles, selector)).toContain('transform 200ms cubic-bezier(0.23, 1, 0.32, 1)');
    }
    expect(tiles).not.toContain('cubic-bezier(0.2, 0.8, 0.2, 1)');
  });
});

describe('the view switch', () => {
  it('fades only its background and colour, in 150ms', () => {
    expect(rules(allEvents, '.viewBtn')).toMatch(/transition: background-color 150ms ease, color 150ms ease;/);
    expect(rules(allEvents, '.viewBtn')).not.toContain('transition: all');
  });

  it('puts the pill under every label, also while it slides across one, filling the tab', () => {
    expect(rules(pillSwitch, '.track')).toContain('isolation: isolate;');
    expect(rules(pillSwitch, '.option')).not.toContain('isolation');
    expect(rules(pillSwitch, '.option')).toContain('position: relative;');
    expect(rules(pillSwitch, '.pill')).toMatch(/position: absolute;\s*inset: 0;\s*z-index: -1;/);
  });
});
