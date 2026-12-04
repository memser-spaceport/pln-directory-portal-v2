'use client';

import { useState } from 'react';

import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal/Modal';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import { toast } from '@/components/core/ToastContainer';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';
import {
  EventCardGrid,
  EventCardsPanel,
  EventGroupLabel,
  PastEventCard,
  UpcomingEventCard,
} from '@/components/page/events/EventCards';

import { EventPicker } from './EventPicker';
import { MOCK_EVENTS, MOCK_PAST_EVENTS, MOCK_SELF } from './mocks';
import s from './Lab3488.module.scss';

/**
 * COPY-SIMPLIFY of production's own-profile Events section
 * (components/page/member-details/MemberEventsSection/OwnerMemberEventsSection.tsx + MemberEventsSection.tsx). Kept:
 * "Events", "You're going to", the cards and "Add event" in the header. Dropped: the drawer, the ⋯ menu, the
 * write-permission hook and the empty state (all unchanged in production).
 *
 * Changed for LAB-3512 (own profile): the Add event picker ends with "Can't find your event? Submit event". It is
 * the place the question "my event is not listed" comes up (test 3), so the member profile gets no new header button.
 */
export function OwnProfileEvents({
  going,
  onSubmitEvent,
}: {
  going: Record<string, string[]>;
  onSubmitEvent: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const upcoming = MOCK_EVENTS.filter((event) => (going[event.uid] ?? []).includes(MOCK_SELF.uid));
  const ownedUids = new Set(upcoming.map((event) => event.uid));

  return (
    <DetailsSection>
      <DetailsSectionHeader title="Events">
        <Button style="link" variant="primary" underline={false} onClick={() => setPickerOpen(true)}>
          Add event
        </Button>
      </DetailsSectionHeader>

      <EventCardsPanel withLabels>
        {upcoming.length > 0 && <EventGroupLabel>You&apos;re going to</EventGroupLabel>}
        {upcoming.length > 0 && (
          <EventCardGrid label="You're going to" columns={1}>
            {upcoming.map((event) => (
              <UpcomingEventCard
                key={event.uid}
                name={event.name}
                startDate={event.startDate}
                endDate={event.endDate}
                timezone={event.timezone}
                city={event.location.split(',')[0]}
                roles={event.roles}
                faces={[MOCK_SELF]}
                countLabel={`${event.othersGoing + 1} going`}
                onOpen={() => toast.info('Prototype: the event drawer opens here, unchanged.')}
              />
            ))}
          </EventCardGrid>
        )}
        <EventGroupLabel after={upcoming.length > 0}>Past events</EventGroupLabel>
        <EventCardGrid label="Past events" columns={1}>
          {MOCK_PAST_EVENTS.slice(0, 1).map((event) => (
            <PastEventCard
              key={event.uid}
              name={event.name}
              startDate={event.startDate}
              timezone={event.timezone}
              city={event.city}
              roles={event.roles}
            />
          ))}
        </EventCardGrid>
      </EventCardsPanel>

      <Modal isOpen={pickerOpen} onClose={() => setPickerOpen(false)} overlayClassname={m.modalOverlay}>
        {pickerOpen && (
          <EventPicker
            title="Add an event you're going to"
            events={MOCK_EVENTS}
            excludeUids={ownedUids}
            allAddedText="You're already going to every upcoming event we know of."
            onClose={() => setPickerOpen(false)}
            onPick={() => {
              setPickerOpen(false);
              toast.info('Prototype: the event drawer opens here, unchanged.');
            }}
            footer={
              <>
                <span className={s.pickerFooterText}>Can&apos;t find your event?</span>
                <Button
                  style="link"
                  variant="primary"
                  underline={false}
                  onClick={() => {
                    setPickerOpen(false);
                    onSubmitEvent();
                  }}
                >
                  Submit event
                </Button>
              </>
            }
          />
        )}
      </Modal>
    </DetailsSection>
  );
}
