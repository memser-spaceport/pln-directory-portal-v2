import { clsx } from 'clsx';
import { useFormContext } from 'react-hook-form';
import React, { PropsWithChildren, ReactNode } from 'react';

import { Field } from '@base-ui-components/react/field';
import { useScrollIntoViewOnFocus } from '@/hooks/useScrollIntoViewOnFocus';

import s from './FormField.module.scss';

interface Props extends PropsWithChildren {
  name: string;
  placeholder: string;
  label?: string;
  description?: ReactNode;
  disabled?: boolean;
  isRequired?: boolean;
  onClick?: () => void;
  max?: number;
  maxLength?: number;
  clearable?: boolean;
  onClear?: () => void;
  rules?: Record<string, unknown>;
  icon?: ReactNode;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  topDescription?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  /**
   * The input's accessible name, for the rows that have no `label` of their own.
   *
   * Declared rather than wired: `{...rest}` already reaches `Field.Control`, so
   * this only exists because the interface is closed and TypeScript would reject
   * the prop at the call site. Nothing changes for a field that passes `label` —
   * omit it there and the visible label goes on naming the input.
   */
  'aria-label'?: string;
  /**
   * Combobox wiring for a field with a suggestion list (the event form's host name, LAB-3655). Declared for the same
   * reason as `aria-label`: `{...rest}` already reaches `Field.Control`.
   */
  role?: React.AriaRole;
  autoComplete?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  'aria-autocomplete'?: React.AriaAttributes['aria-autocomplete'];
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-activedescendant'?: string;
  'aria-describedby'?: string;
  /**
   * A fixed id for the error message, for a field that passes its own `aria-describedby` and must still name the
   * message in it (the event form's host name, LAB-3655). Without it the message gets a generated id.
   */
  errorId?: string;
}

export const FormField = ({
  name,
  placeholder,
  label,
  description,
  disabled,
  children,
  isRequired,
  max,
  maxLength,
  clearable,
  onClear,
  rules,
  icon,
  onBlur,
  topDescription,
  inputMode,
  errorId,
  ...rest
}: Props) => {
  const {
    register,
    formState: { errors },
    watch,
    setValue,
  } = useFormContext();
  const val = watch(name);

  useScrollIntoViewOnFocus<HTMLInputElement>({ id: name });

  const handleClear = () => {
    setValue(name, '', { shouldValidate: true });
    if (onClear) {
      onClear();
    }
  };

  return (
    <Field.Root className={s.field} invalid={!!errors[name]}>
      {label && (
        <div className={s.labelWrapper}>
          <Field.Label
            className={clsx(s.label, {
              [s.required]: isRequired,
            })}
          >
            {label}
          </Field.Label>
        </div>
      )}
      {topDescription && (
        <Field.Description className={clsx(s.fieldDescription, s.fieldDescriptionTop)}>
          {topDescription}
        </Field.Description>
      )}
      <div
        className={clsx(s.input, {
          [s.error]: !!errors[name],
          [s.hasIcon]: !!icon,
        })}
      >
        {icon && <span className={s.icon}>{icon}</span>}
        <div className={s.inputContent}>
          <Field.Control
            {...(() => {
              const registered = register(name, rules);
              if (!onBlur) return registered;
              return {
                ...registered,
                onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
                  onBlur(e);
                  registered.onBlur(e);
                },
              };
            })()}
            disabled={disabled}
            placeholder={placeholder}
            className={clsx(s.inputElement, { [s.withIcon]: !!icon })}
            id={name}
            maxLength={maxLength}
            inputMode={inputMode}
            {...rest}
          />
        </div>
        {clearable && onClear && (
          <button type="button" className={s.clearButton} onClick={handleClear} aria-label="Clear">
            <ClearIcon />
          </button>
        )}
        {children}
      </div>
      <div className={s.sub}>
        <div>
          {!errors[name] && description ? (
            <Field.Description className={s.fieldDescription}>{description}</Field.Description>
          ) : (
            <Field.Error id={errorId} className={s.errorMsg} match={!!errors[name]}>
              {(errors?.[name]?.message as string) ?? ''}
            </Field.Error>
          )}
        </div>
        {max && !errors[name] && (
          <div className={s.counter}>
            {val?.length ?? 0} / {max}
          </div>
        )}
      </div>
    </Field.Root>
  );
};

const ClearIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M15 5L5 15M5 5L15 15"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
