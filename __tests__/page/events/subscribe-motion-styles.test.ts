/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3705: the subscribe motion's stylesheet, compiled. The timings are the prototype's (SidePlaces.module.scss,
 * events-page-redesign, 2026-12-21), written out here since prototypes come and go; reduced motion stops every one.
 */
const root = process.cwd();
const css = sass
  .compile(path.join(root, 'components/page/events/calendars/subscribeMotion/SubscribeMotion.module.scss'), {
    loadPaths: [root],
  })
  .css.replace(/\/\*[\s\S]*?\*\//g, '');
const [motion, reduced] = css.split('@media (prefers-reduced-motion: reduce)');
const animationOf = (selector: string) =>
  Array.from(motion.matchAll(/(?:^|\n)([^\n{}@]+) \{([^}]*)\}/g))
    .find((m) => m[1] === selector)?.[2]
    .match(/animation:([^;]*);/)?.[1]
    .replace(/\s+/g, ' ')
    .trim();

const GROW = 'cubic-bezier(0.22, 1, 0.36, 1)';
const ANIMATED: [string, string][] = [
  ['.cardPulse', 'cardHighlight 2400ms ease-out'],
  ['.rowNew', `rowGrow 420ms ${GROW} backwards`],
  ['.rowNew > *', 'rowLift 2400ms ease-out'],
  ['.rowIncoming', `rowGrow 480ms ${GROW} 120ms backwards`],
  ['.rowLanded > *', 'rowLift 2400ms ease-out'],
  ['.bellRing', 'bellRing 900ms ease-in-out 200ms'],
];

it.each(ANIMATED)('%s plays %s', (selector, animation) => {
  expect(animationOf(selector)).toBe(animation);
});

it('lists every animated class', () => {
  expect(motion.match(/animation:/g)).toHaveLength(ANIMATED.length);
});

it('reduced motion stops every one, and holds a still tint on what is new', () => {
  const stopped = reduced
    .match(/([^{}]*)\{\s*animation: none;/)![1]
    .split(',')
    .map((x) => x.trim());
  expect(stopped).toEqual(expect.arrayContaining(ANIMATED.map(([selector]) => selector)));
  expect(reduced).toMatch(/\.cardPulse\.cardPulse \{\s*border-color: [^;]*#aebfff\);\s*background: [^;]*#f2f5ff\);/);
});

/* The toast. The shared container is at least 430px wide, so on a phone it runs off the right edge with what is in it. */
describe('the toast', () => {
  const toastCss = sass.compile(path.join(root, 'components/page/events/calendars/SubscribedToast.module.scss'), {
    loadPaths: [root],
  }).css;

  it('is never wider than the screen less its margins, and starts at the left one on a phone', () => {
    // Three classes: the container's own `max-width` on a toast has two.
    expect(toastCss).toMatch(/\.toast\.toast\.toast \{[^}]*max-width: calc\(100vw - 32px\);/);
    expect(toastCss).toMatch(
      /@media only screen and \(max-width: 480px\) \{\s*\.toast\.toast\.toast \{\s*align-self: flex-start;/,
    );
  });

  it('Show has a keyboard focus ring: the app takes every button’s outline off', () => {
    expect(toastCss).toMatch(/\.action:focus-visible \{\s*outline: 2px solid [^;]*#0a9952\);/);
  });
});
