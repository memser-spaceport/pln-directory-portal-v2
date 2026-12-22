'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { useCurrentUserStore } from '@/services/auth/store';
import {
  AiAppAccessCandidate,
  AiAppOwnerView,
  addAiAppOwner,
  removeAiAppOwner,
} from '@/services/ai-apps/ai-apps.service';
import { AiAppsQueryKeys } from '@/services/ai-apps/constants';

import { AiAppMemberSearch } from './AiAppMemberSearch';

import s from '../ManageAccessModal.module.scss';

interface Props {
  appUid: string;
  owners: AiAppOwnerView[];
  onOwnersChange: (owners: AiAppOwnerView[]) => void;
  onSelfRemoved: () => void;
}

/** Add and remove owners. Shown only when the viewer can delete the app. */
export function OwnersSection({ appUid, owners, onOwnersChange, onSelfRemoved }: Props) {
  const queryClient = useQueryClient();
  const { currentUser } = useCurrentUserStore();
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const refresh = async (next: AiAppOwnerView[]) => {
    onOwnersChange(next);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [AiAppsQueryKeys.AI_APPS_LIST] }),
      queryClient.invalidateQueries({ queryKey: [AiAppsQueryKeys.AI_APP_DETAIL, appUid] }),
    ]);
  };

  const add = async (candidate: AiAppAccessCandidate) => {
    setIsBusy(true);
    setError(null);
    const result = await addAiAppOwner(appUid, candidate.uid);
    setIsBusy(false);
    if (result.error || !result.data) {
      setError(result.error ?? 'Could not add that owner.');
      return;
    }
    await refresh(result.data.owners);
  };

  const remove = async (memberUid: string) => {
    if (memberUid === currentUser?.uid && !window.confirm('Remove yourself as an owner of this app?')) {
      return;
    }
    setIsBusy(true);
    setError(null);
    const result = await removeAiAppOwner(appUid, memberUid);
    setIsBusy(false);
    if (result.error || !result.data) {
      setError(result.error ?? 'Could not remove that owner.');
      return;
    }
    await refresh(result.data.owners);
    if (memberUid === currentUser?.uid) {
      onSelfRemoved();
    }
  };

  return (
    <section className={s.section} aria-label="Owners">
      <span className={s.label}>Owners</span>
      <p className={s.helpText}>Every owner has the same rights, including delete.</p>
      <AiAppMemberSearch appUid={appUid} addedUids={owners.map((owner) => owner.uid)} onAdd={add} disabled={isBusy} />
      <ul className={s.people}>
        {owners.map((owner) => (
          <li key={owner.uid} className={s.person}>
            <img
              className={s.avatar}
              src={owner.image || getDefaultAvatar(owner.name || owner.uid)}
              alt=""
              width={32}
              height={32}
            />
            <span className={s.personName}>{owner.name || owner.uid}</span>
            <span className={s.ownerTag}>Owner</span>
            {owners.length > 1 && (
              <button
                type="button"
                className={s.removeBtn}
                aria-label={`Remove ${owner.name || 'owner'}`}
                disabled={isBusy}
                onClick={() => remove(owner.uid)}
              >
                <CloseIcon width={16} height={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {error && <p className={s.errorText}>{error}</p>}
    </section>
  );
}
