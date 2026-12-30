/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

const root = process.cwd();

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
