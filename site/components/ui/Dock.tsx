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

export function DockDivider() {
  return <span className="ui-dock-divider" aria-hidden="true" />;
}

export function DockReadout({ children }: { children: ReactNode }) {
  return (
    <span className="ui-dock-readout" aria-hidden="true">
      {children}
    </span>
  );
}
