import { AbstractArt } from './AbstractArt';

/**
 * A city's tile (2026-12-03, "more modern"): Luma's Discover pattern from Mobbin, one colour per
 * city with a small white mark, drawn as AbstractArt's horizon glow with the city's
 * three-letter code. Abstract on purpose: a landmark drawing per city doesn't scale to every city
 * the network meets in, a code does.
 */
const CODES: Record<string, string> = {
  Lisbon: 'LIS',
  Paris: 'PAR',
  'New York': 'NYC',
  Berlin: 'BER',
  Singapore: 'SIN',
  'San Francisco': 'SF',
  London: 'LDN',
  Tokyo: 'TYO',
  Austin: 'ATX',
  Bangalore: 'BLR',
  'Buenos Aires': 'BA',
  Brussels: 'BRU',
  Denver: 'DEN',
};

export const cityCode = (city: string) =>
  CODES[city] ?? city.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();

export function CityArt({ city, className, size }: { city: string; className?: string; size: number }) {
  return (
    <AbstractArt seed={`city:${city}`} className={className}>
      <span
        style={{
          fontSize: Math.round(size * 0.29),
          lineHeight: 1,
          fontWeight: 600,
          letterSpacing: '0.02em',
        }}
      >
        {cityCode(city)}
      </span>
    </AbstractArt>
  );
}
