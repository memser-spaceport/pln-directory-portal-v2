import clsx from 'clsx';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { GlobeIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { EventImage } from '@/components/page/events/EventImage/EventImage';
import { FocusTags } from '@/components/page/events/focus-areas/FocusTags';
import { GoingPill, WENT_LABEL } from '@/components/page/events/GoingPill/GoingPill';
import { prefetchIntent } from '@/components/page/events/prefetchIntent';
import { dayOfSpan, startLabel } from '@/services/events/all-events.filters';
import { ACCESS_COPY, eventPlace } from '@/services/events/event-facts';
import type { AllEventsItem } from '@/services/events/all-events.types';

import { GoingFaces } from './GoingFaces';
import { AccessIcon, PinIcon } from './icons';
import { LivePill } from './LivePill';
import s from './AllEventsPage.module.scss';

/** What a card needs to open the drawer: the press, and the hover / focus that preloads it. */
export interface EventPress {
  onOpen: () => void;
  onPrepare: () => void;
}

/** Where, with the mode folded in: "Online", "<place> · also online", else the place. Null with neither. */
export const placeText = (item: AllEventsItem): string | null =>
  eventPlace(item.mode, item.place ?? item.city)?.text ?? null;

function Place({ item }: { item: AllEventsItem }) {
  const text = placeText(item);
  if (!text) return null;
  return (
    <>
      {item.mode === 'Virtual' ? <GlobeIcon width={14} height={14} className={s.pin} /> : <PinIcon />}
      {text}
    </>
  );
}

/**
 * Who hosts: up to two faces, then "By <hosts>". A face is the matched member's photo or team's logo, as in the
 * drawer (LAB-3684), then the event's host logo for the first host, then a generated mark. No links: the whole card
 * is a button that opens the drawer, which links the hosts (LAB-3639).
 */
function Hosts({ item }: { item: AllEventsItem }) {
  const names = item.hosts.map((host) => host.name);
  const text = `By ${names.join(' & ')}`;
  return (
    <>
      <span className={s.hostFaces} aria-hidden>
        {item.hosts.slice(0, 2).map((host, index) => (
          <SmallPhoto
            size={16}
            key={host.name}
            className={
              host.match?.kind === 'team' || (!host.match && index === 0 && item.hostLogo) ? s.hostLogo : undefined
            }
            src={host.match?.image || (index === 0 ? item.hostLogo : null) || getDefaultAvatar(host.name)}
            alt=""
            width={16}
            height={16}
            loading="lazy"
          />
        ))}
      </span>
      {text}
    </>
  );
}

/**
 * The Going pill, the faces and count when the event shows attendance, then how you get in when it isn't the usual
 * RSVP: a glyph and a word in the meta ink, not a badge (prototype, 2026-11-17). On Past (LAB-3418) the pill reads "Went", the count "N went",
 * and how you got in no longer matters.
 */
function EventFoot({
  item,
  going,
  past = false,
  onOpenPeople,
}: {
  item: AllEventsItem;
  going: boolean;
  past?: boolean;
  onOpenPeople?: () => void;
}) {
  const count = item.goingCount ?? 0;
  const access = !past && item.access && item.access !== 'FREE w/ RSVP' ? item.access : null;
  if (!going && count === 0 && !access) return null;
  return (
    <span className={s.cardFoot}>
      {going && <GoingPill label={past ? WENT_LABEL : undefined} />}
      <GoingFaces item={item} past={past} onOpenPeople={onOpenPeople} />
      {access && (
        <span className={s.cardAccess}>
          {count > 0 && <span aria-hidden>·</span>}
          <AccessIcon inviteOnly={access === 'INVITE ONLY'} />
          {ACCESS_COPY[access].main}
        </span>
      )}
    </span>
  );
}

/**
 * A List row (Luma's events list): when, title, focus tags (LAB-3540), host, place, foot, and the picture on the right.
 * Without a picture it shows the generated cover.
 */
export function EventCard({
  item,
  day,
  going,
  past = false,
  live,
  highlighted,
  onOpen,
  onPrepare,
  onOpenPeople,
}: {
  item: AllEventsItem;
  day: string;
  /** The viewer is going; on Past, they went. */
  going: boolean;
  past?: boolean;
  live: boolean;
  highlighted: boolean;
  /** On Past: the faces and "N went" open who went (P1). */
  onOpenPeople?: () => void;
} & EventPress) {
  const when = [startLabel(item), dayOfSpan(item, day)].filter(Boolean).join(' · ') || 'All day';
  return (
    <button
      type="button"
      data-event-uid={item.uid}
      className={clsx(s.card, past && s.cardPast, highlighted && s.highlight)}
      onClick={onOpen}
      {...prefetchIntent(onPrepare)}
    >
      <span className={s.cardBody}>
        <span className={s.cardWhen}>
          {live && <LivePill />}
          {when}
        </span>
        <span className={s.cardTitle}>{item.name}</span>
        <FocusTags codes={item.focusAreas} className={s.cardTags} />
        {item.hosts.length > 0 && (
          <span className={s.cardMeta}>
            <Hosts item={item} />
          </span>
        )}
        {placeText(item) && (
          <span className={s.cardMeta}>
            <Place item={item} />
          </span>
        )}
        <EventFoot item={item} going={going} past={past} onOpenPeople={onOpenPeople} />
      </span>
      <EventImage src={item.picture} className={s.thumb} size={112} cover={item} />
    </button>
  );
}
