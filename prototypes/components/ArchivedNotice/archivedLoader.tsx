import { archiveDeleteAfter, readArchiveOpens, recordArchiveOpen } from '@/prototypes/archive';
import type { PrototypeEntry } from '@/prototypes/types';
import { ArchivedNotice } from './ArchivedNotice';

/**
 * Wraps an archived entry's loader (server side, called by app/prototypes/[key]/page.tsx):
 * records the open, then renders the archive notice above the prototype.
 */
export function archivedLoader(entry: PrototypeEntry & { archivedOn: string }): PrototypeEntry['load'] {
  return async () => {
    await recordArchiveOpen(entry.key);
    const deleteAfter = archiveDeleteAfter(entry.archivedOn, readArchiveOpens()[entry.key]);
    const { default: View } = await entry.load();

    function ArchivedPrototype() {
      return (
        <>
          <ArchivedNotice deleteAfter={deleteAfter} />
          <View />
        </>
      );
    }

    return { default: ArchivedPrototype };
  };
}
