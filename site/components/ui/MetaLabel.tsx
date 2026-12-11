import type { HTMLAttributes, ReactNode } from "react";

export function MetaLabel({
  as: Tag = "span",
  uppercase = false,
  tone = "muted",
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLElement> & {
  as?: "span" | "div";
  uppercase?: boolean;
  tone?: "muted" | "brand";
  children: ReactNode;
}) {
  return (
    <Tag
      className={className ? `ui-meta ${className}` : "ui-meta"}
      data-uppercase={uppercase || undefined}
      data-tone={tone === "muted" ? undefined : tone}
      {...rest}
    >
      {children}
    </Tag>
  );
}
