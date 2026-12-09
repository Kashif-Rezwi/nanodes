import { useId, type ReactNode } from "react";

export function InspectorSection({ title, open, onToggle, modified, detail, children }: {
  title: string;
  open: boolean;
  onToggle: () => void;
  modified: boolean;
  detail?: string;
  children: ReactNode;
}) {
  const panel = useId();
  return <section className="pg-section">
    <h3><button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
      <span className="pg-chevron" aria-hidden="true" />
      {title}
      {modified && <span className="pg-override" role="img" aria-label="Modified settings" title="Modified settings" />}
      {detail && <span className="pg-detail">{detail}</span>}
    </button></h3>
    <div id={panel} hidden={!open}>
      <div className="pg-section-body">{children}</div>
    </div>
  </section>;
}
