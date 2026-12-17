import React from 'react';
import '@testing-library/jest-dom';
import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';

import { COVER_FIGURES, EventCover } from '@/components/page/events/EventCover/EventCover';
import { FOCUS_AREA_COVERS } from '@/services/events/focus-areas';

// The Node build, which the server runs; jsdom would resolve the browser build, which needs MessageChannel.
const { renderToString } = require('react-dom/server.node');

/* LAB-3576: the 3D-shape cover of an event with no picture. */

const html = (el: React.ReactElement) => renderToString(el) as string;
const figureOf = (markup: string) => /data-figure="([^"]+)"/.exec(markup)?.[1];
/** Every colour the cover paints with, but the white light and the navy shadow. */
const colours = (markup: string) =>
  Array.from(new Set(markup.match(/#[0-9a-f]{6}/gi) ?? [])).filter((c) => !['#ffffff', '#001a66'].includes(c));

it('is the same for the same uid, and differs between neighbours', () => {
  expect(html(<EventCover seed="evt-1" />)).toBe(html(<EventCover seed="evt-1" />));
  expect(html(<EventCover seed="evt-1" />)).not.toBe(html(<EventCover seed="evt-2" />));
});

it('draws each of the five figures for some uid: arch, ring, four-leaf, swoosh and the corner cube', () => {
  const seen = new Set(Array.from({ length: 60 }, (_, i) => figureOf(html(<EventCover seed={`event-${i}`} />))));
  expect(COVER_FIGURES).toEqual(['arch', 'ring', 'four-leaf', 'swoosh', 'cube']);
  expect([...seen].sort()).toEqual([...COVER_FIGURES].sort());
});

it("a Neurotech event's cover is all pinks, with no violet", () => {
  for (let i = 0; i < 10; i++) {
    const markup = html(<EventCover seed={`neuro-${i}`} colors={FOCUS_AREA_COVERS.FA4} />);
    expect(colours(markup).sort()).toEqual(['#e0457b', '#ff6f9e', '#ffd0e0'].sort());
  }
});

it("without a focus area, takes one of the banners' brand blue and green sets", () => {
  const brand = ['#005bea', '#1b4dff', '#427dff', '#0f9d8a', '#44d5bb', '#45d8ff'];
  for (let i = 0; i < 10; i++) {
    colours(html(<EventCover seed={`plain-${i}`} />)).forEach((c) => expect(brand).toContain(c));
  }
});

it('hydrates the server markup with no mismatch', async () => {
  const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  const container = document.createElement('div');
  const el = <EventCover seed="evt-hydrate" colors={FOCUS_AREA_COVERS.FA3} className="thumb" />;
  container.innerHTML = html(el);
  document.body.appendChild(container);
  await act(async () => {
    hydrateRoot(container, el, { onRecoverableError: (e) => console.error(e) });
  });
  expect(errors).not.toHaveBeenCalled();
  expect(container.querySelector('[data-testid="event-cover"]')).toHaveAttribute('data-cover', '#5a1dff');
  errors.mockRestore();
  container.remove();
});
