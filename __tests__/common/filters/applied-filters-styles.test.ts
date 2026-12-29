/**
 * @jest-environment node
 */
/** LAB-3820: styles jsdom never applies. */
import path from 'path';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');
const css = (name: string) =>
  sass.compile(path.join(root, `components/common/filters/${name}/${name}.module.scss`), { loadPaths: [root] }).css;

/** The body of a top-level `@media` block that holds this selector. */
const inMedia = (source: string, media: string, selector: string) =>
  source
    .split('@media ')
    .slice(1)
    .filter((block) => block.startsWith(media))
    .map((block) => block.split(`  ${selector} {`)[1]?.split('}')[0])
    .find(Boolean)
    ?.trim();

describe('applied filters styles', () => {
  it('takes "Clear all" out of the row from 1024px, where the filter rail has its own', () => {
    expect(inMedia(css('AppliedFilterChips'), '(min-width: 1024px)', '.clear')).toBe('display: none;');
  });
});
