import { decodeFilterValues, encodeFilterValues } from '@/services/filters';
import { toFocusAreaCode } from '@/services/events/focus-areas';

const LEGACY_FOCUS_AREA_PARAM = 'focusArea';
const FOCUS_PARAM = 'focus';

// The events portal's links (`events.os.pl.xyz/list?focusArea=FA1`) reach `/events/all` through its redirect.
export function convertLegacyFocusArea(params: URLSearchParams): URLSearchParams | null {
  if (!params.has(LEGACY_FOCUS_AREA_PARAM)) {
    return null;
  }

  const codes = [...params.getAll(FOCUS_PARAM), ...params.getAll(LEGACY_FOCUS_AREA_PARAM)]
    .flatMap((raw) => decodeFilterValues(raw))
    .map(toFocusAreaCode)
    .filter((code): code is string => code !== null);

  const converted = new URLSearchParams(params);
  converted.delete(LEGACY_FOCUS_AREA_PARAM);
  converted.delete(FOCUS_PARAM);
  if (codes.length > 0) {
    converted.set(FOCUS_PARAM, encodeFilterValues(Array.from(new Set(codes))));
  }
  return converted;
}
