import { toProjectsViewType } from '@/components/page/projects/projectsViewType';
import { VIEW_TYPE_OPTIONS } from '@/utils/constants';

describe('toProjectsViewType (design review N4)', () => {
  it('is List only for List View', () => {
    expect(toProjectsViewType(VIEW_TYPE_OPTIONS.LIST)).toBe(VIEW_TYPE_OPTIONS.LIST);
    expect(toProjectsViewType([VIEW_TYPE_OPTIONS.LIST, 'x'])).toBe(VIEW_TYPE_OPTIONS.LIST);
  });

  it.each([undefined, null, '', VIEW_TYPE_OPTIONS.GRID, 'list', 'List', 'grid', ['list']])(
    'is Grid for %p',
    (value) => {
      expect(toProjectsViewType(value as never)).toBe(VIEW_TYPE_OPTIONS.GRID);
    },
  );
});
