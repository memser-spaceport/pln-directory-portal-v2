/** One city of the tab on show, as the City filter keeps it, with its events. */
export interface LocationOption {
  value: string;
  count: number;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Whether the City filter has this city. A link can carry it in any case. */
export const isCityPicked = (selected: string[], value: string) => selected.some((city) => same(city, value));

/** The tab's cities, then the picked ones with no event in this tab (from a link, the rail or the other tab) at 0. */
export function withPickedCities(options: LocationOption[], selected: string[]): LocationOption[] {
  const missing = selected.filter((city) => !options.some((option) => same(option.value, city)));
  return [...options, ...missing.map((value) => ({ value, count: 0 }))];
}

/** The City filter after a press on this city: added, or taken out. */
export const toggleCity = (selected: string[], value: string) =>
  isCityPicked(selected, value) ? selected.filter((city) => !same(city, value)) : [...selected, value];
