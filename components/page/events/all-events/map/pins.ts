import { sortPast } from '@/services/events/all-events.filters';
import type { CityCoords } from '@/services/events/city-coords.service';
import type { AllEventsItem } from '@/services/events/all-events.types';

import type { LatLngLiteral } from './google-maps.types';

/*
 * What the All Events Map shows (LAB-3321): one pin per city with in-person or hybrid events, the online events, and
 * the in-person events with no known position. A city pin sits on the venue of its first event that has one, and on the
 * city's stored point only when none has (LAB-3446: stored city points are typed by hand, and some are wrong). An event
 * with no city (its gathering is "Others" or missing) gets a pin on its own venue. Pure, so the grouping and the camera
 * are unit-tested without Google.
 */

export interface CityPin {
  /** The city key, as `AllEventsItem.cityKey`. */
  key: string;
  city: string;
  position: LatLngLiteral;
  /** Soonest first; on Past, newest first. */
  events: AllEventsItem[];
}

export interface MapLayout {
  pins: CityPin[];
  online: AllEventsItem[];
  /** In person, but no position for their city and none of their own: listed under the map so no event goes missing. */
  unplaced: AllEventsItem[];
}

/** Events with no city share a pin only when their venues are within about 100 m. */
const venueKey = (point: LatLngLiteral) => `venue:${point.lat.toFixed(3)},${point.lng.toFixed(3)}`;

/** The pin's name for an event with no city: its venue address up to the first comma, else the event's name. */
const venueLabel = (item: AllEventsItem) => item.place?.split(',')[0]?.trim() || item.name;

const byStart = (a: AllEventsItem, b: AllEventsItem) =>
  new Date(a.startDate).getTime() - new Date(b.startDate).getTime();

/** `past` (LAB-3418) lists the newest event first, as the Past list does. */
export function mapLayout(items: AllEventsItem[], coords: CityCoords, past: boolean = false): MapLayout {
  const ordered = past ? sortPast(items) : [...items].sort(byStart);
  const online: AllEventsItem[] = [];
  const unplaced = new Set<AllEventsItem>();
  const groups = new Map<string, { city: string; cityKey: string | null; events: AllEventsItem[] }>();
  for (const item of ordered) {
    if (item.mode === 'Virtual') {
      online.push(item);
      continue;
    }
    const point = item.venuePoint;
    const hasCity = !!item.cityKey && !!item.city;
    const key = hasCity ? item.cityKey! : point ? venueKey(point) : null;
    if (!key) {
      unplaced.add(item);
      continue;
    }
    const group = groups.get(key);
    if (group) group.events.push(item);
    else
      groups.set(key, {
        city: hasCity ? item.city! : venueLabel(item),
        cityKey: hasCity ? item.cityKey! : null,
        events: [item],
      });
  }
  const pins: CityPin[] = [];
  groups.forEach((group, key) => {
    const venue = group.events.find((event) => event.venuePoint)?.venuePoint;
    const stored = group.cityKey ? coords[group.cityKey] : undefined;
    const position = venue ?? (stored ? { lat: stored[0], lng: stored[1] } : null);
    if (position) pins.push({ key, city: group.city, position, events: group.events });
    else group.events.forEach((event) => unplaced.add(event));
  });
  pins.sort((a, b) => b.events.length - a.events.length || a.city.localeCompare(b.city));
  return { pins, online, unplaced: ordered.filter((item) => unplaced.has(item)) };
}

/** How close a single city shows: its streets and neighbourhoods. */
export const CITY_ZOOM = 11;

/**
 * From this zoom up, a city's pin splits into one picture pin per event (LAB-3353; the prototype's `DETAIL_Z`). Below
 * it, one pin per city with its count.
 */
export const EVENT_PIN_ZOOM = 9;

export interface EventPin {
  event: AllEventsItem;
  position: LatLngLiteral;
  /** Where the pin sits, in pixels from its city's point. */
  offset: { x: number; y: number };
}

/** The spiral's step: 48px pins stay at least 52px apart, centre to centre (LAB-3353). */
const SPREAD_PX = 34;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * The offsets of a city's `n` event pins around its point: a lone event on it, several on a sunflower spiral. The pins
 * are spread in pixels around the city point, not placed on each venue: none covers another at any zoom
 * (Polina, 2026-11-20: "slightly apart around the city point is fine").
 */
export function spreadOffsets(n: number): Array<{ x: number; y: number }> {
  if (n === 1) return [{ x: 0, y: 0 }];
  return Array.from({ length: n }, (_, i) => {
    const r = SPREAD_PX * Math.sqrt(i + 0.5);
    const a = i * GOLDEN_ANGLE;
    return { x: Math.round(r * Math.cos(a)), y: Math.round(r * Math.sin(a)) };
  });
}

/** One pin per in-person or hybrid event, around its city's point, soonest event nearest the middle. */
export const eventPins = (pins: CityPin[]): EventPin[] =>
  pins.flatMap((pin) => {
    const offsets = spreadOffsets(pin.events.length);
    return pin.events.map((event, i) => ({ event, position: pin.position, offset: offsets[i] }));
  });
/** The whole world, when no pin shows. */
export const WORLD: { center: LatLngLiteral; zoom: number } = { center: { lat: 20, lng: 0 }, zoom: 2 };

export type MapCamera = { center: LatLngLiteral; zoom: number } | { fit: LatLngLiteral[] };

/** Where the map looks: the linked event's city, else the only city, else every pin, else the world. */
export function mapCamera(pins: CityPin[], highlightUid?: string | null): MapCamera {
  const linked = highlightUid ? pins.find((p) => p.events.some((e) => e.uid === highlightUid)) : undefined;
  if (linked) return { center: linked.position, zoom: CITY_ZOOM };
  if (pins.length === 1) return { center: pins[0].position, zoom: CITY_ZOOM };
  if (pins.length > 1) return { fit: pins.map((p) => p.position) };
  return WORLD;
}
