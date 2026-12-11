import { Icon, type IconName } from "@/components/ui";
import type { FrameMode } from "@/lib/playground/types";

const modeIcons: Record<FrameMode, IconName> = {
  text: "mode-text",
  svg: "mode-svg",
  composed: "mode-composed",
};

export function FrameTypeIcon({ mode }: { mode: FrameMode }) {
  return <Icon name={modeIcons[mode]} size={14} className="pg-frame-icon" />;
}
