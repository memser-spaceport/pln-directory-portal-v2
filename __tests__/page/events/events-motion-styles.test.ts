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
const calendar = css('components/page/events/all-events/calendar/Calendar.module.scss');
const map = css('components/page/events/all-events/map/EventsMap.module.scss');
const sideCards = css('components/page/events/all-events/SideCards/SideCards.module.scss');
const rsvp = css('components/page/events/EventDrawer/RsvpCard.module.scss');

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

  // LAB-3673: a tap on a touch screen leaves no white behind; the focus ring stays for every device.
  it('turns a tab white on hover only for a mouse', () => {
    expect(rules(allEvents, '.viewBtn:hover')).toBe('');
    expect(media(allEvents, '(hover: hover) and (pointer: fine)')).toContain(
      '.viewBtn:hover { background: var(--background-base-white, #ffffff); }',
    );
    expect(rules(allEvents, '.viewBtn:focus-visible')).toContain('outline: 2px solid');
  });

  it('puts the pill under every label, also while it slides across one, filling the tab', () => {
    expect(rules(pillSwitch, '.track')).toContain('isolation: isolate;');
    expect(rules(pillSwitch, '.option')).not.toContain('isolation');
    expect(rules(pillSwitch, '.option')).toContain('position: relative;');
    expect(rules(pillSwitch, '.pill')).toMatch(/position: absolute;\s*inset: 0;\s*z-index: -1;/);
  });
});

/* LAB-3649: the All Events page and the event drawer. Only transform and opacity move, a hover moves only for a mouse,
   and nothing moves under reduced motion. */
const MOUSE = '(hover: hover) and (pointer: fine)';
/** A mouse, with motion allowed: a hover that moves something. */
const MOUSE_MOTION = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const MOTION = '(prefers-reduced-motion: no-preference)';

describe('the Calendar’s Week | Month tabs', () => {
  it('fade only their background and colour, in 150ms, never `all`', () => {
    expect(rules(calendar, '.mode')).toMatch(/transition: background-color 150ms ease, color 150ms ease;/);
    expect(calendar).not.toContain('transition: all');
  });

  it('turn white on hover only for a mouse, and change at once under reduced motion', () => {
    expect(rules(calendar, '.mode:hover')).toBe('');
    expect(media(calendar, MOUSE)).toContain('.mode:hover { background: var(--background-base-white, #ffffff); }');
    expect(media(calendar, REDUCED)).toContain('.mode { transition: none; }');
  });
});

describe('the Map’s event pins', () => {
  it('grow on hover only for a mouse, keeping their spread', () => {
    expect(rules(map, '.eventPin:hover')).toBe('');
    expect(media(map, MOUSE)).not.toContain('.eventPin:hover');
    expect(media(map, MOUSE_MOTION)).toContain(
      '.eventPin:hover { transform: translate(var(--dx, 0px), var(--dy, 0px)) scale(1.08); }',
    );
    expect(rules(map, '.eventPin')).toContain('transform: translate(var(--dx, 0px), var(--dy, 0px));');
    expect(rules(map, '.eventPin')).toContain('transition: transform 0.15s ease;');
  });

  it('move at once under reduced motion', () => {
    expect(media(map, REDUCED)).toContain('.eventPin { transition: none; }');
  });
});

describe('the List’s event cards', () => {
  it('sink to 99% on a press in 100ms, with no transition under reduced motion', () => {
    expect(rules(allEvents, '.card')).toMatch(/transition: border-color 0\.15s ease, transform 100ms ease-out;/);
    expect(rules(allEvents, '.card:active')).toBe('');
    expect(media(allEvents, MOTION)).toContain('.card:active { transform: scale(0.99); }');
    expect(media(allEvents, REDUCED)).toContain('.card { transition: none; }');
  });
});

describe('Who hosts’ profile arrow', () => {
  it('nudges up and right on hover in 150ms, only for a mouse, and not under reduced motion', () => {
    expect(rules(sideCards, '.profileLink svg')).toContain('transition: transform 150ms ease;');
    expect(rules(sideCards, '.profileLink:hover svg')).toBe('');
    expect(media(sideCards, MOUSE)).not.toContain('.profileLink:hover svg');
    expect(media(sideCards, MOUSE_MOTION)).toContain('.profileLink:hover svg { transform: translate(2px, -2px); }');
    expect(media(sideCards, REDUCED)).toContain('.profileLink svg { transition: none; }');
  });
});

describe('the "You\'re going" check', () => {
  it('pops in from 80% with its opacity in 150ms, and not under reduced motion', () => {
    expect(rules(rsvp, '.goingCheckPop')).toMatch(/animation: going-check-pop 150ms ease-out both;/);
    expect(rsvp).toMatch(/@keyframes going-check-pop \{\s*from \{\s*opacity: 0;\s*transform: scale\(0\.8\);\s*\}\s*\}/);
    expect(media(rsvp, REDUCED)).toContain('.goingCheckPop { animation: none; }');
  });
});

/* LAB-3649 review: under reduced motion nothing on the All Events page or in the event drawer moves or fades. Every
   rule that transitions or animates has a twin under reduced motion that turns it off, and a hover or a press that
   moves something applies only when motion is allowed. */
