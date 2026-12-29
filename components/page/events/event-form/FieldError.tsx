import s from './EventForm.module.scss';

/** A check's message under its field. `data-field-error` is what the form scrolls to. */
export function FieldError({ message, id }: { message?: string | null; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} className={s.error} role="alert" data-field-error>
      {message}
    </p>
  );
}
