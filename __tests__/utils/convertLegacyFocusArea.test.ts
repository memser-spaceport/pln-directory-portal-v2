import { convertLegacyFocusArea } from '@/utils/convertLegacyFocusArea';

const convert = (query: string) => convertLegacyFocusArea(new URLSearchParams(query))?.toString() ?? null;

describe('convertLegacyFocusArea', () => {
  it('returns null without focusArea', () => {
    expect(convert('focus=FA1&year=2026')).toBeNull();
    expect(convert('')).toBeNull();
  });

  it('turns focusArea into focus and keeps every other param in place', () => {
    expect(convert('year=2026&focusArea=FA1&utm_source=plrd')).toBe('year=2026&utm_source=plrd&focus=FA1');
  });

  it('keeps several focus areas and normalises their spelling', () => {
    expect(convertLegacyFocusArea(new URLSearchParams('focusArea=fa2| FA4 '))?.get('focus')).toBe('FA2|FA4');
  });

  it('merges focusArea into an existing focus without duplicates', () => {
    expect(convertLegacyFocusArea(new URLSearchParams('focus=FA3|FA1&focusArea=FA1'))?.get('focus')).toBe('FA3|FA1');
  });

  it('merges a repeated focusArea', () => {
    expect(convertLegacyFocusArea(new URLSearchParams('focusArea=FA1&focusArea=FA2'))?.get('focus')).toBe('FA1|FA2');
  });

  it('drops values that are not focus areas', () => {
    expect(convert('focusArea=Neurotech&view=map')).toBe('view=map');
    expect(convert('focusArea=')).toBe('');
  });
});
