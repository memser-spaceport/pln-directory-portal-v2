'use client';

import { useEffect, useState } from 'react';

import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import {
  AiAppAccessCandidate,
  AiAppAdminView,
  addAiAppAdmin,
  fetchAiAppAdmins,
  removeAiAppAdmin,
} from '@/services/ai-apps/ai-apps.service';

import { AiAppMemberSearch } from './AiAppMemberSearch';

import s from '../ManageAccessModal.module.scss';

/** Grant and revoke app admins. Only an owner and directory admins see this section. */
export function AppAdminsSection({ appUid, ownerUids = [] }: { appUid: string; ownerUids?: string[] }) {
  const [admins, setAdmins] = useState<AiAppAdminView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchAiAppAdmins(appUid).then((result) => {
      if (cancelled) return;
      if (result.error || !result.data) {
        setError(result.error ?? 'Could not load app admins.');
        return;
      }
      setAdmins(result.data.admins);
    });
    return () => {
      cancelled = true;
    };
  }, [appUid]);

  const add = async (candidate: AiAppAccessCandidate) => {
    setIsBusy(true);
    setError(null);
    const result = await addAiAppAdmin(appUid, candidate.uid);
    setIsBusy(false);
    if (result.error || !result.data) {
      setError(result.error ?? 'Could not add that admin.');
      return;
    }
    setAdmins(result.data.admins);
  };

  const remove = async (memberUid: string) => {
    setIsBusy(true);
    setError(null);
    const result = await removeAiAppAdmin(appUid, memberUid);
    setIsBusy(false);
    if (result.error || !result.data) {
      setError(result.error ?? 'Could not remove that admin.');
      return;
    }
    setAdmins(result.data.admins);
  };

  return (
    <section className={s.section} aria-label="App admins">
      <span className={s.label}>App admins</span>
      <p className={s.helpText}>They can manage access, the audience, and deploys. They cannot delete the app.</p>
      <AiAppMemberSearch
        appUid={appUid}
        addedUids={[...ownerUids, ...admins.map((admin) => admin.memberUid)]}
        onAdd={add}
        disabled={isBusy}
      />
      <ul className={s.people}>
        {admins.map((admin) => (
          <li key={admin.memberUid} className={s.person}>
            <img
              className={s.avatar}
              src={admin.image || getDefaultAvatar(admin.name || admin.memberUid)}
              alt=""
              width={32}
              height={32}
            />
            <span className={s.personName}>{admin.name || admin.email || admin.memberUid}</span>
            <button
              type="button"
              className={s.removeBtn}
              aria-label={`Remove ${admin.name || 'admin'}`}
              disabled={isBusy}
              onClick={() => remove(admin.memberUid)}
            >
              <CloseIcon width={16} height={16} />
            </button>
          </li>
        ))}
      </ul>
      {error && <p className={s.errorText}>{error}</p>}
    </section>
  );
}
