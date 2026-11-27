<!-- ai-dev-workflow:managed v1 -->
# Development

Use Plan → Implement → Review, completing one phase before expanding the scope. [AGENTS.md](../AGENTS.md) contains the shared working boundaries; [architecture](architecture.md) describes the current system, and the [roadmap](roadmap.md) holds product priorities and release history.

## Setup

Use Node.js 24 from `.nvmrc` and npm. With nvm installed, run `nvm use` from the repository root. Then install both sets of dependencies and the test browser:

```sh
npm ci
npm ci --prefix site
npx playwright install chromium
```

Run `npm run dev` for the website at `http://localhost:3000`. After changing library source, run `npm run build` to refresh the local `dist/` imported by the website. The website's start, type-check, and build commands also rebuild the library. Generated output is updated in place so imports remain available during routine rebuilds.

## Small changes

For local, reversible fixes, copy changes, and small refactors that do not change the public API or system design:

1. Check the branch and working tree; identify the requested behavior and affected files.
2. State the intended change briefly in the conversation. No separate spec or decision record is needed.
3. Make the smallest correct change and run relevant checks.
4. Review the diff for correctness and scope, then report the changes and verification evidence. Leave Git actions to the maintainer unless explicitly requested.

## Features and substantial changes

Use this workflow for new capabilities, public API changes, major refactors, or infrastructure changes. File count is a useful signal, but scope and risk determine how much planning is needed.

1. **Plan:** use the [feature template](specs/feature-spec.md) to create `docs/specs/<feature>.md`. Define goals, non-goals, acceptance criteria, constraints, and ordered tasks with affected files and checks. Compare reasonable alternatives for nontrivial design decisions. Agree on the approach before implementation; an already approved plan does not need repeated approval.
2. **Implement:** work through one task/phase at a time. Update the active spec if findings change the agreed design; raise material scope changes before implementing them. Record unrelated findings separately instead of expanding the task.
3. **Verify:** run the checks below and compare the result with every acceptance criterion. A passing build alone cannot establish visual or interaction correctness.
4. **Review:** inspect the final diff for regressions, unnecessary complexity, accidental dependency changes, and stale documentation. Update architecture only when the system changes. Record a separate ADR in `docs/decisions/` only when a durable decision needs one; do not create an empty directory or an ADR for routine choices.

## Verification

```sh
npm run verify
```

The script is the executable verification contract. It runs the same checks, in the same order, as `.github/workflows/verify.yml`: generation tests, a non-publishing package-content dry run, website type checking, and the production static build. It stops at the first failure. During iteration, use `npm test`, `npm run site:check`, or `npm run site:build` as appropriate; run the full command before completing code/configuration changes. For documentation-only work, check facts, paths, and links; run the full command when setup or executable instructions change.

The four permanent tests cover block text, text composition, SVG silhouettes, and the image/caption preset. Text runs in Node; SVG checks use real Chromium Canvas/Path2D. The suite does not verify playback, visual parity, keyboard behavior, cleanup, or other browser engines. Review affected interactions in the website playground, including reduced motion and relevant viewport sizes. Record which browsers/checks were actually used; do not infer broader support.

There is no dedicated lint or formatter check. Follow `.editorconfig` and the surrounding code style. Do not install tools, expand the test suite, or remove checks merely to satisfy a generic workflow.

Report the exact checks run and distinguish passing, failing, and unperformed checks. Fix failures caused by the task; report unrelated failures with evidence. Once checks pass, repeat them only after further changes or when unresolved concerns justify it.

## Tool instruction discovery

[AGENTS.md](../AGENTS.md) is the shared instruction source. Start each tool in the repository root; these adapters contain no copied project rules.

- **Codex and Cursor Agent:** use the root `AGENTS.md` directly. No separate editor rule tree is needed for this repository.
- **Claude Code:** [CLAUDE.md](../CLAUDE.md) imports `@AGENTS.md`. This also supports older Claude Code versions that do not discover `AGENTS.md` directly. In a fresh session, use `/memory` to inspect the project instruction files and confirm the shared instructions are included.
- **Gemini CLI:** [.gemini/settings.json](../.gemini/settings.json) sets `context.fileName` to `["AGENTS.md", "GEMINI.md"]`, adding the shared filename while retaining Gemini's default name. In a trusted repository session, use `/memory show` to inspect the loaded instructions and confirm the Nanodes guidance is present.
- **Other tools or ordinary chats:** check their instruction discovery support, or explicitly supply `AGENTS.md` and the relevant task record. Add an adapter only when the tool needs one.

Use a fresh session after adding or changing discovery settings. User/organization configuration, workspace trust, and installed tool versions can affect loading. Distinguish file/configuration validation from confirmation that an authenticated session actually loaded the instructions. Keep personal permissions, credentials, and automatic memory outside these shared adapters.

## Continuing in another session or tool

Start in the same checkout and read [AGENTS.md](../AGENTS.md), the relevant guide, and the active task record. Check the actual branch, commit, and working tree before trusting a checkpoint; it may describe an earlier state. A tool without checkout access needs the relevant files supplied explicitly.

For unfinished feature work, keep this short checkpoint inside the active spec. For a small task, copy it into the next conversation instead of creating another tracking document:

```text
Goal and acceptance criteria:
Branch and base commit:
Modified files and uncommitted work:
Decisions already made:
Checks run and results:
Remaining work or blockers:
Next concrete action:
```

Update the checkpoint at a real handoff, not after every edit. Keep credentials, full transcripts, and generated logs out of it. A handoff describes work; it does not transfer uncommitted code. On another machine, transfer the actual changes separately through a maintainer-controlled Git action or patch.

Stable procedures belong here, current architecture in its guide, product planning in the roadmap, and task state in the active spec. Update the relevant source instead of maintaining duplicate instructions in editor-specific memory files. Harness instruction discovery and tool permissions must be checked separately; readable Markdown alone cannot guarantee automatic loading or enforcement.
