import { useId, type ReactNode } from "react";
import { VisuallyHidden } from "@mantine/core";
import { Button } from "./Button";
import { Icon } from "./Icon";

export function Disclosure({
  title,
  open,
  onToggle,
  modified = false,
  detail,
  spokenDetail,
  onReset,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  modified?: boolean;
  detail?: string;
  spokenDetail?: string;
  onReset?: () => void;
  children: ReactNode;
}) {
  const panel = useId();
  const descId = useId();
  const description = [spokenDetail, modified ? "Modified settings" : ""].filter(Boolean).join(". ");

  return (
    <section className="pg-section">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          aria-describedby={description ? descId : undefined}
          onClick={onToggle}
        >
          <Icon name="chevron-right" size={14} className="pg-chevron" />
          {title}
          {modified && <span className="pg-override" aria-hidden="true" title="Modified settings" />}
          {detail && (
            <span className="pg-detail" aria-hidden="true">
              {detail}
            </span>
          )}
        </button>
      </h3>
      {description && <VisuallyHidden id={descId}>{description}</VisuallyHidden>}
      <div id={panel} hidden={!open}>
        <div className="pg-section-body">
          {children}
          {modified && onReset && (
            <Button variant="secondary" size="xs" className="pg-section-reset" onClick={onReset}>
              Reset {title.toLowerCase()} defaults
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
