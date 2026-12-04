'use client';

import { useState } from 'react';

import { Modal } from '@/components/common/Modal/Modal';
import {
  DetailsSection,
  DetailsSectionGreyContentContainer,
  DetailsSectionHeader,
  HeaderActionBtn,
} from '@/components/common/profile/DetailsSection';
import { toast } from '@/components/core/ToastContainer';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';
import {
  EventCardGrid,
  EventCardsPanel,
  EventGroupLabel,
  GoingMark,
  PastEventCard,
  UpcomingEventCard,
} from '@/components/page/events/EventCards';
import owner from '@/components/page/member-details/MemberEventsSection/OwnerControls.module.scss';

import { canManageTeamEvents, personFor, savedText, type Viewer } from './attendance';
import { AttendanceMenu } from './AttendanceMenu';
import { EventPicker } from './EventPicker';
import { MOCK_EVENTS, MOCK_PAST_EVENTS, MOCK_TEAM, MOCK_TEAM_MEMBERS, type MockEvent } from './mocks';
import { WhoIsGoingStep } from './WhoIsGoingStep';
import s from './Lab3488.module.scss';

type Flow = { step: 'pick' } | { step: 'who'; event: MockEvent; from: 'picker' | 'menu' } | null;

/**
 * COPY-SIMPLIFY of production's team Events section
 * (components/page/team-details/TeamEventsSection/TeamEventsSection.tsx + TeamProfileEvents.tsx). Kept: the title
 * rules, group labels, UpcomingEventCard / PastEventCard and their props, the "N from <team>" foot, the "You're going
 * too" mark, and the rule that the section is drawn empty only when the viewer can act. Dropped: the event drawer,
 * prefetch and "Show all" (mock data only).
 *
 * Changed for LAB-3488 / LAB-3511, on production's `isTeamLeaderOrAdmin` gate:
 * - The header holds two HeaderActionBtns: "Submit event" opens the submit form (LAB-3488, the old Add event's
 *   destination), and "Add event" opens the Add event picker for an event that already exists (LAB-3511).
 * - Each upcoming card gets the owner ⋯ menu with "Manage attendance".
 */
export function TeamEventsSection({
  viewer,
  going,
  empty,
  onSave,
  onSubmitEvent,
}: {
  viewer: Viewer;
  /** Event uid → the team's member uids going. */
  going: Record<string, string[]>;
  /** Review switch: the team has no upcoming or past events. */
  empty: boolean;
  /** Resolves on success; rejects on a failed save. */
  onSave: (eventUid: string, nextGoing: string[]) => Promise<void>;
  onSubmitEvent: () => void;
}) {
  const [flow, setFlow] = useState<Flow>(null);
  const canManage = canManageTeamEvents(viewer);
  const signedIn = viewer !== 'signed-out';
  const viewerUid = personFor(viewer)?.uid;
  const teamName = MOCK_TEAM.name;

  // Upcoming is signed-in only, as in production; it lists events with at least one team member going.
  const upcoming = empty || !signedIn ? [] : MOCK_EVENTS.filter((event) => (going[event.uid] ?? []).length > 0);
  const past = empty ? [] : MOCK_PAST_EVENTS;
  const teamEventUids = new Set(upcoming.map((event) => event.uid));

  const hasUpcoming = upcoming.length > 0;
  const hasPast = past.length > 0;
  const isEmpty = !hasUpcoming && !hasPast;
  const withLabels = hasUpcoming && hasPast;
  const goingTitle = `Events ${teamName} is going to`;
  const title = withLabels || isEmpty ? 'Events' : hasUpcoming ? goingTitle : 'Past events';

  const close = () => setFlow(null);

  const save = async (event: MockEvent, next: string[]) => {
    const before = going[event.uid] ?? [];
    await onSave(event.uid, next);
    toast.success(savedText(event.name, before, next));
    close();
  };

  if (isEmpty && !canManage) {
    return <p className={s.absentNote}>Prototype note: with no events and no lead access, the section is not drawn.</p>;
  }

  return (
    <DetailsSection>
      <DetailsSectionHeader title={title}>
        {canManage && (
          <div className={s.headerActions} data-testid="team-event-actions">
            <HeaderActionBtn onClick={onSubmitEvent}>Submit event</HeaderActionBtn>
            <HeaderActionBtn onClick={() => setFlow({ step: 'pick' })}>Add event</HeaderActionBtn>
          </div>
        )}
      </DetailsSectionHeader>

      <EventCardsPanel withLabels={withLabels}>
        {isEmpty && (
          // The member profile's empty state (OwnerMemberEventsSection), without its button: the header has both.
          <DetailsSectionGreyContentContainer>
            <span className={owner.emptyText}>No events on this team&apos;s profile yet.</span>
          </DetailsSectionGreyContentContainer>
        )}
        {hasUpcoming && withLabels && <EventGroupLabel>{teamName} is going to</EventGroupLabel>}
        {hasUpcoming && (
          <EventCardGrid label={goingTitle} columns={1}>
            {upcoming.map((event) => {
              const uids = going[event.uid] ?? [];
              const faces = MOCK_TEAM_MEMBERS.filter((member) => uids.includes(member.uid));
              return (
                <UpcomingEventCard
                  key={event.uid}
                  name={event.name}
                  startDate={event.startDate}
                  endDate={event.endDate}
                  timezone={event.timezone}
                  city={event.location.split(',')[0]}
                  roles={event.roles}
                  faces={faces}
                  countLabel={`${uids.length} from ${teamName}`}
                  onOpen={() => toast.info('Prototype: the event drawer opens here, unchanged.')}
                  menu={
                    canManage ? (
                      <AttendanceMenu
                        eventName={event.name}
                        onManage={() => setFlow({ step: 'who', event, from: 'menu' })}
                      />
                    ) : undefined
                  }
                  badges={viewerUid && uids.includes(viewerUid) ? <GoingMark label="You're going too" /> : undefined}
                />
              );
            })}
          </EventCardGrid>
        )}

        {hasPast && withLabels && <EventGroupLabel after>Contributions</EventGroupLabel>}
        {hasPast && (
          <EventCardGrid label={withLabels ? 'Contributions' : title} columns={1}>
            {past.map((item) => (
              <PastEventCard
                key={item.uid}
                name={item.name}
                startDate={item.startDate}
                timezone={item.timezone}
                city={item.city}
                roles={item.roles}
              />
            ))}
          </EventCardGrid>
        )}
      </EventCardsPanel>

      <Modal isOpen={!!flow} onClose={close} overlayClassname={m.modalOverlay}>
        {flow?.step === 'pick' && (
          <EventPicker
            title={`Add an event ${teamName} is going to`}
            events={MOCK_EVENTS}
            excludeUids={teamEventUids}
            allAddedText={`${teamName} is already on every upcoming event we know of.`}
            onClose={close}
            onPick={(event) => setFlow({ step: 'who', event, from: 'picker' })}
          />
        )}
        {flow?.step === 'who' && (
          <WhoIsGoingStep
            key={flow.event.uid}
            teamName={teamName}
            event={flow.event}
            members={MOCK_TEAM_MEMBERS}
            going={going[flow.event.uid] ?? []}
            viewerUid={viewerUid}
            secondaryLabel={flow.from === 'picker' ? 'Back' : 'Cancel'}
            primaryLabel="Save"
            onSecondary={() => (flow.from === 'picker' ? setFlow({ step: 'pick' }) : close())}
            onClose={close}
            onSave={(next) => save(flow.event, next)}
          />
        )}
      </Modal>
    </DetailsSection>
  );
}
