import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { getImageProps } from 'next/dist/shared/lib/image-external';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { EventCard } from '@/components/page/events/all-events/EventCard';
import { EventImage } from '@/components/page/events/EventImage/EventImage';
import { MemberDetailHeader } from '@/components/page/member-details/MemberDetailHeader/MemberDetailHeader';
import { ViewerRow } from '@/components/page/team-details/TeamViewers/ViewerRow';
import { MemberCardBase } from '@/components/page/team-details/TeamMembers/components/MemberCardBase/MemberCardBase';
import { allEventsItem } from '@/services/events/all-events.fixtures';
import { smallPhotoCopy } from '@/utils/small-photo';

const PHOTO = 'https://pl-directory-images-prod.s3.us-west-1.amazonaws.com/a b+1.webp';
const copy = smallPhotoCopy(PHOTO)!;

/** The picture that the browser has for the <img>: its state, its own size, and the width of its box on the page. */
const settle = (picture: {
  complete: boolean;
  naturalWidth: number;
  naturalHeight: number;
  /** 0, as in a box that is not laid out, when left out. */
  clientWidth?: number;
}) => {
  const { clientWidth = 0, ...own } = picture;
  const spies = (Object.keys(own) as (keyof typeof own)[]).map((key) =>
    jest.spyOn(HTMLImageElement.prototype, key, 'get').mockReturnValue(own[key] as never),
  );
  spies.push(jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(clientWidth) as never);
  return () => spies.forEach((spy) => spy.mockRestore());
};
const onScreen = (density: number) =>
  Object.defineProperty(window, 'devicePixelRatio', { value: density, configurable: true });

// The header's name has a tooltip that measures itself.
global.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never;

