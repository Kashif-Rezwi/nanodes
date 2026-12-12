import { useEffect, useRef, useState } from "react";
import { Tooltip } from "@mantine/core";
import { Button, Icon, IconButton } from "@/components/ui";
import type { Artwork } from "@/lib/playground";
import { downloadBanner } from "@/lib/playground/banner";
import { embedCode } from "@/lib/playground/code";
import type { EditorState } from "@/lib/playground/types";

interface ExportProps {
  state: EditorState;
  art?: readonly Artwork[];
  onNotice: (message: string) => void;
}

export function CopyCodeButton({ state, art, onNotice }: ExportProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const count = state.drafts.length;
  const frames = count === 1 ? "1 frame" : `${count} frames`;

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  async function copyCode() {
    if (!art) return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(embedCode(state, art));
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 2400);
      onNotice(count === 1 ? "Code copied for 1 frame." : `Code copied for all ${frames}.`);
    } catch {
      setCopied(false);
      onNotice("Copy failed. Allow clipboard access and try again.");
    }
  }

  return (
    <Button
      variant="secondary"
      size="md"
      className="pg-copy-code"
      aria-label={`Copy code · ${frames}`}
      aria-description="Copy JavaScript for the entire sequence and its settings."
      disabled={!art}
      onClick={copyCode}
    >
      <Icon name={copied ? "check" : "copy"} className="pg-copy-icon" />
      <span>Copy code</span>
      <span className="pg-copy-divider" aria-hidden="true" />
      <span className="pg-copy-count">{frames}</span>
    </Button>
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
      <IconButton className="pg-download" label={label} title="" disabled={!selected} onClick={download}>
        <Icon name="download" />
      </IconButton>
    </Tooltip>
  );
}
