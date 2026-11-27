<!-- ai-dev-workflow:managed v1 -->
# Nanodes agent instructions

## Project and layout

Nanodes is a TypeScript/ESM library for animated block text and SVG silhouettes. It has zero runtime or framework peer dependencies. The Next.js landing page and playground are a separate app in `site/`.

- `src/`: public API, text/SVG preparation, display controller, transitions, and scoped CSS.
- `site/`: website components, demo content, styling, and its own dependency manifest/lockfile.
- `tests/`: four focused generation checks; Node for text, Chromium for SVG sampling.
- `scripts/`: library build and the browser-test fixture server.
- `dist/`, `site/.next/`, `site/out/`: generated output; edit source files instead.

## Setup and commands

Use Node.js 24 (`.nvmrc`) and npm. Run commands from the repository root.

- `npm ci`: install library development dependencies.
- `npm ci --prefix site`: install website dependencies.
- `npx playwright install chromium`: install the test browser once.
- `npm run dev`: start the website at `http://localhost:3000`.
- `npm run build`: rebuild the library after editing `src/`.
- `npm test`: run the four generation checks, building the library first.
- `npm run site:check`: check website types, building the library first.
- `npm run site:build`: build the static website, building the library first.
- `npm run verify`: run tests, package-content dry run, website type check, and production build in CI order; stop on failure.

## Workflow and verification

Follow Plan → Implement → Review, one phase at a time. Use the small-change or feature workflow in [the development guide](docs/development.md).

- Confirm the checkout with `pwd`, `git branch --show-current`, and `git status --short` before edits. Use `develop`; preserve existing changes. Do not create another branch or worktree unless requested.
- Read only the documentation relevant to the task. Validate historical notes against source and Git state; local origin refs may be stale.
- Run relevant checks while iterating and `npm run verify` before completing code/configuration work. For documentation-only changes, verify facts, paths, and links; also run `verify` when setup or command instructions change.
- Automated checks cover generation only. Review animation, controls, responsiveness, and reduced motion in the browser when those behaviors change.
- Report commands actually run, results, and any checks not completed. Do not weaken checks to obtain a pass.
- Preserve the focused test suite; add coverage when changed behavior warrants it, and justify new test infrastructure before introducing it.

## Boundaries

- Stay within the requested scope and preserve the established glyph output and visual behavior. Avoid speculative abstractions and unrelated cleanup.
- Keep browser-only sampling and mounting separate from pure, server-friendly text preparation. Keep framework code and demo assets in `site/`.
- Keep zero runtime/peer dependencies for the library. New tooling/dependencies and CI/deployment changes must be part of the authorized scope.
- Match the file's existing style and `.editorconfig`; no dedicated lint or formatter command is configured.
- Do not stage, commit, push, merge, publish, deploy, or bump a release version unless explicitly requested. Leave changes for maintainer review; draft commit commands only when asked.
- Keep credentials and machine-specific settings out of tracked files. Repository instructions guide behavior; they do not grant tool permissions.
- Do not restore `.reference`, a second example app, generated archives/screenshots, or broad verification infrastructure without a concrete requirement.

## Documentation map

This file is the shared agent instruction source. Keep detailed procedures and active task state in the documents below; tool-specific adapters should import this file rather than copy its rules.

- [Development](docs/development.md): setup, work loops, verification, and session handoffs.
- [Architecture](docs/architecture.md): current modules, contracts, and website integration.
- [Roadmap](docs/roadmap.md): product priorities, phase criteria, and historical release/integration records.
- [README](README.md): public API, styling, limitations, and installation.
- [Integration guide](docs/integrations.md): consumer framework lifecycle examples.
- [Feature template](docs/specs/feature-spec.md): starting point for substantial changes; not an active task.
