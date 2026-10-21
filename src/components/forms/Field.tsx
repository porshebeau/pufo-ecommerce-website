import { Children, cloneElement, isValidElement } from 'react';

type Props = {
  name: string;
  label: string;
  errors?: Record<string, string>;
  hint?: string;
  optional?: boolean;
  children?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>;

/** Labelled input with inline error text wired to aria-describedby. Pass children to render a select/textarea instead. */
export function Field({ name, label, errors, hint, optional, children, id, ...input }: Props) {
  const fieldId = id ?? `f-${name.replace(/\W/g, '-')}`;
  const error = errors?.[name];
  const describedBy = [error ? `${fieldId}-error` : '', hint ? `${fieldId}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="form-field">
      <label htmlFor={fieldId}>
        {label} {optional && <span style={{ textTransform: 'none', letterSpacing: 0, opacity: 0.7 }}>(optional)</span>}
      </label>
      {children ? (
        <FieldChild id={fieldId} invalid={Boolean(error)} describedBy={describedBy}>{children}</FieldChild>
      ) : (
        <input id={fieldId} name={name} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
      )}
      {hint && <span id={`${fieldId}-hint`} className="field-hint">{hint}</span>}
      {error && <span id={`${fieldId}-error`} className="field-error">{error}</span>}
    </div>
  );
}


function FieldChild({ id, invalid, describedBy, children }: { id: string; invalid: boolean; describedBy?: string; children: React.ReactNode }) {
  const child = Children.only(children);
  if (!isValidElement<Record<string, unknown>>(child)) return child;
  return cloneElement(child, { id, 'aria-invalid': invalid || undefined, 'aria-describedby': describedBy });
}
