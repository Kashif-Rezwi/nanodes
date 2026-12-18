"use client";

import { useState, type CSSProperties } from "react";
import { CodeBlock } from "./code-block";
import styles from "./install-block.module.css";

const managers = [
  { id: "npm", label: "npm", command: "npm install nanodes" },
  { id: "pnpm", label: "pnpm", command: "pnpm add nanodes" },
  { id: "yarn", label: "yarn", command: "yarn add nanodes" },
  { id: "bun", label: "bun", command: "bun add nanodes" },
] as const;

export function InstallBlock() {
  const [selected, setSelected] = useState<(typeof managers)[number]["id"]>("npm");
  const selectedIndex = Math.max(0, managers.findIndex(item => item.id === selected));
  const current = managers[selectedIndex] ?? managers[0];

  return (
    <CodeBlock
      title="Install Nanodes"
      code={current.command}
      language="shell"
      label="Setup commands"
      headerExtra={
        <div
          className={`ui-segments ${styles.tabs}`}
          data-size="xs"
          role="group"
          aria-label="Package manager"
          style={{ "--segments": managers.length, "--selected": selectedIndex } as CSSProperties}
        >
          {managers.map(item => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected === item.id}
              onClick={() => setSelected(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    />
  );
}
