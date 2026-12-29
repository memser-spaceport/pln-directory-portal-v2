import { VIEW_TYPE_OPTIONS } from '@/utils/constants';

/**
 * The Projects layout for a `viewType` value: List for `List View`, Grid for anything else (missing, or a value that
 * is not an option, such as `viewType=list`), so the cards, the skeleton and the toggle always agree on a layout.
 */
export function toProjectsViewType(value: string | string[] | null | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  return first === VIEW_TYPE_OPTIONS.LIST ? VIEW_TYPE_OPTIONS.LIST : VIEW_TYPE_OPTIONS.GRID;
}
