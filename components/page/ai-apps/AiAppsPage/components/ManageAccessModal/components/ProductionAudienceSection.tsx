'use client';

import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/common/Button/Button';
import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import {
  AiAppAudienceMemberView,
  fetchAiAppAudience,
  fetchAiAppAudienceOptions,
  saveAiAppAudience,
  searchAiAppAudienceMembers,
} from '@/services/ai-apps/ai-apps.service';

import s from '../ManageAccessModal.module.scss';

type Person = { uid: string; name: string; image: string | null };

function sameSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const values = new Set(a);
  return b.every((value) => values.has(value));
}

/** Production policies, permissions, and named members. Its Save does not change the private list. */
export function ProductionAudienceSection({ appUid }: { appUid: string }) {
  const [policyCodes, setPolicyCodes] = useState<string[] | null>(null);
  const [permissionCodes, setPermissionCodes] = useState<string[]>([]);
  const [members, setMembers] = useState<Person[]>([]);
  const [saved, setSaved] = useState<{ policies: string[]; permissions: string[]; members: Person[] } | null>(null);
  const [policies, setPolicies] = useState<Array<{ code: string; name: string }>>([]);
  const [permissions, setPermissions] = useState<Array<{ code: string; description: string | null }>>([]);
  const [filter, setFilter] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [memberHits, setMemberHits] = useState<AiAppAudienceMemberView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAiAppAudience(appUid), fetchAiAppAudienceOptions(appUid)]).then(([audience, options]) => {
      if (cancelled) return;
      if (audience.error || !audience.data || options.error || !options.data) {
        setError(audience.error ?? options.error ?? 'Could not load the audience.');
        return;
      }
      const people = audience.data.members.map((member) => ({
        uid: member.uid,
        name: member.name,
        image: member.image ?? null,
      }));
      setPolicyCodes(audience.data.policyCodes);
      setPermissionCodes(audience.data.permissionCodes);
      setMembers(people);
      setSaved({ policies: audience.data.policyCodes, permissions: audience.data.permissionCodes, members: people });
      setPolicies(options.data.policies);
      setPermissions(options.data.permissions);
    });
    return () => {
      cancelled = true;
    };
  }, [appUid]);

  useEffect(() => {
    const term = memberQuery.trim();
    if (term.length < 1) {
      setMemberHits([]);
      return;
    }
    const handle = setTimeout(() => {
      searchAiAppAudienceMembers(appUid, term).then((result) => {
        setMemberHits(result.data ?? []);
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [appUid, memberQuery]);

  const needle = filter.trim().toLowerCase();
  const visiblePolicies = useMemo(
    () => policies.filter((policy) => !needle || `${policy.name} ${policy.code}`.toLowerCase().includes(needle)),
    [policies, needle],
  );
  const visiblePermissions = useMemo(
    () =>
      permissions.filter(
        (permission) => !needle || `${permission.description ?? ''} ${permission.code}`.toLowerCase().includes(needle),
      ),
    [permissions, needle],
  );

  const isDirty =
    !!saved &&
    policyCodes !== null &&
    (!sameSet(policyCodes, saved.policies) ||
      !sameSet(permissionCodes, saved.permissions) ||
      !sameSet(
        members.map((member) => member.uid),
        saved.members.map((member) => member.uid),
      ));

  const toggle = (list: string[], code: string, setList: (next: string[]) => void) => {
    setList(list.includes(code) ? list.filter((item) => item !== code) : [...list, code]);
  };

  const handleSave = async () => {
    if (!policyCodes) return;
    setIsSaving(true);
    setError(null);
    const result = await saveAiAppAudience(appUid, {
      policyCodes,
      permissionCodes,
      memberUids: members.map((member) => member.uid),
    });
    setIsSaving(false);
    if (result.error || !result.data) {
      setError(result.error ?? 'Could not save the audience.');
      return;
    }
    const people = result.data.members.map((member) => ({
      uid: member.uid,
      name: member.name,
      image: member.image ?? null,
    }));
    setPolicyCodes(result.data.policyCodes);
    setPermissionCodes(result.data.permissionCodes);
    setMembers(people);
    setSaved({ policies: result.data.policyCodes, permissions: result.data.permissionCodes, members: people });
  };

  if (policyCodes === null && !error) {
    return (
      <section className={s.section}>
        <p className={s.state}>Loading audience…</p>
      </section>
    );
  }

  return (
    <section className={s.section} aria-label="Production audience">
      <span className={s.label}>Who can open the production app</span>
      <p className={s.helpText}>Policies, permissions, and named members. This does not change the private list.</p>
      <input
        className={s.filter}
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        placeholder="Filter policies and permissions"
        aria-label="Filter policies and permissions"
      />
      <span className={s.label}>Policies</span>
      <ul className={s.checklist}>
        {visiblePolicies.map((policy) => (
          <li key={policy.code}>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={policyCodes?.includes(policy.code) ?? false}
                onChange={() => toggle(policyCodes ?? [], policy.code, setPolicyCodes)}
                disabled={isSaving}
              />
              <span>
                {policy.name} ({policy.code})
              </span>
            </label>
          </li>
        ))}
      </ul>
      <span className={s.label}>Permissions</span>
      <ul className={s.checklist}>
        {visiblePermissions.map((permission) => (
          <li key={permission.code}>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={permissionCodes.includes(permission.code)}
                onChange={() => toggle(permissionCodes, permission.code, setPermissionCodes)}
                disabled={isSaving}
              />
              <span>
                {permission.description || permission.code} ({permission.code})
              </span>
            </label>
          </li>
        ))}
      </ul>
      <span className={s.label}>Named members</span>
      <input
        className={s.filter}
        value={memberQuery}
        onChange={(event) => setMemberQuery(event.target.value)}
        placeholder="Search approved members"
        aria-label="Search approved members"
      />
      {memberHits.length > 0 && (
        <ul className={s.people}>
          {memberHits.map((hit) => (
            <li key={hit.uid} className={s.person}>
              <span className={s.personName}>{hit.name}</span>
              <button
                type="button"
                className={s.removeBtn}
                disabled={isSaving || members.some((member) => member.uid === hit.uid)}
                onClick={() => {
                  setMembers((current) =>
                    current.some((member) => member.uid === hit.uid)
                      ? current
                      : [...current, { uid: hit.uid, name: hit.name, image: hit.image ?? null }],
                  );
                  setMemberQuery('');
                  setMemberHits([]);
                }}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul className={s.people}>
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
              aria-label={`Remove ${member.name} from the audience`}
              disabled={isSaving}
              onClick={() => setMembers((current) => current.filter((item) => item.uid !== member.uid))}
            >
              <CloseIcon width={16} height={16} />
            </button>
          </li>
        ))}
      </ul>
      {error && <p className={s.errorText}>{error}</p>}
      <div className={s.sectionActions}>
        <Button style="fill" variant="primary" size="s" onClick={handleSave} disabled={!isDirty || isSaving}>
          {isSaving ? 'Saving…' : 'Save audience'}
        </Button>
      </div>
    </section>
  );
}
