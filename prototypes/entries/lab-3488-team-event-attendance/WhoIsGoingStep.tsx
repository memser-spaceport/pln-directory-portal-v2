'use client';

import clsx from 'clsx';
import { useId, useState } from 'react';

import { Button } from '@/components/common/Button';
import { Checkbox } from '@/components/common/Checkbox';
import { CloseIcon } from '@/components/core/UpdatesPanel/IrlGatheringModal/icons';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';
import home from '@/components/page/home/HomeV2/HomeV2.module.scss';
import ms from '@/components/page/team-details/TeamMembers/components/TeamMembersAdd/components/MemberMultiSelect/MemberMultiSelect.module.scss';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { eventRangeText } from '@/services/events/event-labels/eventRangeText';
import { eventTile } from '@/services/events/event-labels/eventTile';

import { hasChanges, SAVE_ERROR_TEXT } from './attendance';
import type { MockEvent, MockPerson } from './mocks';
import s from './Lab3488.module.scss';

export interface WhoIsGoingStepProps {
  teamName: string;
  event: MockEvent;
  members: MockPerson[];
  /** The team's members on the event now. Pre-checked; unchecking one removes them on Save. */
  going: readonly string[];
  /** Pre-checked on top of `going` (the submitter, after a submit). Not saved until the press. */
  suggested?: readonly string[];
  /** The viewer's uid, to label their row "(you)". */
  viewerUid?: string;
  /** Left button: "Back" to the picker, "Cancel", or "Skip" after a submit. */
  secondaryLabel: string;
  primaryLabel: string;
  onSecondary: () => void;
  onClose: () => void;
  /** Resolves on success; rejects on a failed save, and the step keeps the selection. */
  onSave: (nextGoing: string[]) => Promise<void>;
}

/** The city of a "City, Country" location. */
const cityOf = (location: string) => location.split(',')[0].trim();

/**
 * "Who from <team> is going?" (LAB-3511 R3/R4, LAB-3512 R3): one list of the team's members with a box each. Adding
 * and removing are one object (lesson 20): a checked box is going, so unchecking a member removes them. The rows are
 * MemberMultiSelect's option rows (checkbox, avatar, name), the product's own "pick team members" control (lesson 2),
 * drawn in place instead of in its dropdown, because a dropdown in this modal gets clipped and LAB-3512 asks for no
 * search step. The chrome is the gathering modal's, as the Add event picker draws it.
 */
export function WhoIsGoingStep(props: WhoIsGoingStepProps) {
  const { teamName, event, members, going, suggested = [], viewerUid } = props;
  const { secondaryLabel, primaryLabel, onSecondary, onClose, onSave } = props;

  const titleId = useId();
  const [checked, setChecked] = useState<string[]>(() => Array.from(new Set([...going, ...suggested])));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const toggle = (uid: string) => {
    setFailed(false);
    setChecked((prev) => (prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]));
  };

  const changed = hasChanges(going, checked);
  const range = eventRangeText(event);
  const tile = eventTile(event.startDate, event.timezone);

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      await onSave(checked);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={m.modal} role="dialog" aria-labelledby={titleId}>
      <div className={m.header}>
        <div className={m.headerContent}>
          <div className={m.headerText}>
            <h2 id={titleId} className={m.title}>
              Who from {teamName} is going?
            </h2>
          </div>
        </div>
        <button className={m.closeButton} onClick={onClose} aria-label="Close" type="button" disabled={saving}>
          <CloseIcon />
        </button>
      </div>

      <div className={s.stepBody}>
        <div className={clsx(home.roleRow, home.jobRow, home.eventRow, s.eventSummary)}>
          <span className={home.dateTile} aria-hidden>
            <span className={home.dateMonth}>{tile.month}</span>
            <span className={home.dateDay}>{tile.day}</span>
          </span>
          <span className={home.jobText}>
            <span className={clsx(home.roleTitle, home.jobTitle)}>{event.name}</span>
            <span className={home.roleLocation}>{[range, cityOf(event.location)].filter(Boolean).join(' · ')}</span>
          </span>
        </div>

        <ul className={s.memberList} aria-label={`Members of ${teamName}`}>
          {members.map((member) => {
            const isChecked = checked.includes(member.uid);
            return (
              <li key={member.uid}>
                {/* As in MemberMultiSelect: the whole row toggles; the box itself stops the row's second toggle. */}
                <div className={clsx(ms.optionRow, s.memberRow)} onClick={() => !saving && toggle(member.uid)}>
                  <span onClick={(e) => e.stopPropagation()} className={s.boxSlot}>
                    <Checkbox
                      checked={isChecked}
                      disabled={saving}
                      onChange={() => toggle(member.uid)}
                      classes={{ root: ms.checkbox }}
                      aria-label={member.uid === viewerUid ? `${member.name} (you)` : member.name}
                    />
                  </span>
                  <img src={member.image || getDefaultAvatar(member.name)} alt="" className={ms.optionAvatar} />
                  <span className={ms.optionLabel}>
                    {member.name}
                    {member.uid === viewerUid && <span className={s.you}> (you)</span>}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {failed && (
        <p className={s.saveError} role="alert">
          {SAVE_ERROR_TEXT}
        </p>
      )}

      <div className={clsx(m.footer, s.stepFooter)}>
        <Button
          type="button"
          style="border"
          variant="neutral"
          size="m"
          className={s.footerButton}
          disabled={saving}
          onClick={onSecondary}
        >
          {secondaryLabel}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="m"
          className={s.footerButton}
          disabled={saving || !changed}
          onClick={save}
        >
          {saving ? 'Saving…' : primaryLabel}
        </Button>
      </div>
    </div>
  );
}