describe('reduced motion across the All Events page and the event drawer', () => {
  const SHEETS = [
    'components/page/events/all-events/AllEventsPage.module.scss',
    'components/page/events/all-events/calendar/Calendar.module.scss',
    'components/page/events/all-events/EmbedModal.module.scss',
    'components/page/events/all-events/LocationDialog.module.scss',
    'components/page/events/all-events/FilterRow/FilterRow.module.scss',
    'components/page/events/all-events/LocationPicker/LocationPicker.module.scss',
    'components/page/events/all-events/LocationPills/LocationPills.module.scss',
    'components/page/events/all-events/map/EventsMap.module.scss',
    'components/page/events/all-events/NearYouCard/NearYouCard.module.scss',
    'components/page/events/all-events/ShareMenu.module.scss',
    'components/page/events/all-events/SideCalendar/SideCalendar.module.scss',
    'components/page/events/all-events/SideCards/SideCards.module.scss',
    'components/page/events/EventDrawer/EventDrawer.module.scss',
    'components/page/events/EventDrawer/RsvpCard.module.scss',
    'components/page/events/focus-areas/FocusPills.module.scss',
    'components/page/events/focus-areas/FocusTags.module.scss',
    'components/page/events/focus-areas/FocusDot.module.scss',
    'components/ui/PillSwitch/PillSwitch.module.scss',
  ];
  type Rule = { selector: string; media: string[]; decls: Record<string, string> };
  /** Every rule of a sheet with the media queries round it (comments dropped). */
  const parse = (sheet: string): Rule[] => {
    const out: Rule[] = [];
    const walk = (text: string, mediaList: string[]) => {
      let i = 0;
      while (i < text.length) {
        const open = text.indexOf('{', i);
        if (open < 0) break;
        const head = text.slice(i, open).trim();
        let depth = 1;
        let j = open + 1;
        while (depth && j < text.length) {
          if (text[j] === '{') depth++;
          else if (text[j] === '}') depth--;
          j++;
        }
        const body = text.slice(open + 1, j - 1);
        if (head.startsWith('@media') || head.startsWith('@supports')) walk(body, [...mediaList, head]);
        else if (!head.startsWith('@')) {
          const decls: Record<string, string> = {};
          body.split(';').forEach((d) => {
            const k = d.indexOf(':');
            if (k > 0) decls[d.slice(0, k).trim()] = d.slice(k + 1).trim();
          });
          out.push({ selector: head.replace(/\s+/g, ' '), media: mediaList, decls });
        }
        i = j;
      }
    };
    walk(sheet.replace(/\/\*[\s\S]*?\*\//g, ''), []);
    return out;
  };
  const sheets = SHEETS.map((file) => ({ file, rules: parse(css(file)) }));
  const underReduce = (r: Rule) => r.media.some((m) => m.includes('prefers-reduced-motion: reduce'));

  it('turns off every transition and animation', () => {
    const left: string[] = [];
    for (const { file, rules: all } of sheets) {
      const off = all.filter(underReduce);
      for (const r of all) {
        if (r.media.some((m) => m.includes('prefers-reduced-motion'))) continue;
        for (const prop of ['transition', 'animation']) {
          const value = r.decls[prop];
          if (!value || value.startsWith('none')) continue;
          if (!off.some((o) => o.selector === r.selector && o.decls[prop] === 'none')) {
            left.push(`${file} ${r.selector} ${prop}: ${value}`);
          }
        }
      }
    }
    expect(left).toEqual([]);
  });

  it('moves nothing on a hover or a press', () => {
    const moving = sheets.flatMap(({ file, rules: all }) =>
      all
        .filter((r) => /:hover|:active/.test(r.selector) && r.decls.transform)
        .filter((r) => !r.media.some((m) => m.includes('prefers-reduced-motion: no-preference')))
        .map((r) => `${file} ${r.selector}`),
    );
    expect(moving).toEqual([]);
  });
});

/* LAB-3649 design D1: the drawer's dim fades on its own element under the panel, so the panel never fades with it.
   The overlay round both has no paint of its own, and the dim sits below the panel without giving the panel a
   position (its absolute children keep the overlay as their containing block). */
describe('the shared Drawer’s dim', () => {
  const drawer = css('components/common/Drawer/Drawer.module.scss');

  it('is its own layer under the panel, with the dim and blur the overlay had', () => {
    const overlay = rules(drawer, '.overlay');
    expect(overlay).toContain('position: fixed;');
    expect(overlay).toContain('z-index: 10;');
    expect(overlay).not.toMatch(/background|backdrop-filter|opacity/);
    const dim = rules(drawer, '.backdrop');
    expect(dim).toContain('position: absolute;');
    expect(dim).toContain('inset: 0;');
    expect(dim).toContain('z-index: -1;');
    expect(dim).toContain('background: rgba(0, 0, 0, 0.5);');
    expect(dim).toContain('backdrop-filter: blur(4px);');
    expect(rules(drawer, '.backdrop.noBlur')).toMatch(/background: rgba\(0, 0, 0, 0\.2\);\s*backdrop-filter: none;/);
    expect(rules(drawer, '.container')).not.toContain('position');
  });
});
