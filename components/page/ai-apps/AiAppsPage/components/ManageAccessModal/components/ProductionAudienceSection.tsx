'use client';

import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { clsx } from 'clsx';
import Select, { type StylesConfig } from 'react-select';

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

import search from './AiAppMemberSearch.module.scss';
import s from '../ManageAccessModal.module.scss';

type Person = {
  uid: string;
  name: string;
  image: string | null;
  teamName: string | null;
  role: string | null;
};

type CodeOption = { value: string; label: string };

/** Team and role on one line. Empty when the member has neither. */
export function teamRoleLine(teamName: string | null | undefined, role: string | null | undefined): string {
  return [teamName, role].filter(Boolean).join(' · ');
}

function sameSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const values = new Set(a);
  return b.every((value) => values.has(value));
}

function toPerson(member: AiAppAudienceMemberView): Person {
  return {
    uid: member.uid,
    name: member.name,
    image: member.image ?? null,
    teamName: member.teamName ?? null,
    role: member.role ?? null,
  };
}

const codeSelectStyles: StylesConfig<CodeOption, true> = {
  container: (base) => ({ ...base, width: '100%' }),
  control: (base) => ({
    ...base,
    minHeight: 42,
    borderRadius: 8,
    border: '1px solid rgba(203, 213, 225, 0.5)',
    boxShadow: 'none',
    fontSize: 14,
    '&:hover': { borderColor: '#5E718D' },
  }),
  placeholder: (base) => ({ ...base, color: '#AFBACA', fontSize: 14 }),
  option: (base, state) => ({
    ...base,
    fontSize: 14,
    fontWeight: 500,
    lineHeight: '20px',
    color: '#455468',
    background: state.isFocused ? 'rgba(27, 56, 96, 0.12)' : '#fff',
  }),
  menuPortal: (base) => ({ ...base, zIndex: 10000 }),
  menu: (base) => ({ ...base, zIndex: 10000 }),
  indicatorSeparator: () => ({ display: 'none' }),
  multiValue: (base) => ({
    ...base,
    margin: 2,
    borderRadius: 6,
    border: '1px solid rgba(27, 56, 96, 0.12)',
    background: '#fff',
  }),
  multiValueLabel: (base) => ({ ...base, fontSize: 14, color: '#455468' }),
};

function CodeMultiSelect({
  label,
  placeholder,
  options,
  value,
  onChange,
  disabled,
  onMenuChange,
}: {
  label: string;
  placeholder: string;
  options: CodeOption[];
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  onMenuChange?: (open: boolean) => void;
}) {
  const selected = options.filter((option) => value.includes(option.value));
  return (
    <div className={s.field}>
      <span className={s.label}>{label}</span>
      <Select
        isMulti
        options={options}
        value={selected}
        placeholder={placeholder}
        isDisabled={disabled}
        styles={codeSelectStyles}
        menuPortalTarget={typeof document === 'undefined' ? null : document.body}
        menuPosition="fixed"
        closeMenuOnSelect={false}
        onMenuOpen={() => onMenuChange?.(true)}
        onMenuClose={() => onMenuChange?.(false)}
        onChange={(next) => onChange(next.map((option) => option.value))}
        filterOption={(option, input) => {
          const query = input.trim().toLowerCase();
          if (!query) return true;
          return option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query);
        }}
        formatOptionLabel={(option, meta) =>
          meta.context === 'menu' ? (
            <span>
              {option.label} <span className={s.personMeta}>({option.value})</span>
            </span>
          ) : (
            option.label
          )
        }
      />
    </div>
  );
}

