import { useRef, useState, type CSSProperties } from "react";
import { describedBy, Icon, IconButton, type FieldProps } from "@/components/ui";
import { historyCommand } from "@/lib/playground-history";
import type { SliderRange } from "@/lib/playground/types";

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
  const readout = useRef<HTMLInputElement>(null);
  const discardDraft = useRef(false);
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
    if (discardDraft.current) { discardDraft.current = false; return; }
    if (!draft?.trim()) return;
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) return;
    onChange(snapAndClamp(parsed));
  }
  return (
    <div className="pg-scrubber">
      <label
        className="ui-label"
        htmlFor={field.id}
        data-playback-control="press"
        onDoubleClick={() => {
          setDraft(null);
          onChange(defaultValue);
        }}
      >
        {field.label}
      </label>
      <div className="pg-scrubber-controls">
        {modified && (
          <IconButton
            variant="ghost"
            size="xs"
            className="pg-reset-value"
            data-playback-control="press"
            label={`Reset ${field.label}`}
            title={`Reset to ${defaultValue.toFixed(digits)} ${formatDisplayUnit(defaultValue, unit)}`}
            onClick={() => {
              readout.current?.focus();
              setDraft(null);
              onChange(defaultValue);
            }}
          >
            <Icon name="reset" size={14} />
          </IconButton>
        )}
        <div className="pg-readout">
          <input
            ref={readout}
            aria-label={field.label + " value"}
            type="number"
            data-playback-control="number"
            min={min}
            max={max}
            step={step}
            value={draft ?? value.toFixed(digits)}
            data-playback-pending={draft !== null || undefined}
            onChange={event => setDraft(event.currentTarget.value)}
            onFocus={event => event.currentTarget.select()}
            onBlur={commit}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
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
                event.preventDefault();
                discardDraft.current = true;
                event.currentTarget.blur();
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
        data-playback-control="press"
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
