import type { FieldProps } from "./Fields";

export function ToggleRow({
  id,
  label,
  hint,
  value,
  onChange,
}: FieldProps & {
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="ui-toggle">
      <label htmlFor={id} data-playback-control="press">{label}</label>
      <input
        id={id}
        data-playback-control="press"
        role="switch"
        type="checkbox"
        checked={value}
        aria-describedby={hint ? id + "-hint" : undefined}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      {hint && <small id={id + "-hint"}>{hint}</small>}
    </div>
  );
}
