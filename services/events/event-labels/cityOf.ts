/** The city of a "City, Country" location. */
export function cityOf(location: string | null | undefined): string {
  return (location ?? '').split(',')[0].trim();
}
