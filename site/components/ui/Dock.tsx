import type { HTMLAttributes, ReactNode } from "react";

export function Dock({
  label,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={className ? `ui-dock ${className}` : "ui-dock"}
      {...rest}
    >
      {children}
    </div>
  );
}

export function DockDivider({ className }: { className?: string }) {
  return <span className={className ? `ui-dock-divider ${className}` : "ui-dock-divider"} aria-hidden="true" />;
}

export function DockReadout({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={className ? `ui-dock-readout ${className}` : "ui-dock-readout"} aria-hidden="true">
      {children}
    </span>
  );
}
