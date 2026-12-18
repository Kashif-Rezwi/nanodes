# Development

Use Plan → Implement → Review, completing one phase before expanding the scope. [AGENTS.md](../AGENTS.md) holds project rules; [architecture](architecture.md) describes the current system; the [roadmap](roadmap.md) records product direction and initial delivery.

## Setup

Use Node.js 24 from `.nvmrc` and npm. With nvm installed, run `nvm use` from the repository root, then:

```sh
npm ci
npm ci --prefix site
npx playwright install chromium
```

Run `npm run dev` for the website at `http://localhost:3000`. After editing `src/`, run `npm run build` to refresh the compiled library consumed by the website. Website start/check/build commands also rebuild the library; output is updated in place so imports remain available during routine rebuilds.

## Small changes

For local, reversible fixes, copy changes, and small refactors that do not change the public API or system design:

1. Check the branch and working tree; identify the requested behavior and affected files.
2. State the intended change briefly in the conversation. No separate spec or decision record is needed.
3. Make the smallest correct change and run the relevant checks below.
4. Review the diff for correctness and scope, then report the changes and verification evidence. Leave Git actions to the maintainer unless explicitly requested.

## Features and substantial changes

Use the [feature template](specs/feature-spec.md) for new capabilities, public API changes, major refactors, or infrastructure changes. Scope and risk determine how much planning is needed.

1. **Plan:** create `docs/specs/<feature>.md` with goals, non-goals, acceptance criteria, constraints, and ordered tasks with affected files/checks. Compare reasonable alternatives for nontrivial decisions. Agree on the approach before implementing; already approved choices need no repeated approval.
2. **Implement:** complete one task/phase at a time. Update the active spec when findings change the design; raise material scope changes before implementing them. Keep unrelated findings outside the task.
3. **Verify:** map results to every acceptance criterion using the checks below.
4. **Review:** inspect the diff for regressions, unnecessary complexity, accidental dependency changes, and stale documentation. Update architecture when the system changes. Add an ADR in `docs/decisions/` only if a durable decision needs a separate record; do not create an empty directory.

## Verification

Choose checks by the affected area:

- **Instructions, documentation, or adapters:** validate facts, links, JSON, import targets, and relevant instruction discovery. Application tests do not prove that a harness loaded its instructions.
- **Website code or styles:** use `npm run site:check` for fast type feedback and `npm run site:build` for the production build. Review affected controls, animation, responsiveness, and reduced motion in the browser.
- **Library, public API, dependencies, build/CI, or release changes:** run the full gate below. Use it for cross-cutting changes or uncertainty about which area is affected.

```sh
npm run verify
```

CI calls this same script. It runs generation and display tests, a package-content dry run, and the production website build, stopping on failure. The production build includes website TypeScript checking, so the full gate omits the separate `site:check` step. Packaging skips lifecycle scripts here because the tests already build the library. Standalone `npm pack` retains its automatic `prepack` build.

Generation tests cover block text, text composition, SVG silhouettes, and the image/caption preset. Text runs in Node and SVG checks use Chromium Canvas/Path2D. Chromium display tests cover attribution, glyph and link activation, tab order, and mount cleanup. Review affected visual and interaction behavior in the browser and record the actual browsers and checks used.

To run the separate playground browser suite against the static website build:

```sh
npm run site:build
npx playwright install chromium firefox webkit
npx playwright test --config site/tests/playwright.config.mjs --browser=all
```

The suite covers editor behavior, raster input, exports, gallery interactions, accessibility and responsive layout. The full CI gate above does not run this separate suite.

There is no dedicated lint or formatter command; follow `.editorconfig` and the surrounding code style. Report exact commands/results and any unperformed checks. Fix failures introduced by the task; report unrelated failures separately. Repeat passing checks only after further changes or to resolve a concrete concern.

## Tool instruction discovery

Start each tool in the repository root. [AGENTS.md](../AGENTS.md) is the shared instruction source.

- **Codex and Cursor Agent:** discover the root `AGENTS.md` directly.
- **Claude Code:** [CLAUDE.md](../CLAUDE.md) imports `@AGENTS.md`, including for older versions without native discovery. In a fresh session, use `/memory` to inspect project instructions.
- **Gemini CLI:** [.gemini/settings.json](../.gemini/settings.json) adds `AGENTS.md` while retaining the default `GEMINI.md` filename. In a trusted repository session, use `/memory show` to confirm the loaded guidance.
- **Other tools or ordinary chats:** check discovery support or explicitly supply the shared instructions and task record. Add an adapter only when needed.

Use a fresh session after discovery settings change. Tool versions, workspace trust, and user/organization settings can affect loading; distinguish configuration checks from live-session confirmation. Keep personal permissions, credentials, and automatic memory outside shared adapters.

## Continuing in another session or tool

Read `AGENTS.md`, the relevant guide, and the active task record. Verify the actual branch, commit, and working tree before trusting an earlier checkpoint. A tool without checkout access needs the relevant files supplied explicitly.

Keep this checkpoint in the active feature spec; for a small task, copy it into the next conversation instead of creating another tracking file:

```text
Goal and acceptance criteria:
Branch and base commit:
Modified files and uncommitted work:
Decisions already made:
Checks run and results:
Remaining work or blockers:
Next concrete action:
```

Update it at a real handoff, not after every edit. A checkpoint describes work; it does not transfer uncommitted code. On another machine, transfer the actual changes through a maintainer-controlled Git action or patch. Update the relevant project document instead of duplicating it in editor-specific memory files.
