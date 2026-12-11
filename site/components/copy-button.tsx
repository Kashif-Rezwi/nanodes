"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Icon } from "@/components/ui";

export function CopyButton({
  value,
  label = "Copy code",
}: {
  value: string;
  label?: string;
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

  const text =
    status === "copied"
      ? "Copied"
      : status === "error"
        ? "Select code"
        : "Copy";

  return (
    <Button
      variant="secondary"
      size="xs"
      className="copy-button"
      aria-label={status === "idle" ? label : text}
      onClick={copy}
    >
      <Icon name={status === "copied" ? "check" : "copy"} size={14} />
      <span role="status">{text}</span>
    </Button>
  );
}
