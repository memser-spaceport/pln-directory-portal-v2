'use client';

import clsx from 'clsx';
import { useId, type ChangeEvent } from 'react';
import { useFormContext } from 'react-hook-form';

import { FormField } from '@/components/form/FormField';
import { TrashIcon } from '@/components/icons';
import { sameHostName } from '@/services/events/event-hosts';
import type {
  EventFormCoHost,
  EventFormHostLink,
  EventFormLinkRestore,
  EventFormRowLink,
  EventFormValues,
  HostSuggestion,
} from '@/services/events/event-submission.types';

import { useEventFormContext } from './EventFormContext';
import { FieldError } from './FieldError';
import { HostNameField, type HostRow } from './HostNameField';
import s from './EventForm.module.scss';
import c from './HostSection.module.scss';

/**
 * "Host (N)": the host's name and optional email, then a row of the same for every co-host. N counts them all. With
 * co-hosts, every row has the same columns: the name, the email and the slot of the remove control.
 *
 * Each name suggests directory members and teams as a person types (LAB-3655), leaving out what the other rows already
 * hold. A pick fills the name and links the row to that member or team (`hostLink`, `coHosts[i].link`); the field then
 * shows its picture. An edit of that name clears the link, so typed text is free text again, unless it ends on the
 * picked or loaded name, which brings that link back (`hostLinkRestore`, `coHosts[i].linkRestore`). Any name can still
 * be typed and sent.
 */
