'use client';

import { useId } from 'react';

import { ART_HEIGHT, ART_WIDTH, COLOUR_SETS } from './constants';
import { placeBlobs } from './utils/placeBlobs';
import { placeShapes } from './utils/placeShapes';
import { createRandom } from './utils/createRandom';
import { ArtDefs } from './components/ArtDefs';
import { ArtShape } from './components/ArtShape';

interface Props {
  seed: string;
  /** Picks the colour set and the lead shape, so cards side by side never share either. */
  tone: number;
  className?: string;
}

/** A collection cover: a grained gradient wash with three extruded shapes at three depths. */
export function AbstractArt(props: Props) {
  const { seed, tone, className } = props;

  const id = useId().replace(/:/g, '');
  // The draw order of `random` below fixes the picture for a seed: angle, blobs, shapes, grain.
  const random = createRandom(seed);
  const [side, face, wash] = COLOUR_SETS[tone % COLOUR_SETS.length];
  const angle = Math.round(random() * 60 - 30);
  const blobs = placeBlobs([side, face, wash], random);
  const shapes = placeShapes(tone, random);
  const grainSeed = Math.floor(random() * 100);

  return (
    <svg
      className={className}
      viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <ArtDefs id={id} angle={angle} washFrom={face} washTo={wash} grainSeed={grainSeed} />
      <rect width={ART_WIDTH} height={ART_HEIGHT} fill={`url(#${id}-wash)`} />
      <g filter={`url(#${id}-blur)`}>
        {blobs.map((blob) => (
          <ellipse key={blob.cx} cx={blob.cx} cy={blob.cy} rx={blob.rx} ry={blob.ry} fill={blob.fill} opacity={0.85} />
        ))}
      </g>
      {shapes.map((shape) => (
        <ArtShape key={shape.x} id={id} shape={shape} sideColour={side} faceColour={face} />
      ))}
      <rect width={ART_WIDTH} height={ART_HEIGHT} filter={`url(#${id}-grain)`} style={{ mixBlendMode: 'overlay' }} />
    </svg>
  );
}
