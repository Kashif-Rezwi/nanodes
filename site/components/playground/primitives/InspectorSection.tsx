import { useId, type ReactNode } from "react";
import { VisuallyHidden } from "@mantine/core";

export function InspectorSection({
  title,
  open,
  onToggle,
  modified,
  detail,
  spokenDetail,
  onReset,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  modified: boolean;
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
          <span className="pg-chevron" aria-hidden="true" />
          {title}
          {modified && <span className="pg-override" aria-hidden="true" title="Modified settings" />}
          {detail && <span className="pg-detail" aria-hidden="true">{detail}</span>}
        </button>
      </h3>
      {description && <VisuallyHidden id={descId}>{description}</VisuallyHidden>}
      <div id={panel} hidden={!open}>
        <div className="pg-section-body">
          {children}
          {modified && onReset && (
            <button type="button" className="pg-section-reset" onClick={onReset}>
              Reset {title.toLowerCase()} defaults
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
