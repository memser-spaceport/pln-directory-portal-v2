'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';

import { useAiAppsAnalytics } from '@/analytics/ai-apps.analytics';
import { Modal } from '@/components/common/Modal/Modal';
import { Button } from '@/components/common/Button/Button';
import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import {
  AiApp,
  AiAppAccessMode,
  AiAppAccessCandidate,
  AiAppOwnerView,
  AiAppTargetEnvironment,
  aiAppTarget,
  getAiAppOwners,
} from '@/services/ai-apps/ai-apps.service';
import { useAiAppAccess } from '@/services/ai-apps/hooks/useAiAppAccess';
import { useSaveAiAppAccess } from '@/services/ai-apps/hooks/useSaveAiAppAccess';

import { EnvironmentSwitch } from '../EnvironmentSwitch/EnvironmentSwitch';
import { AiAppMemberSearch } from './components/AiAppMemberSearch';
import { AppAdminsSection } from './components/AppAdminsSection';
import { OwnersSection } from './components/OwnersSection';
import { ProductionAudienceSection } from './components/ProductionAudienceSection';
import { TestingUsersSection } from './components/TestingUsersSection';
import { GlobeIcon, LockIcon } from './icons';

import s from './ManageAccessModal.module.scss';

type Person = { uid: string; name: string; image: string | null };

interface Props {
  app: AiApp;
  onClose: () => void;
  /**
   * Opens Deployment settings to redeploy. Offered after saving Private on an
   * app whose running sidecar predates per-app access (its direct link stays
   * open to PL Infra members until the next deploy).
   */
  onRedeploy?: () => void;
}

const MODE_OPTIONS: Array<{ value: AiAppAccessMode; title: string; description: string; icon: ReactNode }> = [
  {
    value: 'OPEN',
    title: 'All PL Infra members',
    description: 'Anyone with AI Apps access can find and open it.',
    icon: <GlobeIcon />,
  },
  {
    value: 'PRIVATE',
    title: 'Private',
    description: 'Only you and the people you add can find and open this app.',
    icon: <LockIcon />,
  },
];

/** Same test the backend uses before it allows testing users: the Preview target was uploaded or deployed. */
function hasPreviewEnvironment(app: AiApp): boolean {
  const preview = app.deployments?.preview;
  return !!preview && (!!preview.url || preview.hasBuild || !!preview.lastDeployedAt);
}

function sameMembers(a: Person[], b: Person[]): boolean {
  if (a.length !== b.length) return false;
  const uids = new Set(a.map((member) => member.uid));
  return b.every((member) => uids.has(member.uid));
}

/**
 * Who can find and open an app: Private (owner + a whitelist of members) or
 * all PL Infra members. Edits stay local until Save, which replaces the mode
 * and the whole list in one request. The list is kept while the app is open,
 * so switching back to Private restores it.
 */
