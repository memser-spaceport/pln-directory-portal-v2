/**
 * @jest-environment node
 */
import path from 'path';
import * as sass from 'sass';

const root = path.join(__dirname, '../..');

/** Every rule body whose selector list is exactly `selector`. */
function ruleBodies(css: string, selector: string): string[] {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return Array.from(css.matchAll(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'g')), (m) => m[1]);
}

function ruleBody(css: string, selector: string): string {
  const bodies = ruleBodies(css, selector);
  if (bodies.length === 0) {
    throw new Error(`missing rule: ${selector}`);
  }
  return bodies.join('\n');
}

// body is the scroll container (html and body are 100dvh tall), so the gutter
// lives on body only: the content keeps its width whether the page scrolls or
// not. A gutter on html as well shows two strips (e4d799ae1).
describe('globals.scss scrollbar gutter', () => {
  const css = sass.compile(path.join(root, 'app/globals.scss'), {
    loadPaths: [root, path.join(root, 'styles')],
  }).css;

  it('keeps html and body as a 100dvh pair with body scrolling, and no gutter on html', () => {
    const shared = ruleBody(css, 'html,\nbody');
    expect(shared).not.toMatch(/scrollbar-gutter/);
    expect(shared).toMatch(/overflow-x:\s*hidden/);
    expect(shared).toMatch(/min-height:\s*100dvh/);
    expect(shared).toMatch(/height:\s*100dvh/);
    expect(ruleBodies(css, 'html').join('\n')).not.toMatch(/scrollbar-gutter/);
  });

  it('reserves a stable gutter on body', () => {
    expect(ruleBody(css, 'body')).toMatch(/scrollbar-gutter:\s*stable/);
  });

  it('locks a drawer on body, without a second gutter on html', () => {
    expect(ruleBody(css, 'html.drawer-scroll-lock body')).toMatch(/overflow:\s*hidden/);
    expect(ruleBodies(css, 'html.drawer-scroll-lock')).toEqual([]);
    expect(css).not.toMatch(/html\.drawer-scroll-lock\s*\{[^}]*scrollbar-gutter/);
  });

  it('puts scrollbar-gutter in no rule whose subject is html', () => {
    const rules = Array.from(css.matchAll(/([^{}]+)\{([^}]*)\}/g), ([, selector, decls]) => ({
      subjects: selector.split(',').map((part) => part.trim().split(/\s+/).pop() ?? ''),
      decls,
    }));
    const htmlGutters = rules.filter(
      ({ subjects, decls }) =>
        subjects.some((subject) => /^html(?![\w-])/.test(subject)) && /scrollbar-gutter/.test(decls),
    );
    expect(htmlGutters).toEqual([]);
  });
});