export function HostSection() {
  const {
    watch,
    getValues,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<EventFormValues>();
  const { busy } = useEventFormContext();
  // The ids of the name messages, so a linked name field is described by its message and its "Linked to" hint both.
  const messageId = useId();
  const hostErrorId = `${messageId}-host-name`;
  const coHostErrorId = (index: number) => `${messageId}-co-host-${index}-name`;
  const coHosts = watch('coHosts') ?? [];
  const hostName = watch('hostName') ?? '';
  const hostLink = watch('hostLink');
  // Every row, the host's first: a row's suggestions leave out what the others hold.
  const rows: HostRow[] = [{ name: hostName, link: hostLink }, ...coHosts.map(({ name, link }) => ({ name, link }))];
  const otherRows = (row: number) => rows.filter((_, at) => at !== row);

  const write = (next: EventFormCoHost[]) => setValue('coHosts', next, { shouldDirty: true });

  const update = (index: number, patch: Partial<EventFormCoHost>, field: 'name' | 'email') => {
    write(coHosts.map((row, at) => (at === index ? { ...row, ...patch } : row)));
    clearErrors(`coHosts.${index}.${field}`);
  };

  const linkOf = (suggestion: HostSuggestion): EventFormHostLink => ({
    kind: suggestion.kind,
    uid: suggestion.uid,
    image: suggestion.image,
  });

  // An edit of a row's name: free text (null), unless it ends on the name the row was picked or loaded with, which
  // brings that link back. Not when another row holds that member or team by then: one profile links one row.
  const linkAfterEdit = (
    text: string,
    restore: EventFormLinkRestore | undefined,
    others: EventFormRowLink[],
  ): EventFormRowLink => {
    if (!restore || !sameHostName(text, restore.name)) return null;
    const back = restore.link;
    return back && others.some((link) => link?.kind === back.kind && link.uid === back.uid) ? null : back;
  };

  const remove = (index: number) => {
    write(coHosts.filter((_, at) => at !== index));
    // The rows after the removed one move up, so their messages no longer point at them.
    clearErrors('coHosts');
  };

  return (
    <section className={s.section} data-section="host">
      <div className={c.header}>
        <h2 className={clsx(s.sectionTitle, s.required)}>Host ({coHosts.length + 1})</h2>
        <button
          type="button"
          className={s.textButton}
          disabled={busy}
          onClick={() => write([...coHosts, { name: '', email: '', link: null }])}
        >
          Add Co-Host
        </button>
      </div>
      <div className={c.line} data-row="host">
        <div className={s.row}>
          <HostNameField
            value={hostName}
            link={hostLink}
            describedBy={errors.hostName ? hostErrorId : undefined}
            exclude={otherRows(0)}
            listLabel="Host name suggestions"
            onPick={(suggestion) => {
              const link = linkOf(suggestion);
              setValue('hostName', suggestion.name, { shouldDirty: true });
              setValue('hostLink', link, { shouldDirty: true });
              setValue('hostLinkRestore', { name: suggestion.name, link }, { shouldDirty: true });
              clearErrors('hostName');
            }}
          >
            {(combobox, onType, picture) => (
              <FormField
                name="hostName"
                placeholder="Enter Host Name"
                aria-label="Host name"
                disabled={busy}
                icon={picture}
                errorId={hostErrorId}
                rules={{
                  onChange: (event: ChangeEvent<HTMLInputElement>) => {
                    clearErrors('hostName');
                    // Typed text is free text, unless it is the picked or loaded name again.
                    setValue(
                      'hostLink',
                      linkAfterEdit(
                        event.target.value,
                        getValues('hostLinkRestore'),
                        getValues('coHosts').map((coHost) => coHost.link),
                      ),
                      {
                        shouldDirty: true,
                      },
                    );
                    onType(event.target.value);
                  },
                }}
                {...combobox}
              />
            )}
          </HostNameField>
          <FormField
            name="hostEmail"
            placeholder="Enter Host Email"
            aria-label="Host email"
            inputMode="email"
            disabled={busy}
            rules={{ onChange: () => clearErrors('hostEmail') }}
          />
        </div>
        {/* The host row keeps the width of the remove control, so its fields line up with the co-host fields. */}
        {coHosts.length > 0 && <span className={c.slot} aria-hidden data-slot="remove" />}
      </div>
      {coHosts.length > 0 && (
        <ul className={c.rows} aria-label="Co-hosts">
          {coHosts.map((row, index) => {
            const rowErrors = errors.coHosts?.[index];
            return (
              <li key={index} className={c.line}>
                <div className={s.row}>
                  <div className={c.cell}>
                    <HostNameField
                      value={row.name}
                      link={row.link}
                      describedBy={rowErrors?.name ? coHostErrorId(index) : undefined}
                      exclude={otherRows(index + 1)}
                      listLabel={`Co-host ${index + 1} name suggestions`}
                      onPick={(suggestion) => {
                        const link = linkOf(suggestion);
                        update(
                          index,
                          { name: suggestion.name, link, linkRestore: { name: suggestion.name, link } },
                          'name',
                        );
                      }}
                    >
                      {(combobox, onType, picture) => (
                        <>
                          {picture && <span className={c.picture}>{picture}</span>}
                          <input
                            type="text"
                            className={clsx(s.input, rowErrors?.name && s.inputInvalid, picture && c.inputLinked)}
                            placeholder="Enter Co-Host Name"
                            aria-label={`Co-host ${index + 1} name`}
                            aria-invalid={!!rowErrors?.name || undefined}
                            value={row.name}
                            disabled={busy}
                            {...combobox}
                            onChange={(event) => {
                              // Typed text is free text, unless it is the picked or loaded name again.
                              update(
                                index,
                                {
                                  name: event.target.value,
                                  link: linkAfterEdit(event.target.value, row.linkRestore, [
                                    getValues('hostLink'),
                                    ...getValues('coHosts')
                                      .filter((_, at) => at !== index)
                                      .map((coHost) => coHost.link),
                                  ]),
                                },
                                'name',
                              );
                              onType(event.target.value);
                            }}
                          />
                        </>
                      )}
                    </HostNameField>
                    <FieldError id={coHostErrorId(index)} message={rowErrors?.name?.message} />
                  </div>
                  <div className={c.cell}>
                    <input
                      type="text"
                      inputMode="email"
                      className={clsx(s.input, rowErrors?.email && s.inputInvalid)}
                      placeholder="Enter Co-Host Email"
                      aria-label={`Co-host ${index + 1} email`}
                      aria-invalid={!!rowErrors?.email || undefined}
                      value={row.email}
                      disabled={busy}
                      onChange={(event) => update(index, { email: event.target.value }, 'email')}
                    />
                    <FieldError message={rowErrors?.email?.message} />
                  </div>
                </div>
                <button
                  type="button"
                  className={s.iconButton}
                  aria-label={`Remove co-host ${index + 1}`}
                  disabled={busy}
                  onClick={() => remove(index)}
                >
                  <TrashIcon aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