describe('LAB-3835: small photos load a resized copy', () => {
  afterEach(() => onScreen(1));

  it('asks for the very address that the 72px cards already ask for on 2x screens, so the copy is shared', () => {
    const { props } = getImageProps({ src: PHOTO, alt: '', width: 72, height: 72 });
    expect(props.srcSet!.split(', ')).toContain(`${copy} 2x`);
  });

  it.each([
    ['a square photo in the largest box', 256, 256, 80, 3, false],
    ['a very wide logo that lost its rows', 256, 64, 32, 3, true],
    ['the same logo where the rows are enough', 256, 64, 32, 2, false],
    ['a small original, which has no more to give', 100, 40, 80, 3, false],
  ])(
    '%s: loads the original only when the copy is too small',
    (_, naturalWidth, naturalHeight, size, density, original) => {
      onScreen(density);
      render(<SmallPhoto src={PHOTO} size={size} alt="logo" />);
      const restore = settle({ complete: false, naturalWidth, naturalHeight });
      fireEvent.load(screen.getByRole('img'));
      restore();
      expect(screen.getByRole('img')).toHaveAttribute('src', original ? PHOTO : copy);
    },
  );

  it.each([
    ['the 64px box of a phone', 64, 3, copy],
    ['the 112px box of a desktop', 112, 2, copy],
    ['the 112px box on a 3x screen, which needs more', 112, 3, PHOTO],
    ['a box that is not laid out, where only `size` is known', 0, 3, PHOTO],
  ])('measures %s, not only the widest one', (_, clientWidth, density, address) => {
    onScreen(density);
    const restoreLoad = settle({ complete: false, naturalWidth: 256, naturalHeight: 256, clientWidth });
    const first = render(<SmallPhoto src={PHOTO} size={112} alt="logo" />);
    fireEvent.load(screen.getByRole('img'));
    restoreLoad();
    expect(screen.getByRole('img')).toHaveAttribute('src', address);
    first.unmount();

    // The same for a copy that was there before React.
    const restore = settle({ complete: true, naturalWidth: 256, naturalHeight: 256, clientWidth });
    render(<SmallPhoto src={PHOTO} size={112} alt="logo" />);
    restore();
    expect(screen.getByRole('img')).toHaveAttribute('src', address);
  });

  it('tells the caller about each load', () => {
    const onLoad = jest.fn();
    render(<SmallPhoto src={PHOTO} size={40} alt="logo" onLoad={onLoad} />);
    fireEvent.load(screen.getByRole('img'));
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another host', 'https://example.com/a.png'],
    ['an SVG', 'https://plabs-assets.s3.us-west-1.amazonaws.com/logo/a.svg'],
    ['a generated avatar', 'data:image/svg+xml;utf8,x'],
    ['our own icon', '/icons/team-default-profile.svg'],
    ['a broken address', 'https://'],
  ])('leaves %s as it is', (_, url) => {
    expect(smallPhotoCopy(url)).toBeNull();
    render(<SmallPhoto src={url} size={40} alt="logo" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', url);
  });

  it('does not fail on an address that is not a string', () => {
    expect(smallPhotoCopy({} as unknown as string)).toBeNull();
  });

  it('tries the original when the copy fails, and the caller’s fallback only after that', () => {
    const onError = jest.fn();
    render(<SmallPhoto src={PHOTO} size={40} alt="logo" onError={onError} />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', copy);

    fireEvent.error(img);
    expect(img).toHaveAttribute('src', PHOTO);
    expect(onError).not.toHaveBeenCalled();

    fireEvent.error(img);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['failed', 0, 0],
    ['turned out too small', 256, 20],
  ])('notices a copy that %s before React was there', (_, naturalWidth, naturalHeight) => {
    const restore = settle({ complete: true, naturalWidth, naturalHeight });
    render(<SmallPhoto src={PHOTO} size={40} alt="logo" />);
    restore();
    expect(screen.getByRole('img')).toHaveAttribute('src', PHOTO);
  });

  it('asks for a copy again when the photo changes after a failure', () => {
    const { rerender } = render(<SmallPhoto src={PHOTO} size={40} alt="logo" />);
    fireEvent.error(screen.getByRole('img'));
    const next = PHOTO.replace('+1', '+2');
    rerender(<SmallPhoto src={next} size={40} alt="logo" />);
    expect(screen.getByRole('img').getAttribute('src')).toContain(encodeURIComponent(next));
  });

  describe('in the pages', () => {
    const address = (container: HTMLElement) => container.querySelector('img')!.getAttribute('src');

    it('a viewer of the team page', () => {
      const viewer = {
        memberUid: 'm1',
        name: 'Ada',
        imageUrl: PHOTO,
        views: 1,
        lastViewedAt: new Date().toISOString(),
      };
      const { container } = render(<ViewerRow viewer={viewer as never} onClick={jest.fn()} />);
      expect(address(container)).toBe(copy);
      expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy');
    });

    it('an event picture only where the slot is small', () => {
      const small = render(<EventImage src={PHOTO} size={112} />);
      expect(address(small.container)).toBe(copy);
      const large = render(<EventImage src={PHOTO} />);
      expect(address(large.container)).toBe(PHOTO);
    });

    /** Whether the picture still shows its copy after a copy of this height loaded in a box of this width on a 2x screen. */
    const keepsCopy = (img: HTMLElement, clientWidth: number, naturalHeight: number) => {
      onScreen(2);
      const restore = settle({ complete: false, naturalWidth: 256, naturalHeight, clientWidth });
      fireEvent.load(img);
      restore();
      return img.getAttribute('src') === copy;
    };

    it.each([
      [230, true],
      [220, false],
    ])('the picture of an event card, 112px wide: a copy with %i rows is enough = %s', (rows, enough) => {
      const { container } = render(
        <EventCard
          item={allEventsItem({ picture: PHOTO })}
          day="2030-12-03"
          going={false}
          live={false}
          highlighted={false}
          onOpen={jest.fn()}
          onPrepare={jest.fn()}
        />,
      );
      const img = container.querySelector<HTMLElement>('img.thumb')!;
      expect(img).toHaveAttribute('src', copy);
      expect(keepsCopy(img, 112, rows)).toBe(enough);
    });

    it.each([
      [170, true],
      [150, false],
    ])('the photo at the top of a member page, 80px wide: a copy with %i rows is enough = %s', (rows, enough) => {
      const member = { id: 'm1', name: 'Ada', profile: PHOTO, teams: [], skills: [] };
      render(
        <MemberDetailHeader
          member={member as never}
          userInfo={{} as never}
          isLoggedIn={false}
          onEdit={jest.fn()}
          offerBooking={false}
        />,
      );
      const img = screen.getByAltText('project image');
      expect(img).toHaveAttribute('src', copy);
      expect(keepsCopy(img, 80, rows)).toBe(enough);
    });

    it('a member card ends on the generated avatar when the copy and the original both fail', () => {
      const member = { id: 'm1', name: 'Ada', profile: PHOTO, teams: [], skills: [] };
      const { container } = render(
        <MemberCardBase member={member as never} team={undefined as never} {...({} as any)} />,
      );
      const img = container.querySelector('img')!;
      fireEvent.error(img);
      fireEvent.error(img);
      expect(address(container)).not.toContain('amazonaws');
    });
  });
});
