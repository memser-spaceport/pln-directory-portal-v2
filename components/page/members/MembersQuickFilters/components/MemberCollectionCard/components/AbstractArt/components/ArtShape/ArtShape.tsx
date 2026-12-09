import { PlacedShape } from '../../types';
import { CUBE_FACES, SHADOW_NAVY } from '../../constants';
import { shapeTransform } from '../../utils/shapeTransform';

interface Props {
  id: string;
  shape: PlacedShape;
  sideColour: string;
  faceColour: string;
}

/** A shape extruded along its depth: the side in `sideColour`, darkened, under a lit face in `faceColour`. */
export function ArtShape(props: Props) {
  const { id, shape, sideColour, faceColour } = props;

  const filter = `url(#${id}-${shape.far ? 'far' : 'shadow'})`;
  const opacity = shape.far ? 0.7 : 1;
  const face = `url(#${id}-face)`;

  if (shape.figure.cube) {
    const transform = shapeTransform(shape, 0);

    return (
      <g filter={filter} opacity={opacity}>
        <polygon points={CUBE_FACES.left} transform={transform} fill={sideColour} />
        <polygon points={CUBE_FACES.right} transform={transform} fill={sideColour} />
        <polygon points={CUBE_FACES.right} transform={transform} fill={SHADOW_NAVY} opacity={0.3} />
        <polygon points={CUBE_FACES.top} transform={transform} fill={faceColour} />
        <polygon points={CUBE_FACES.top} transform={transform} fill={face} />
        <polygon points={CUBE_FACES.left} transform={transform} fill={face} opacity={0.35} />
      </g>
    );
  }

  const offsets = Array.from({ length: shape.depth }, (_, i) => shape.depth - i);

  return (
    <g filter={filter} fillRule={shape.figure.evenOdd ? 'evenodd' : 'nonzero'} opacity={opacity}>
      {offsets.map((offset) => (
        <path key={offset} d={shape.figure.d} transform={shapeTransform(shape, offset)} fill={sideColour} />
      ))}
      {offsets.map((offset) => (
        <path
          key={`shade-${offset}`}
          d={shape.figure.d}
          transform={shapeTransform(shape, offset)}
          fill={SHADOW_NAVY}
          opacity={0.04}
        />
      ))}
      <path d={shape.figure.d} transform={shapeTransform(shape, 0)} fill={faceColour} />
      <path d={shape.figure.d} transform={shapeTransform(shape, 0)} fill={face} />
    </g>
  );
}
