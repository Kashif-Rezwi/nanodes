import type { HTMLAttributes, ReactNode } from "react";

export function Panel({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
}) {
  return (
    <div className={className ? `ui-panel ${className}` : "ui-panel"} {...rest}>
      {children}
    </div>
  );
}

export function PanelHeader({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={className ? `ui-panel-header ${className}` : "ui-panel-header"} {...rest}>
      {children}
    </div>
  );
}

export function PanelBody({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={className ? `ui-panel-body ${className}` : "ui-panel-body"} {...rest}>
      {children}
    </div>
  );
}
