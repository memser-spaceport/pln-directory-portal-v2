/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3705: the Calendars intro's motion, compiled. The values are the prototype's (CalendarsIntro.module.scss,
 * events-page-redesign, 2026-12-21), written out here since prototypes come and go.
 */
const root = process.cwd();
const css = sass
  .compile(path.join(root, 'components/page/events/calendars/CalendarsIntro/CalendarsIntro.module.scss'), {
    loadPaths: [root],
  })
  .css.replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ');
const [motion, reduced] = css.split('@media (prefers-reduced-motion: reduce)');
const ruleOf = (selector: string) => motion.match(new RegExp(`\\} \\${selector} \\{([^}]*)\\}`))?.[1];

it('the front sheet rises 10px into place and the copy 4px, both fading in', () => {
  expect(ruleOf('.sheetFront')).toContain('animation: sheetIn 320ms cubic-bezier(0.2, 0.8, 0.2, 1);');
  expect(ruleOf('.copy')).toContain('animation: copyIn 240ms ease-out;');
  expect(motion).toContain(
    '@keyframes sheetIn { from { transform: translate(-50%, calc(-50% + 10px)); opacity: 0; } }',
  );
  expect(motion).toContain('@keyframes copyIn { from { opacity: 0; transform: translateY(4px); } }');
  // It ends where the sheet rests, so reduced motion has the same end state.
  expect(ruleOf('.sheetFront')).toContain('transform: translate(-50%, -50%);');
});

it('nothing else on the card is animated, and reduced motion stops both', () => {
  expect(motion.match(/animation:/g)).toHaveLength(2);
  expect(reduced.trim()).toMatch(/^\{ \.sheetFront, \.copy \{ animation: none; \} \}/);
});
