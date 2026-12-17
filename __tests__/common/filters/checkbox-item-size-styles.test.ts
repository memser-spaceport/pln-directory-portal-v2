/**
 * @jest-environment node
 */
/**
 * The filter checkbox rows' 16px checkbox (LAB-3658 review). The base Checkbox `.root` is 20px with the same
 * specificity as a single class, so a single-class size rule won or lost by CSS chunk order: one new import in
 * MembersMobileFilters flipped it and the Jobs filter checkboxes grew to 20px. Two classes win in any order.
 */
import fs from 'fs';
import path from 'path';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');
const MODULES = [
  'components/common/filters/GenericCheckboxList/components/CheckboxListItemRepresentation',
  'components/page/members/MembersFilter/FilterCheckboxListWithSearch/components/CheckboxListItemRepresentation',
];

const compiled = (dir: string) =>
  sass.compile(path.join(root, dir, 'CheckboxListItemRepresentation.module.scss'), {
    loadPaths: [root],
    style: 'expanded',
  }).css;

/** Every top-level rule's selector and body. */
const rules = (css: string) =>
  [...css.matchAll(/^([^@\s{}][^{}]*)\{([^{}]*)\}/gm)].map(([, sel, body]) => [sel.trim(), body]);

describe.each(MODULES)('%s', (dir) => {
  it('sizes the checkbox 16px with a two-class selector, and nowhere with .checkbox alone', () => {
    const all = rules(compiled(dir));
    const checkbox = all.filter(([sel]) => /\.checkbox\b/.test(sel));
    expect(checkbox.map(([sel]) => sel)).toEqual(['.content .checkbox']);
    const body = checkbox[0][1];
    expect(body).toMatch(/width: 16px;/);
    expect(body).toMatch(/height: 16px;/);
    expect(body).toMatch(/min-width: 16px;/);
  });

  it('puts the Checkbox inside .content, so the two-class rule applies', () => {
    const tsx = fs.readFileSync(path.join(root, dir, 'CheckboxListItemRepresentation.tsx'), 'utf8');
    expect(tsx).toMatch(/<div className=\{s\.content\}>\s*<Checkbox[\s\S]*?root: s\.checkbox/);
  });
});
