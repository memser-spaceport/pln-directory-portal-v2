/**
 * @jest-environment node
 */
/**
 * Design review N1 (LAB-3653/3658): the older filter parts on Teams and Projects animate only the property that
 * changes, at the timing they had, and not at all under reduced motion: the focus-area chevron, the toggle's track and
 * knob, and the "N new posts" chip on Teams cards.
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');
const REDUCED = '@media (prefers-reduced-motion: reduce)';

// `@/styles/...` as the app's Sass config resolves it.
const atRoot: sass.FileImporter<'sync'> = {
  findFileUrl: (url) => (url.startsWith('@/') ? pathToFileURL(path.join(root, url.slice(2))) : null),
};
const css = (file: string) =>
  sass.compile(path.join(root, file), { loadPaths: [root], importers: [atRoot], style: 'expanded' }).css;

/** The body of `selector`'s rule at the top level, or inside `media`. */
function body(withComments: string, selector: string, media?: string): string | undefined {
  const source = withComments.replace(/\/\*[\s\S]*?\*\//g, '');
  let scope = source;
  if (media) {
    const blocks = [...source.matchAll(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)].filter((m) =>
      m[0].startsWith(media),
    );
    scope = blocks.map((m) => m[1]).join('\n');
  } else {
    scope = source.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  }
  const escaped = selector.replace(/[.*+?^${}()|[\]\\:]/g, '\\$&');
  const rules = [...scope.matchAll(new RegExp(`(^|\\n|\\})\\s*([^{}]*?)\\{([^{}]*)\\}`, 'g'))].filter((m) =>
    m[2]
      .split(',')
      .map((s) => s.trim())
      .some((s) => new RegExp(`^${escaped}$`).test(s)),
  );
  return rules.length ? rules.map((m) => m[3]).join(';') : undefined;
}
const transition = (rule: string | undefined) =>
  rule
    ?.match(/transition:\s*([^;]+);/)?.[1]
    .replace(/\s+/g, ' ')
    .trim();

describe('reduced motion on the Teams and Projects filter parts', () => {
  it('focus-area chevron: rotates 0.3s ease, and not under reduced motion', () => {
    const file = css('components/core/FocusAreaFilter/components/FocusAreaItem/FocusAreaItem.module.scss');
    expect(transition(body(file, '.expandIcon'))).toBe('transform 0.3s ease');
    expect(transition(body(file, '.expandIcon', REDUCED))).toBe('none');
  });

  it('"N new posts" chip and dot: colour 0.15s ease, and not under reduced motion', () => {
    const file = css('components/page/team-news/TeamNewsCountChip/TeamNewsCountChip.module.scss');
    expect(transition(body(file, '.chip'))).toBe('background 0.15s ease, border-color 0.15s ease, color 0.15s ease');
    expect(transition(body(file, '.dot'))).toBe('background 0.15s ease');
    expect(transition(body(file, '.chip', REDUCED))).toBe('none');
    expect(transition(body(file, '.dot', REDUCED))).toBe('none');
  });

  it('toggle: the track colour and the knob 0.2s ease, each its own property, and not under reduced motion', () => {
    const tsx = fs.readFileSync(path.join(root, 'components/ui/toogle.tsx'), 'utf8');
    // The styled-jsx CSS, its `${...}` values blanked so the braces are CSS's own.
    const style = tsx.slice(tsx.indexOf('<style jsx>')).replace(/\$\{[^}]*\}/g, 'X');
    expect(transition(body(style, '.toogle__slider'))).toBe('background-color 0.2s ease, box-shadow 0.2s ease');
    expect(transition(body(style, '.toogle__slider:before'))).toBe('transform 0.2s ease');
    expect(style).not.toMatch(/transition: 0\.2s/);
    expect(transition(body(style, '.toogle__slider', REDUCED))).toBe('none');
    expect(transition(body(style, '.toogle__slider:before', REDUCED))).toBe('none');
  });
});
