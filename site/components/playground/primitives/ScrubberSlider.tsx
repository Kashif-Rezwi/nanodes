import { useState, type CSSProperties } from "react";
import { historyCommand } from "@/lib/playground-history";
import type { SliderRange } from "@/lib/playground/types";
import { describedBy, type FieldProps } from "./Fields";

export function ScrubberSlider({ value, onChange, range, ...field }:
  FieldProps & { range: SliderRange; value: number; onChange: (value: number) => void }) {
  const { min, max, step, unit, defaultValue } = range;
  const [draft, setDraft] = useState<string | null>(null);
  const digits = step.toString().split(".")[1]?.length ?? 0;
  function commit() {
    setDraft(null);
    if (!draft?.trim()) return;
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) return;
    const snapped = min + Math.round((parsed - min) / step) * step;
    onChange(Number(Math.min(max, Math.max(min, snapped)).toFixed(digits)));
  }
  return <div className="pg-scrubber" onDoubleClick={() => { setDraft(null); onChange(defaultValue); }}>
    <label className="pg-label" htmlFor={field.id}>{field.label}</label>
    <div className="pg-readout" title="Double-click to reset">
      <input aria-label={field.label + " value"} type="number" min={min} max={max} step={step}
        value={draft ?? value.toFixed(digits)} onChange={event => setDraft(event.currentTarget.value)}
        onFocus={event => event.currentTarget.select()} onBlur={commit}
        onKeyDown={event => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") { setDraft(null); event.currentTarget.select(); }
          if (historyCommand(event)) setDraft(null);
        }} />
      <span>{unit}</span>
    </div>
    <input id={field.id} className="pg-range" type="range" min={min} max={max} step={step} value={value}
      aria-valuetext={value + " " + unit} aria-describedby={describedBy(field)}
      style={{ "--fill": ((value - min) / (max - min)) * 100 + "%" } as CSSProperties}
      onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    {field.hint && <small id={field.id + "-hint"}>{field.hint}</small>}
  </div>;
}
