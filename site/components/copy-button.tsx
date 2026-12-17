"use client";

import { useEffect, useRef, useState } from "react";
import { VisuallyHidden } from "@mantine/core";
import { Button, Icon } from "@/components/ui";

export function CopyButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    timer.current = setTimeout(() => setStatus("idle"), 2400);
  }

  const announcement =
    status === "copied"
      ? "Copied"
      : status === "error"
        ? "Copy failed. Select code manually."
        : "";

  return (
    <Button
      variant="secondary"
      size="xs"
      className="copy-button"
      data-status={status}
      aria-label={status === "idle" ? label : announcement}
      onClick={copy}
    >
      <span className="copy-button-state" data-active={status === "idle" || undefined} aria-hidden="true">
        <Icon name="copy" size={14} />
        <span>Copy</span>
      </span>
      <span className="copy-button-state copy-button-copied" data-active={status === "copied" || undefined} aria-hidden="true">
        <Icon name="check" size={14} />
        <span>Copied</span>
      </span>
      <span className="copy-button-state copy-button-error" data-active={status === "error" || undefined} aria-hidden="true">
        <Icon name="copy" size={14} />
        <span>Failed</span>
      </span>
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </Button>
  );
}
