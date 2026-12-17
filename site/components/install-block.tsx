"use client";

import { useState } from "react";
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
  const current = managers.find(item => item.id === selected) ?? managers[0];

  return (
    <CodeBlock
      title="Install Nanodes"
      code={current.command}
      language="shell"
      label="Setup commands"
      headerExtra={
        <div className={styles.tabs} role="group" aria-label="Package manager">
          {managers.map(item => (
            <button
              key={item.id}
              type="button"
              className={styles.tab}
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
