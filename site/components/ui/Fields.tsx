import { Select } from "@mantine/core";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function describedBy({ id, hint, error }: FieldProps) {
  return error ? id + "-error" : hint ? id + "-hint" : undefined;
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
  grouped = false,
}: FieldProps & {
  children: ReactNode;
  grouped?: boolean;
}) {
  return (
    <div className="ui-field">
      {grouped ? (
        <span className="ui-label" id={id + "-label"}>
          {label}
        </span>
      ) : (
        <label className="ui-label" htmlFor={id}>
          {label}
        </label>
      )}
      {children}
      {error ? (
        <small className="ui-error" id={id + "-error"}>
          {error}
        </small>
      ) : (
        hint && <small id={id + "-hint"}>{hint}</small>
      )}
    </div>
  );
}

type StringField = FieldProps & { value: string; onChange: (value: string) => void };

export function SelectField({
  options,
  value,
  onChange,
  ...field
}: StringField & { options: readonly SelectOption[] }) {
  return (
    <Field {...field}>
      <Select
        id={field.id}
        data-playback-control="popup"
        value={value}
        data={options}
        allowDeselect={false}
        aria-describedby={describedBy(field)}
        checkIconPosition="right"
        maxDropdownHeight={252}
        classNames={{ input: "ui-select-trigger", dropdown: "ui-popup ui-menu", option: "ui-option" }}
        comboboxProps={{ offset: 8, resetSelectionOnOptionHover: true }}
        rightSection={<Icon name="chevron-down" size={14} className="ui-select-chevron" />}
        rightSectionPointerEvents="none"
        onChange={(next) => {
          if (next !== null) onChange(next);
        }}
      />
    </Field>
  );
}

export function TextField({ value, onChange, ...field }: StringField) {
  return (
    <Field {...field}>
      <input
        className="ui-input"
        id={field.id}
        data-playback-control="entry"
        type="text"
        value={value}
        autoComplete="off"
        aria-invalid={Boolean(field.error)}
        aria-describedby={describedBy(field)}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={event => {
          if (!event.nativeEvent.isComposing && (event.key === "Enter" || event.key === "Escape")) {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
    </Field>
  );
}

export function CodeField({ value, onChange, path = false, ...field }: StringField & { path?: boolean }) {
  return (
    <Field {...field}>
      <textarea
        className="ui-code"
        id={field.id}
        data-playback-control="entry"
        rows={path ? 3 : 2}
        value={value}
        maxLength={path ? 8192 : 1024}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={Boolean(field.error)}
        aria-describedby={describedBy(field)}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={event => {
          if (!event.nativeEvent.isComposing && (event.key === "Escape" ||
            (event.key === "Enter" && (event.ctrlKey || event.metaKey)))) {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
    </Field>
  );
}
