import type { ReactNode } from "react";
import { CopyButton } from "./copy-button";
import { MetaLabel, Panel, PanelBody, PanelHeader } from "./ui";

// The examples are static; highlight their strings and comments without a client-side parser.
function highlight(line: string) {
  return line
    .split(/(\/\/.*$|'[^']*'|\b(?:import|from|const)\b)/g)
    .map((part, index) => {
      const kind = part.startsWith("//")
        ? "comment"
        : part.startsWith("'")
          ? "string"
          : /^(import|from|const)$/.test(part)
            ? "keyword"
            : undefined;
      return kind ? (
        <span className={`syntax-${kind}`} key={index}>
          {part}
        </span>
      ) : (
        part
      );
    });
}

export function CodeBlock({
  title,
  code,
  language,
  label,
  highlightLines,
  headerExtra,
  topSlot,
}: {
  title: string;
  code: string;
  language: "javascript" | "shell";
  label: string;
  highlightLines?: readonly [number, number] | null;
  headerExtra?: ReactNode;
  topSlot?: ReactNode;
}) {
  return (
    <Panel
      className={
        language === "shell" ? "code-window code-window-shell" : "code-window"
      }
    >
      <PanelHeader className="code-window-top">
        <span className="code-window-title">
          <MetaLabel tone="brand" className="code-file-type" aria-hidden="true">
            {language === "javascript" ? "JS" : ">_"}
          </MetaLabel>
          <MetaLabel className="code-file-name">{title}</MetaLabel>
        </span>
        {headerExtra}
        <CopyButton value={code} label={`Copy ${label}`} />
      </PanelHeader>
      {topSlot}
      <PanelBody className="code-window-body">
        <pre tabIndex={0} aria-label={label}>
          <code>
            {code.split("\n").map((line, index) => {
              const lineNo = index + 1;
              const isHighlighted =
                highlightLines != null &&
                lineNo >= highlightLines[0] &&
                lineNo <= highlightLines[1];
              return (
                <span
                  className={isHighlighted ? "code-line code-line-active" : "code-line"}
                  key={index}
                >
                  {language === "javascript" ? highlight(line) : line || " "}
                </span>
              );
            })}
          </code>
        </pre>
      </PanelBody>
    </Panel>
  );
}
