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
  const [result, setResult] = useState<{ value: string; status: "copied" | "error" } | null>(null);
  const status = result?.value === value ? result.status : "idle";
  const request = useRef(0);

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2400);
    return () => window.clearTimeout(timer);
  }, [result]);

  useEffect(() => () => { request.current++; }, []);

  async function copy() {
    const id = ++request.current;
    setResult(null);
    try {
      await navigator.clipboard.writeText(value);
      if (request.current === id) setResult({ value, status: "copied" });
    } catch {
      if (request.current === id) setResult({ value, status: "error" });
    }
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
