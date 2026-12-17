/**
 * @jest-environment node
 */
/**
 * Design review B1 (LAB-3658): `.autocomplete__optns__lst ::-webkit-scrollbar` (with a space) compiles to a bare,
 * global `::-webkit-scrollbar { width: 4px }` wherever the autocomplete renders, which narrowed body's scrollbar (and
 * its scrollbar-gutter) on /projects only, moving the whole page 2px. The 4px rule is the options list's own.
 */
import fs from 'fs';
import path from 'path';

const source = fs.readFileSync(path.resolve(__dirname, '../../components/ui/autocomplete.tsx'), 'utf8');
const style = source.slice(source.indexOf('<style jsx>'));

describe('autocomplete options list scrollbar', () => {
  it('styles the options list scrollbar only: no descendant space before ::-webkit-scrollbar', () => {
    expect(style).toMatch(/\.autocomplete__optns__lst::-webkit-scrollbar \{\s*width: 4px;/);
    expect(style).not.toMatch(/\s::-webkit-scrollbar/);
  });
});