export function ManageAccessModal({ app, onClose, onRedeploy }: Props) {
  const analytics = useAiAppsAnalytics();
  const { settings, error: loadError, isLoading } = useAiAppAccess(app.uid);
  const saveAccess = useSaveAiAppAccess(app.uid);

  const [environment, setEnvironment] = useState<AiAppTargetEnvironment>('prod');
  const [mode, setMode] = useState<AiAppAccessMode | null>(null);
  const [members, setMembers] = useState<Person[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  // After a Private save on an app still running a pre-access sidecar.
  const [needsRedeploy, setNeedsRedeploy] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAudienceMenuOpen, setIsAudienceMenuOpen] = useState(false);
  const [isRevealOpen, setIsRevealOpen] = useState(false);
  const [owners, setOwners] = useState<AiAppOwnerView[]>(() => getAiAppOwners(app));
  const [adminsEpoch, setAdminsEpoch] = useState(0);
  // `ai-apps-testing-users-opened` fires once per modal open, however often the tab is switched.
  const testingUsersTracked = useRef(false);

  useEffect(() => {
    analytics.onManageAccessOpened(app.uid);
    // Open-event only — analytics identity is stable across renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Seed the form once, from the first fresh load (adjusting state during
  // render, so the form never paints empty first).
  if (settings && mode === null) {
    setMode(settings.access);
    setMembers(settings.members.map(({ uid, name, image }) => ({ uid, name, image })));
  }

  const saved =
    environment === 'preview'
      ? (settings?.preview ??
        (settings ? { access: 'PRIVATE' as const, directLinkGateReady: false, members: [] } : null))
      : settings;
  const isSaving = saveAccess.isPending;
  const isDirty = useMemo(() => {
    if (!saved || mode === null) return false;
    return mode !== saved.access || !sameMembers(members, saved.members ?? []);
  }, [saved, mode, members]);

  // Only a shipped target has a running sidecar; a never-deployed one ships the per-app gate on first deploy.
  const gateNotReady = !!saved && !saved.directLinkGateReady && !!aiAppTarget(app, environment).lastDeployedAt;

  const selectEnvironment = (next: AiAppTargetEnvironment) => {
    if (next === environment) return;
    analytics.onEnvironmentSelected({ environment: next, surface: 'access' });
    const source = next === 'preview' ? settings?.preview : settings;
    setEnvironment(next);
    setMode(source?.access ?? (next === 'preview' ? 'PRIVATE' : 'OPEN'));
    setMembers((source?.members ?? []).map(({ uid, name, image }) => ({ uid, name, image })));
    setSaveError(null);
    setNeedsRedeploy(false);
  };

  const addMember = (candidate: AiAppAccessCandidate) => {
    setMembers((current) =>
      current.some((member) => member.uid === candidate.uid)
        ? current
        : [...current, { uid: candidate.uid, name: candidate.name, image: candidate.image }],
    );
  };

  const removeMember = (uid: string) => {
    setMembers((current) => current.filter((member) => member.uid !== uid));
  };

  const handleSave = async () => {
    if (!mode) return;
    setSaveError(null);
    const result = await saveAccess.mutateAsync({
      access: mode,
      memberUids: members.map((member) => member.uid),
      environment,
    });
    if (result.error || !result.data) {
      setSaveError(result.error ?? 'Saving failed. Please try again.');
      analytics.onAccessSaveFailed(app.uid, environment);
      return;
    }
    const previousUids = new Set((saved?.members ?? []).map((member) => member.uid));
    const nextUids = new Set(members.map((member) => member.uid));
    analytics.onAccessSaved({
      appUid: app.uid,
      environment,
      from: saved?.access ?? mode,
      to: result.data.access,
      addedCount: members.filter((member) => !previousUids.has(member.uid)).length,
      removedCount: [...previousUids].filter((uid) => !nextUids.has(uid)).length,
      whitelistSize: members.length,
    });
    if (result.data.access === 'PRIVATE' && gateNotReady && onRedeploy) {
      setNeedsRedeploy(true);
      analytics.onAccessRedeployPrompted(app.uid);
      return;
    }
    onClose();
  };

  const renderBody = () => {
    if (isLoading || (settings && mode === null)) {
      return <p className={s.state}>Loading…</p>;
    }
    if (loadError || !settings || !mode) {
      return <p className={s.errorText}>{loadError ?? 'Could not load who has access. Please try again.'}</p>;
    }

    if (needsRedeploy) {
      return (
        <div className={s.notice} role="status">
          <p className={s.noticeTitle}>Saved. One more step to lock the direct link</p>
          <p className={s.noticeText}>
            {app.name} is now hidden from members you haven&apos;t added. It was deployed before private access existed,
            so its direct link stays open to PL Infra members until you redeploy it.
          </p>
        </div>
      );
    }

    return (
      <>
        <div className={s.options} role="radiogroup" aria-label="Who can access this app">
          {MODE_OPTIONS.map((option) => (
            <label key={option.value} className={clsx(s.option, { [s.optionSelected]: mode === option.value })}>
              <input
                type="radio"
                name="ai-app-access"
                className={s.radio}
                value={option.value}
                checked={mode === option.value}
                onChange={() => setMode(option.value)}
                disabled={isSaving}
              />
              <span className={s.optionIcon}>{option.icon}</span>
              <span className={s.optionText}>
                <span className={s.optionTitle}>{option.title}</span>
                <span className={s.optionDescription}>{option.description}</span>
              </span>
            </label>
          ))}
        </div>

        {mode === 'PRIVATE' ? (
          <div className={s.field}>
            <span className={s.label}>People with access</span>
            <AiAppMemberSearch
              appUid={app.uid}
              environment={environment}
              addedUids={members.map((member) => member.uid)}
              onAdd={addMember}
              disabled={isSaving}
              onDropdownChange={setIsSearchOpen}
            />
            <ul className={s.people}>
              {owners.map((owner) => (
                <li key={owner.uid} className={s.person}>
                  <img
                    className={s.avatar}
                    src={owner.image || getDefaultAvatar(owner.name)}
                    alt=""
                    width={32}
                    height={32}
                  />
                  <span className={s.personName}>{owner.name}</span>
                  <span className={s.ownerTag}>Owner</span>
                </li>
              ))}
              {members.map((member) => (
                <li key={member.uid} className={s.person}>
                  <img
                    className={s.avatar}
                    src={member.image || getDefaultAvatar(member.name)}
                    alt=""
                    width={32}
                    height={32}
                  />
                  <span className={s.personName}>{member.name}</span>
                  <button
                    type="button"
                    className={s.removeBtn}
                    onClick={() => removeMember(member.uid)}
                    disabled={isSaving}
                    aria-label={`Remove ${member.name}`}
                  >
                    <CloseIcon width={16} height={16} />
                  </button>
                </li>
              ))}
            </ul>
            {members.length === 0 && <p className={s.helpText}>Only you can see this app. Add people to share it.</p>}
            {gateNotReady && (
              <div className={s.notice}>
                <p className={s.noticeText}>
                  This app was deployed before private access existed. LabOS hides it right away, but its direct link
                  stays open to PL Infra members until you redeploy.
                </p>
              </div>
            )}
          </div>
        ) : (
          members.length > 0 && (
            <p className={s.helpText}>
              Your list of {members.length} {members.length === 1 ? 'person' : 'people'} is kept if you switch back to
              Private.
            </p>
          )
        )}

        {saveError && <p className={s.errorText}>{saveError}</p>}

        {environment === 'preview' && hasPreviewEnvironment(app) && (
          <TestingUsersSection
            appUid={app.uid}
            onShown={() => {
              if (testingUsersTracked.current) return;
              testingUsersTracked.current = true;
              analytics.onTestingUsersOpened(app.uid);
            }}
            onRevealChange={setIsRevealOpen}
          />
        )}
      </>
    );
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      className={s.modal}
      closeOnBackdropClick={false}
      closeOnEscape={!isSearchOpen && !isRevealOpen && !isAudienceMenuOpen}
    >
      <div className={s.content}>
        <div className={s.header}>
          <h2 className={s.title}>Manage access</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            <CloseIcon width={20} height={20} />
          </button>
        </div>

        <div className={s.body}>
          <EnvironmentSwitch
            label="Access environment"
            value={environment}
            disabled={isSaving}
            onChange={selectEnvironment}
          />
          {environment === 'preview' && (
            <p className={s.helpText}>Preview starts private. Only you can open it until you change this.</p>
          )}
          {renderBody()}
          {environment === 'prod' && (
            <ProductionAudienceSection appUid={app.uid} onMenuChange={setIsAudienceMenuOpen} />
          )}
          {app.canDelete === true && (
            <>
              <OwnersSection
                appUid={app.uid}
                owners={owners}
                onOwnersChange={(next) => {
                  setOwners(next);
                  setAdminsEpoch((value) => value + 1);
                }}
                onSelfRemoved={onClose}
              />
              <AppAdminsSection key={adminsEpoch} appUid={app.uid} ownerUids={owners.map((owner) => owner.uid)} />
            </>
          )}
        </div>

        <div className={s.footer}>
          {needsRedeploy ? (
            <>
              <Button
                style="border"
                variant="neutral"
                size="s"
                onClick={() => {
                  analytics.onAccessRedeployDismissed(app.uid);
                  onClose();
                }}
              >
                Later
              </Button>
              <Button
                style="fill"
                variant="primary"
                size="s"
                onClick={() => {
                  analytics.onAccessRedeployClicked(app.uid);
                  onRedeploy?.();
                }}
              >
                Redeploy now
              </Button>
            </>
          ) : (
            <>
              <Button style="border" variant="neutral" size="s" onClick={onClose} disabled={isSaving}>
                Cancel
              </Button>
              <Button style="fill" variant="primary" size="s" onClick={handleSave} disabled={!isDirty || isSaving}>
                {isSaving ? 'Saving…' : 'Save'}
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
