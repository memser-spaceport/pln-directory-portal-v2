import { PAGE_ROUTES } from '@/utils/constants';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { CollectionEntry } from '@/components/page/DirectoryCollections/types';

import { PreviewMember } from '../types';

export function toCollectionEntry(member: PreviewMember): CollectionEntry {
  return {
    id: member.id,
    href: `${PAGE_ROUTES.MEMBERS}/${member.id}`,
    name: member.name,
    image: member.image ?? getDefaultAvatar(member.name),
    subline: member.subline,
  };
}
