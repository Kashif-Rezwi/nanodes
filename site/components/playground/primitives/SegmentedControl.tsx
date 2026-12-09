import { useId, type CSSProperties, type ReactNode } from "react";
import type { ControlOption } from "@/lib/playground/types";
import { describedBy, Field, type FieldProps } from "./Fields";

export function SegmentedControl({ value, options, onChange, renderIcon, ...field }: FieldProps & {
  value: string;
  options: readonly ControlOption[];
  onChange: (value: string) => void;
  renderIcon?: (value: string) => ReactNode;
}) {
  const group = useId();
  const style = {
    "--segments": options.length,
    "--selected": options.findIndex(option => option.value === value),
  } as CSSProperties;
  return <Field {...field} grouped>
    <div className="pg-segments" data-with-icons={!!renderIcon || undefined} role="radiogroup" aria-labelledby={field.id + "-label"}
      aria-describedby={describedBy(field)} style={style} onKeyDown={event => {
        const index = options.findIndex(option => option.value === value);
        const previous = (index - 1 + options.length) % options.length;
        const next = (index + 1) % options.length;
        const destinations: Record<string, number> = {
          ArrowLeft: previous, ArrowUp: previous, ArrowRight: next, ArrowDown: next, Home: 0, End: options.length - 1,
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        const target = destinations[event.key];
        event.preventDefault();
        const input = event.currentTarget.querySelectorAll("input")[target];
        input.focus();
        onChange(options[target].value);
      }}>
      {options.map(option => <label key={option.value}>
        <input type="radio" name={group} value={option.value} checked={value === option.value}
          onChange={() => onChange(option.value)} />
        <span>{renderIcon?.(option.value)}{option.label}</span>
      </label>)}
    </div>
  </Field>;
}
