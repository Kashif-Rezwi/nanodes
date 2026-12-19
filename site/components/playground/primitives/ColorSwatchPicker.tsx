import { useRef, useState, type CSSProperties } from "react";
import { ColorPicker, Popover } from "@mantine/core";
import { historyCommand } from "@/lib/playground-history";
import { Button, describedBy, Field, type FieldProps } from "@/components/ui";

const swatches = [
  ["Phosphor", "#a9c8ff"], ["Lilac", "#c5baff"], ["Mint", "#a7deca"],
  ["Apricot", "#f5c69c"], ["Chalk", "#e9edf4"],
] as const;

function normalizeHex(raw: string): string | null {
  const trimmed = raw.trim();
  const six = /^#?([\da-f]{6})$/i.exec(trimmed);
  if (six) return "#" + six[1].toLowerCase();
  const three = /^#?([\da-f])([\da-f])([\da-f])$/i.exec(trimmed);
  if (three) return `#${three[1]}${three[1]}${three[2]}${three[2]}${three[3]}${three[3]}`.toLowerCase();
  return null;
}

export function ColorSwatchPicker({ value, onChange, ...field }: FieldProps & {
  value: string; onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [showError, setShowError] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [focusedSwatch, setFocusedSwatch] = useState(0);
  const paletteRef = useRef<HTMLDivElement>(null);
  const discardDraft = useRef(false);
  const selectedIndex = swatches.findIndex(([, hex]) => hex === value.toLowerCase());
  const activeStop = selectedIndex >= 0 ? selectedIndex : focusedSwatch;
  const error = draft !== null && showError ? "Use three or six hex digits, such as #a9c8ff." : undefined;

  function choose(hex: string) {
    setDraft(null);
    setShowError(false);
    onChange(hex.toLowerCase());
  }
  return (
    <Field {...field} error={error} grouped>
      <div className="pg-colors" role="group" aria-labelledby={field.id + "-label"}>
        <div
          ref={paletteRef}
          className="pg-palette"
          onKeyDown={event => {
            const previous = (activeStop - 1 + swatches.length) % swatches.length;
            const next = (activeStop + 1) % swatches.length;
            const destinations: Record<string, number> = {
              ArrowLeft: previous,
              ArrowUp: previous,
              ArrowRight: next,
              ArrowDown: next,
              Home: 0,
              End: swatches.length - 1,
            };
            if (!Object.hasOwn(destinations, event.key)) return;
            event.preventDefault();
            const target = destinations[event.key];
            setFocusedSwatch(target);
            choose(swatches[target][1]);
            paletteRef.current?.querySelectorAll("button")[target]?.focus({ preventScroll: true });
          }}
        >
          {swatches.map(([name, hex], index) => (
            <button
              type="button"
              data-playback-control="press"
              key={hex}
              tabIndex={index === activeStop ? 0 : -1}
              aria-label={name}
              title={name + " " + hex}
              aria-pressed={value.toLowerCase() === hex}
              className="pg-swatch"
              style={{ "--swatch": hex } as CSSProperties}
              onFocus={() => setFocusedSwatch(index)}
              onClick={() => choose(hex)}
            />
          ))}
        </div>
        <div className="pg-hex">
          <Popover id={field.id + "-picker"} opened={pickerOpen} onChange={setPickerOpen} trapFocus returnFocus
            position="bottom-end" width={232} transitionProps={{ duration: 0 }}>
            <Popover.Target>
              <button type="button" className="pg-color-trigger" aria-label="Choose a custom color" data-playback-control="popup"
                style={{ backgroundColor: value }} onClick={() => setPickerOpen(open => !open)} />
            </Popover.Target>
            <Popover.Dropdown className="ui-popup pg-color-picker">
              <ColorPicker format="hex" value={value} onChange={choose} fullWidth
                saturationLabel="Color saturation and brightness" hueLabel="Color hue" />
              <Button size="xs" className="pg-color-done" onClick={() => setPickerOpen(false)}>Done</Button>
            </Popover.Dropdown>
          </Popover>
          <input
            id={field.id}
            type="text"
            data-playback-control="entry"
            aria-label="Frame color hex"
            spellCheck={false}
            maxLength={7}
            value={draft ?? value}
            data-playback-pending={draft !== null || undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy({ ...field, error })}
            onChange={event => {
              const next = event.currentTarget.value;
              if (/^#?[\da-f]{6}$/i.test(next.trim())) choose("#" + next.trim().replace("#", ""));
              else setDraft(next);
            }}
            onBlur={() => {
              if (discardDraft.current) {
                discardDraft.current = false;
                setDraft(null);
                setShowError(false);
                return;
              }
              if (draft === null) return;
              const normalized = normalizeHex(draft);
              if (normalized) choose(normalized);
              else {
                setDraft(null);
                setShowError(false);
              }
            }}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Enter") {
                event.preventDefault();
                if (draft === null || normalizeHex(draft)) event.currentTarget.blur();
                else setShowError(true);
              } else if (event.key === "Escape") {
                event.preventDefault();
                discardDraft.current = true;
                event.currentTarget.blur();
              } else if (historyCommand(event)) {
                setDraft(null);
                setShowError(false);
              }
            }}
          />
        </div>
      </div>
    </Field>
  );
}
