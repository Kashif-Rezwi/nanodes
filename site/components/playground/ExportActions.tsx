import { useEffect, useRef, useState } from "react";
import { Tooltip } from "@mantine/core";
import { Button, Icon, IconButton, SelectField } from "@/components/ui";
import type { Artwork } from "@/lib/playground";
import { downloadBanner } from "@/lib/playground/banner";
import { codeFormats, embedCode } from "@/lib/playground/code";
import { usesRaster, type EditorState } from "@/lib/playground/types";

interface ExportProps {
  state: EditorState;
  art?: readonly Artwork[];
  onNotice: (message: string) => void;
}

type CodeFormat = (typeof codeFormats)[number];
type CopiedDesign = Pick<EditorState, "drafts" | "settings"> & { format: CodeFormat };

export function CopyCodeButton({ state, art, onNotice }: ExportProps) {
  const [copied, setCopied] = useState<CopiedDesign | null>(null);
  const [format, setFormat] = useState<CodeFormat>(codeFormats[0]);
  const request = useRef(0);
  const { drafts, settings } = state;
  const isCurrentCopy = art && copied?.format === format && copied.drafts === drafts && copied.settings === settings;
  const count = drafts.length;
  const prepared = drafts.some(usesRaster);
  const frames = count === 1 ? "1 frame" : `${count} frames`;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => () => { request.current++; }, []);

  async function copyCode() {
    if (!art) return;
    const id = ++request.current;
    setCopied(null);
    try {
      await navigator.clipboard.writeText(embedCode(state, art, format.value));
      if (request.current !== id) return;
      setCopied({ format, drafts, settings });
      onNotice(`${format.label} copied for ${count === 1 ? frames : `all ${frames}`}.`);
    } catch {
      if (request.current !== id) return;
      onNotice(`Copy failed for ${format.label}. Allow clipboard access and try again.`);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size="md"
        className="pg-copy-code"
        data-playback-control="press"
        aria-label={`Copy code · ${frames}`}
        aria-description={`Copy ${format.label} for the entire sequence and its settings.`}
        aria-describedby={prepared ? "pg-copy-raster-note" : undefined}
        disabled={!art}
        onClick={copyCode}
      >
        <Icon name={isCurrentCopy ? "check" : "copy"} className="pg-copy-icon" />
        <span className="pg-copy-label">Copy code</span>
        <span className="pg-copy-divider" aria-hidden="true" />
        <span className="pg-copy-count">{frames}</span>
      </Button>
      <SelectField id="pg-code-format" label="Code format" options={codeFormats} value={format.value}
        onChange={value => {
          const next = codeFormats.find(option => option.value === value);
          if (next) setFormat(next);
        }} />
      {prepared && <small id="pg-copy-raster-note" className="pg-copy-raster-note">Copies the sampled glyph rows.</small>}
    </>
  );
}

export function DownloadFrameButton({ state, art, position, onNotice }: ExportProps & { position: number }) {
  const selected = art?.[position]?.frame;
  const draft = state.drafts[position];
  const number = Math.max(1, position + 1);
  const label = `Download frame ${number} as PNG`;

  async function download() {
    if (!selected || !draft) return;
    try {
      const filename = `nanodes-frame-${String(number).padStart(2, "0")}.png`;
      await downloadBanner(selected, draft.color, state.settings, filename);
      onNotice(`Downloading ${filename}.`);
    } catch {
      onNotice("PNG export failed. Try a smaller grid.");
    }
  }

  return (
    <Tooltip
      label={label}
      position="left"
      events={{ hover: true, focus: true, touch: false }}
      offset={1}
      transitionProps={{ duration: 0 }}
      classNames={{ tooltip: "pg-download-tip" }}
    >
      <IconButton className="pg-download" label={label} title="" disabled={!selected} data-playback-control="press" onClick={download}>
        <Icon name="download" />
      </IconButton>
    </Tooltip>
  );
}
