import { useId, type CSSProperties, type ReactNode } from "react";
import { describedBy, Field, type FieldProps, type SelectOption } from "./Fields";

export function SegmentedControl({
  value,
  options,
  onChange,
  renderIcon,
  hideLabel = false,
  ...field
}: FieldProps & {
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  renderIcon?: (value: string) => ReactNode;
  hideLabel?: boolean;
}) {
  const group = useId();
  const style = {
    "--segments": options.length,
    "--selected": options.findIndex((option) => option.value === value),
  } as CSSProperties;

  const control = (
    <div
      className="ui-segments"
      data-with-icons={Boolean(renderIcon) || undefined}
      role="radiogroup"
      aria-label={hideLabel ? field.label : undefined}
      aria-labelledby={hideLabel ? undefined : field.id + "-label"}
      aria-describedby={hideLabel ? undefined : describedBy(field)}
      style={style}
      onKeyDown={(event) => {
        const index = options.findIndex((option) => option.value === value);
        const previous = (index - 1 + options.length) % options.length;
        const next = (index + 1) % options.length;
        const destinations: Record<string, number> = {
          ArrowLeft: previous,
          ArrowUp: previous,
          ArrowRight: next,
          ArrowDown: next,
          Home: 0,
          End: options.length - 1,
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        const target = destinations[event.key];
        event.preventDefault();
        const input = event.currentTarget.querySelectorAll("input")[target];
        input.focus();
        onChange(options[target].value);
      }}
    >
      {options.map((option) => (
        <label key={option.value} data-playback-control="press">
          <input
            type="radio"
            name={group}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>
            {renderIcon?.(option.value)}
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );

  if (hideLabel) return control;
  return (
    <Field {...field} grouped>
      {control}
    </Field>
  );
}
