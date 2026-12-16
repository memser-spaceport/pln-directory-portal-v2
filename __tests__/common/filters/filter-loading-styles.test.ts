/**
 * @jest-environment node
 */
/**
 * LAB-3653: CSS jsdom never applies. The filter sheet's drag handle is for the phone's bottom sheet only, and the Teams
 * skeleton tiles are a team card's height, so the swap does not move the grid.
 */
import path from 'path';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');
const SHEET = 'components/common/filters/MobileFilterWrapper/MobileFilterWrapper.module.scss';
const TEAMS = 'components/page/teams/TeamList/TeamList.module.scss';

type Rule = { selector: string; media: string; decls: Record<string, string> };

function rules(file: string): Rule[] {
  const css = sass.compile(path.join(root, file), { loadPaths: [root], style: 'expanded' }).css;
  const out: Rule[] = [];
  const stack: string[] = [];
  let buffer = '';
  for (const char of css) {
    if (char === '{') {
      stack.push(buffer.trim());
      buffer = '';
    } else if (char === '}') {
      const head = stack.pop() ?? '';
      if (!head.startsWith('@') && !stack.some((s) => s.startsWith('@keyframes'))) {
        const decls: Record<string, string> = {};
        for (const decl of buffer.split(';')) {
          const at = decl.indexOf(':');
          if (at > 0) decls[decl.slice(0, at).trim()] = decl.slice(at + 1).trim();
        }
        out.push({ selector: head, media: stack.filter((s) => s.startsWith('@media')).join(' '), decls });
      }
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return out;
}

const decl = (file: string, selector: string, property: string, media = '') =>
  rules(file)
    .filter((r) => r.selector === selector && r.media === media && property in r.decls)
    .at(-1)?.decls[property];

describe('filter loading styles (LAB-3653)', () => {
  it('shows the drag handle on the phone sheet and hides it on the centred dialog from 768px', () => {
    expect(decl(SHEET, '.dialogHandle', 'display')).toBeUndefined();
    expect(decl(SHEET, '.dialogHandle', 'height')).toBe('4px');
    expect(decl(SHEET, '.dialogHandle', 'display', '@media (min-width: 768px)')).toBe('none');
  });

  it('sizes the Teams skeleton tiles like a team card: 168px, 261px from 1024px, filled by the shimmer', () => {
    expect(decl(TEAMS, '.skeletonTile', 'height')).toBe('168px');
    expect(decl(TEAMS, '.skeletonTile', 'height', '@media (min-width: 1024px)')).toBe('261px');
    expect(decl(TEAMS, '.skeletonTile > span', 'height')).toBe('100%');
  });
});
