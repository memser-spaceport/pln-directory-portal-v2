import { PillKey } from '../types';
import { COLLECTIONS, RECENT_SUMMARY_HEADING } from '../constants';

export function getSummaryHeading(key: PillKey): { title: string; description: string } {
  return COLLECTIONS.find((collection) => collection.key === key) ?? RECENT_SUMMARY_HEADING;
}
