import { useId, useRef, type ReactNode } from "react";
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
  resetDataAttributes,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  modified?: boolean;
  detail?: string;
  spokenDetail?: string;
  onReset?: () => void;
  resetDataAttributes?: Record<`data-${string}`, string | boolean | undefined>;
  children: ReactNode;
}) {
  const panel = useId();
  const descId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const description = [spokenDetail, modified ? "Modified settings" : ""].filter(Boolean).join(". ");

  return (
    <section className="ui-section">
      <h3>
        <button
          ref={trigger}
          type="button"
          data-playback-control="press"
          aria-expanded={open}
          aria-controls={panel}
          aria-describedby={description ? descId : undefined}
          onClick={onToggle}
        >
          <Icon name="chevron-right" size={14} className="ui-chevron" />
          {title}
          {modified && <span className="ui-override" aria-hidden="true" title="Modified settings" />}
          {detail && (
            <span className="ui-detail" aria-hidden="true">
              {detail}
            </span>
          )}
        </button>
      </h3>
      {description && <VisuallyHidden id={descId}>{description}</VisuallyHidden>}
      <div id={panel} hidden={!open}>
        <div className="ui-section-body">
          {children}
          {modified && onReset && (
            <Button variant="secondary" size="xs" className="ui-section-reset" data-playback-control="press" {...resetDataAttributes} onClick={() => {
              trigger.current?.focus();
              onReset();
            }}>
              Reset {title.toLowerCase()} defaults
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
