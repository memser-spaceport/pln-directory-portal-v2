'use client';

import { useCallback, useState, type ComponentProps } from 'react';

import { isCopyTooSmall, smallPhotoCopy } from '@/utils/small-photo';

interface Props extends Omit<ComponentProps<'img'>, 'src' | 'srcSet' | 'sizes' | 'ref'> {
  src: string;
  /** The widest box the photo is drawn in at any screen width, in CSS pixels. The box itself comes from the styles. */
  size: number;
}

/**
 * A small photo or logo: a plain `<img>` that loads a resized copy instead of the full-size file (LAB-3835).
 *
 * The original file is loaded instead when the copy fails, and when the copy has too few pixels for the box (a very wide
 * logo). Some logos named .png are SVG files, which the image endpoint refuses and browsers draw. `onError` runs only when
 * the original fails too.
 *
 * Not for a photo that opens large, a download, or an address that other sites read: give those the original.
 */
export function SmallPhoto(props: Props) {
  // A new photo is a new element: it starts again from its copy, and never reads the state of the old picture.
  return <Photo key={props.src} {...props} />;
}

function Photo({ src, size, onError, onLoad, ...rest }: Props) {
  const [useOriginal, setUseOriginal] = useState(false);
  const copy = useOriginal ? null : smallPhotoCopy(src);
  const isCopy = copy !== null;

  // The server HTML has the <img>, so a copy can settle before React listens, and then onLoad and onError never run.
  const readSettled = useCallback(
    (img: HTMLImageElement | null) => {
      if (isCopy && img?.complete && (img.naturalWidth === 0 || isCopyTooSmall(img, size))) setUseOriginal(true);
    },
    [isCopy, size],
  );

  return (
    <img
      ref={readSettled}
      {...rest}
      src={copy ?? src}
      onLoad={(event) => {
        if (isCopy && isCopyTooSmall(event.currentTarget, size)) setUseOriginal(true);
        onLoad?.(event);
      }}
      onError={isCopy ? () => setUseOriginal(true) : onError}
    />
  );
}
