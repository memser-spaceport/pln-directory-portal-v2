import { IFocusArea } from '@/types/shared.types';
import { TreeFilterItem } from '../types';

/** What the tree needs of a focus area; the rest stays in `raw`. */
interface FocusAreaNode<T> {
  uid: string;
  title: string;
  parentUid?: string | null;
  description?: string;
  children?: T[];
}

export interface FocusAreaTreeItem<T = IFocusArea> extends TreeFilterItem {
  children: FocusAreaTreeItem<T>[];
  raw: T;
}

export function toTreeFilterItems<T extends FocusAreaNode<T>>(focusAreas: T[]): FocusAreaTreeItem<T>[] {
  return focusAreas.map((fa) => ({
    id: fa.uid,
    label: fa.title,
    parentId: fa.parentUid || undefined,
    description: fa.description,
    children: fa.children ? toTreeFilterItems(fa.children) : [],
    raw: fa,
  }));
}

export function getCountForKey(key: 'teamAncestorFocusAreas' | 'projectAncestorFocusAreas') {
  return (item: FocusAreaTreeItem): number => {
    return item.raw[key]?.length ?? 0;
  };
}
