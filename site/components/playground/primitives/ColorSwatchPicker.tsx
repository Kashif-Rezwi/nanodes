import { useState, type CSSProperties } from "react";
import { historyCommand } from "@/lib/playground-history";
import { describedBy, Field, type FieldProps } from "./Fields";

const swatches = [
  ["Phosphor", "#a9c8ff"], ["Lilac", "#c5baff"], ["Mint", "#a7deca"],
  ["Apricot", "#f5c69c"], ["Chalk", "#e9edf4"],
];
export function ColorSwatchPicker({ value, onChange, ...field }: FieldProps & {
  value: string; onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const error = draft === null ? undefined : "Use six hex digits, such as #a9c8ff.";
  function choose(hex: string) { setDraft(null); onChange(hex.toLowerCase()); }
  return <Field {...field} error={error} grouped>
    <div className="pg-colors" role="group" aria-labelledby={field.id + "-label"}>
      <div className="pg-palette">
        {swatches.map(([name, hex]) => <button type="button" key={hex} aria-label={name}
          title={name + " " + hex} aria-pressed={value === hex} className="pg-swatch"
          style={{ "--swatch": hex } as CSSProperties} onClick={() => choose(hex)} />)}
      </div>
      <div className="pg-hex">
        <input type="color" aria-label="Choose a custom color" value={value}
          onChange={event => choose(event.currentTarget.value)} />
        <input id={field.id} type="text" aria-label="Frame color hex" spellCheck={false} maxLength={7}
          value={draft ?? value} aria-invalid={!!error} aria-describedby={describedBy({ ...field, error })}
          onChange={event => {
            const next = event.currentTarget.value;
            if (/^#?[\da-f]{6}$/i.test(next)) choose("#" + next.replace("#", ""));
            else setDraft(next);
          }} onKeyDown={event => {
            if (event.key === "Escape" || historyCommand(event)) setDraft(null);
          }} />
      </div>
    </div>
  </Field>;
}
