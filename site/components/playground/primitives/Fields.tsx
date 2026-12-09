import { Select } from "@mantine/core";
import type { ReactNode } from "react";
import type { ControlOption } from "@/lib/playground/types";

export interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function describedBy({ id, hint, error }: FieldProps) {
  return [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ") || undefined;
}

export function Field({ id, label, hint, error, children, grouped = false }: FieldProps & {
  children: ReactNode;
  grouped?: boolean;
}) {
  return (
    <div className="pg-field">
      {grouped ? <span className="pg-label" id={id + "-label"}>{label}</span>
        : <label className="pg-label" htmlFor={id}>{label}</label>}
      {children}
      {hint && <small id={id + "-hint"}>{hint}</small>}
      {error && <small className="pg-error" id={id + "-error"} role="status">{error}</small>}
    </div>
  );
}

type StringField = FieldProps & { value: string; onChange: (value: string) => void };

export function SelectField({ options, value, onChange, ...field }: StringField & { options: readonly ControlOption[] }) {
  return <Field {...field}>
    <Select
      id={field.id}
      value={value}
      data={options}
      allowDeselect={false}
      aria-describedby={describedBy(field)}
      checkIconPosition="right"
      maxDropdownHeight={252}
      classNames={{ input: "pg-select-trigger", dropdown: "pg-popup pg-menu", option: "pg-option" }}
      comboboxProps={{ offset: 8, resetSelectionOnOptionHover: true }}
      rightSection={<span className="pg-select-chevron" aria-hidden="true" />}
      rightSectionPointerEvents="none"
      onChange={next => { if (next !== null) onChange(next); }}
    />
  </Field>;
}

export function TextField({ value, onChange, ...field }: StringField) {
  return <Field {...field}><input className="pg-input" id={field.id} value={value} autoComplete="off"
    aria-invalid={!!field.error} aria-describedby={describedBy(field)}
    onChange={event => onChange(event.currentTarget.value)} /></Field>;
}

export function CodeField({ value, onChange, path = false, ...field }: StringField & { path?: boolean }) {
  return <Field {...field}><textarea className="pg-code" id={field.id} rows={path ? 3 : 2}
    value={value} maxLength={path ? 8192 : 1024} spellCheck={false} autoComplete="off"
    aria-invalid={!!field.error} aria-describedby={describedBy(field)}
    onChange={event => onChange(event.currentTarget.value)} /></Field>;
}
