import { useState, type CSSProperties } from "react";
import { historyCommand } from "@/lib/playground-history";
import type { SliderRange } from "@/lib/playground/types";
import { describedBy, type FieldProps } from "./Fields";

function formatDisplayUnit(value: number, unit: string) {
  if (Math.abs(value) === 1) {
    if (unit === "cols") return "col";
    if (unit === "rows") return "row";
  }
  return unit;
}

function formatSpokenValue(value: number, digits: number, unit: string) {
  const formatted = value.toFixed(digits);
  const singular = Math.abs(value) === 1;
  const words: Record<string, string> = {
    "×": "times",
    px: singular ? "pixel" : "pixels",
    ms: singular ? "millisecond" : "milliseconds",
    cols: singular ? "column" : "columns",
    rows: singular ? "row" : "rows",
  };
  return `${formatted} ${words[unit] ?? unit}`;
}

export function ScrubberSlider({ value, onChange, range, ...field }:
  FieldProps & { range: SliderRange; value: number; onChange: (value: number) => void }) {
  const { min, max, step, unit, defaultValue } = range;
  const [draft, setDraft] = useState<string | null>(null);
  const digits = step.toString().split(".")[1]?.length ?? 0;
  const trackMin = Math.min(range.sliderMin ?? min, value);
  const trackMax = Math.max(range.sliderMax ?? max, value);
  const fillPercent = trackMax > trackMin ? ((value - trackMin) / (trackMax - trackMin)) * 100 : 0;
  const modified = value !== defaultValue;

  function snapAndClamp(numeric: number) {
    const snapped = min + Math.round((numeric - min) / step) * step;
    return Number(Math.min(max, Math.max(min, snapped)).toFixed(digits));
  }

  function commit() {
    setDraft(null);
    if (!draft?.trim()) return;
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) return;
    onChange(snapAndClamp(parsed));
  }

  return (
    <div className="pg-scrubber">
      <label
        className="pg-label"
        htmlFor={field.id}
        onDoubleClick={() => {
          setDraft(null);
          onChange(defaultValue);
        }}
      >
        {field.label}
      </label>
      <div className="pg-scrubber-controls">
        {modified && (
          <button
            type="button"
            className="pg-reset-value"
            aria-label={`Reset ${field.label}`}
            title={`Reset to ${defaultValue.toFixed(digits)} ${formatDisplayUnit(defaultValue, unit)}`}
            onClick={() => {
              setDraft(null);
              onChange(defaultValue);
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3.5 6.5h6a3.25 3.25 0 1 1 0 6.5H6M5.75 4.25 3.5 6.5l2.25 2.25" />
            </svg>
          </button>
        )}
        <div className="pg-readout">
          <input
            aria-label={field.label + " value"}
            type="number"
            min={min}
            max={max}
            step={step}
            value={draft ?? value.toFixed(digits)}
            onChange={event => {
              const raw = event.currentTarget.value;
              const inputType = (event.nativeEvent as InputEvent).inputType;
              if (!inputType && raw.trim() !== "" && Number.isFinite(Number(raw))) {
                setDraft(null);
                onChange(snapAndClamp(Number(raw)));
              } else {
                setDraft(raw);
              }
            }}
            onFocus={event => event.currentTarget.select()}
            onBlur={commit}
            onKeyDown={event => {
              if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                event.preventDefault();
                const current = draft !== null && draft.trim() !== "" && Number.isFinite(Number(draft))
                  ? Number(draft)
                  : value;
                const jump = step * (event.shiftKey ? (max >= 1000 ? 100 : 10) : 1);
                const next = snapAndClamp(current + (event.key === "ArrowUp" ? jump : -jump));
                setDraft(null);
                onChange(next);
                return;
              }
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") {
                setDraft(null);
                event.currentTarget.select();
              }
              if (historyCommand(event)) setDraft(null);
            }}
          />
          <span>{formatDisplayUnit(value, unit)}</span>
        </div>
      </div>
      <input
        id={field.id}
        className="pg-range"
        type="range"
        min={trackMin}
        max={trackMax}
        step={step}
        value={value}
        aria-valuetext={formatSpokenValue(value, digits, unit)}
        aria-describedby={describedBy(field)}
        style={{ "--fill": fillPercent + "%" } as CSSProperties}
        onChange={event => {
          setDraft(null);
          onChange(event.currentTarget.valueAsNumber);
        }}
      />
      {field.hint && <small id={field.id + "-hint"}>{field.hint}</small>}
    </div>
  );
}
