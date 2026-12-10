import { SummaryHeading } from '@/components/page/DirectoryCollections/types';

import { PillKey } from '../types';
import { COLLECTION_HEADINGS, RECENT_SUMMARY_HEADING } from '../constants';

export function getSummaryHeading(key: PillKey): SummaryHeading {
  if (key === 'recent') {
    return RECENT_SUMMARY_HEADING;
  }

  return COLLECTION_HEADINGS[key];
}
