import { SHADOW_NAVY } from '../../constants';

interface Props {
  id: string;
  angle: number;
  washFrom: string;
  washTo: string;
  grainSeed: number;
}

export function ArtDefs(props: Props) {
  const { id, angle, washFrom, washTo, grainSeed } = props;

  return (
    <defs>
      <linearGradient id={`${id}-wash`} gradientTransform={`rotate(${angle} .5 .5)`}>
        <stop offset="0" stopColor={washFrom} />
        <stop offset="1" stopColor={washTo} />
      </linearGradient>
      <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="30" />
      </filter>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
        <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.25" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
      </linearGradient>
      <filter id={`${id}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="10" dy="14" stdDeviation="10" floodColor={SHADOW_NAVY} floodOpacity="0.35" />
      </filter>
      <filter id={`${id}-far`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="1.6" result="soft" />
        <feDropShadow in="soft" dx="5" dy="7" stdDeviation="6" floodColor={SHADOW_NAVY} floodOpacity="0.25" />
      </filter>
      <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed={grainSeed} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncA type="linear" slope="0.8" />
        </feComponentTransfer>
      </filter>
    </defs>
  );
}