/** Production policies, permissions, and named members. Its Save does not change the private list. */
export function ProductionAudienceSection({
  appUid,
  onMenuChange,
}: {
  appUid: string;
  onMenuChange?: (open: boolean) => void;
}) {
  const listId = useId();
  const [policyCodes, setPolicyCodes] = useState<string[] | null>(null);
  const [permissionCodes, setPermissionCodes] = useState<string[]>([]);
  const [members, setMembers] = useState<Person[]>([]);
  const [saved, setSaved] = useState<{ policies: string[]; permissions: string[]; members: Person[] } | null>(null);
  const [policies, setPolicies] = useState<CodeOption[]>([]);
  const [permissions, setPermissions] = useState<CodeOption[]>([]);
  const [memberQuery, setMemberQuery] = useState('');
  const [memberHits, setMemberHits] = useState<AiAppAudienceMemberView[]>([]);
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [policyMenuOpen, setPolicyMenuOpen] = useState(false);
  const [permissionMenuOpen, setPermissionMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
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
      const people = audience.data.members.map(toPerson);
      setPolicyCodes(audience.data.policyCodes);
      setPermissionCodes(audience.data.permissionCodes);
      setMembers(people);
      setSaved({ policies: audience.data.policyCodes, permissions: audience.data.permissionCodes, members: people });
      setPolicies(options.data.policies.map((policy) => ({ value: policy.code, label: policy.name })));
      setPermissions(
        options.data.permissions.map((permission) => ({
          value: permission.code,
          label: permission.description || permission.code,
        })),
      );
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

  const isDirty =
    !!saved &&
    policyCodes !== null &&
    (!sameSet(policyCodes, saved.policies) ||
      !sameSet(permissionCodes, saved.permissions) ||
      !sameSet(
        members.map((member) => member.uid),
        saved.members.map((member) => member.uid),
      ));

  const addMember = (hit: AiAppAudienceMemberView) => {
    setMembers((current) => (current.some((member) => member.uid === hit.uid) ? current : [...current, toPerson(hit)]));
    setMemberQuery('');
    setMemberHits([]);
    setActiveIndex(-1);
  };

  const handleMemberKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setMemberMenuOpen(true);
      setActiveIndex((index) => (memberHits.length ? (index + 1) % memberHits.length : -1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (memberHits.length ? (index - 1 + memberHits.length) % memberHits.length : -1));
    } else if (event.key === 'Enter' && activeIndex >= 0 && memberHits[activeIndex]) {
      event.preventDefault();
      addMember(memberHits[activeIndex]);
    } else if (event.key === 'Escape') {
      setMemberMenuOpen(false);
    }
  };

  const showMemberMenu = memberMenuOpen && memberQuery.trim().length > 0;

  useEffect(() => {
    onMenuChange?.(showMemberMenu || policyMenuOpen || permissionMenuOpen);
  }, [showMemberMenu, policyMenuOpen, permissionMenuOpen, onMenuChange]);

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
    const people = result.data.members.map(toPerson);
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
      <CodeMultiSelect
        label="Policies"
        placeholder="Select policies"
        options={policies}
        value={policyCodes ?? []}
        onChange={setPolicyCodes}
        disabled={isSaving}
        onMenuChange={setPolicyMenuOpen}
      />
      <CodeMultiSelect
        label="Permissions"
        placeholder="Select permissions"
        options={permissions}
        value={permissionCodes}
        onChange={setPermissionCodes}
        disabled={isSaving}
        onMenuChange={setPermissionMenuOpen}
      />
      <div className={s.field}>
        <span className={s.label}>Named members</span>
        <input
          className={search.input}
          value={memberQuery}
          onChange={(event) => {
            setMemberQuery(event.target.value);
            setMemberMenuOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setMemberMenuOpen(true)}
          onBlur={() => setMemberMenuOpen(false)}
          onKeyDown={handleMemberKey}
          placeholder="Search approved members"
          aria-label="Search approved members"
          role="combobox"
          aria-expanded={showMemberMenu}
          aria-controls={listId}
          disabled={isSaving}
        />
        {showMemberMenu && (
          <ul id={listId} className={search.dropdown} role="listbox">
            {memberHits.length === 0 && <li className={search.state}>No members found</li>}
            {memberHits.map((hit, index) => {
              const added = members.some((member) => member.uid === hit.uid);
              const line = teamRoleLine(hit.teamName, hit.role);
              return (
                <li
                  key={hit.uid}
                  role="option"
                  aria-selected={index === activeIndex}
                  aria-disabled={added}
                  className={clsx(search.option, {
                    [search.optionActive]: index === activeIndex,
                    [search.optionDisabled]: added,
                  })}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    if (!added) addMember(hit);
                  }}
                >
                  <img
                    className={search.avatar}
                    src={hit.image || getDefaultAvatar(hit.name)}
                    alt=""
                    width={28}
                    height={28}
                  />
                  <span className={search.text}>
                    <span className={search.name}>{hit.name}</span>
                    {line && <span className={search.team}>{line}</span>}
                  </span>
                  {added && <span className={search.hint}>Added</span>}
                </li>
              );
            })}
          </ul>
        )}
        <ul className={s.people}>
          {members.map((member) => {
            const line = teamRoleLine(member.teamName, member.role);
            return (
              <li key={member.uid} className={s.person}>
                <img
                  className={s.avatar}
                  src={member.image || getDefaultAvatar(member.name)}
                  alt=""
                  width={32}
                  height={32}
                />
                <span className={s.personText}>
                  <span className={s.personName}>{member.name}</span>
                  {line && <span className={s.personMeta}>{line}</span>}
                </span>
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
            );
          })}
        </ul>
      </div>
      {error && <p className={s.errorText}>{error}</p>}
      <div className={s.sectionActions}>
        <Button style="fill" variant="primary" size="s" onClick={handleSave} disabled={!isDirty || isSaving}>
          {isSaving ? 'Saving…' : 'Save audience'}
        </Button>
      </div>
    </section>
  );
}
