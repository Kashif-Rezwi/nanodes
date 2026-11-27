# Nanodes agent instructions

Nanodes is a TypeScript/ESM glyph-animation library with zero runtime or framework peer dependencies. `src/` contains the library; `site/` is the independent Next.js website and playground.

## Commands

Use Node.js 24 (`.nvmrc`) and npm from the repository root. Install dependencies and Chromium using the [setup guide](docs/development.md#setup).

- `npm run dev`: start the website.
- `npm run build`: refresh `dist/` after editing library source.
- `npm test`: build and run the generation tests.
- `npm run site:check`: check website types independently.
- `npm run site:build`: build the website, including TypeScript checking.
- `npm run verify`: full verification; CI uses this same command.

## Working rules

- Follow Plan → Implement → Review using the [development workflow](docs/development.md). Read only the guidance relevant to the task.
- Check `pwd`, the branch, and working-tree status before edits. Work on `develop`, preserve existing changes, and create another branch/worktree only when requested. Validate historical notes against source and Git state.
- Stay within the requested scope. Preserve glyph output and visual behavior; avoid speculative abstractions and unrelated cleanup.
- Keep text preparation server-friendly and browser-only sampling/mounting separate. Framework code, demo assets, and website dependencies belong in `site/`, the only playground.
- Preserve zero runtime/peer dependencies for the library and keep test infrastructure focused. New dependencies, tooling, CI/deployment changes, and broader test coverage must be justified by the authorized task.
- Edit source instead of generated `dist/`, `site/.next/`, or `site/out/`; keep generated artifacts, credentials, and machine-specific settings untracked.
- Do not stage, commit, push, merge, publish, deploy, or bump a release version unless explicitly requested. Leave changes for maintainer review; draft Git commands only when asked.

## Verification

Choose checks by the changed area using [the verification guide](docs/development.md#verification). Library/API/build/release changes require `npm run verify`; instruction-only edits need configuration, reference, and discovery checks. Report actual results and unperformed checks. Review affected visual/interaction behavior in the browser; generation tests do not establish UI correctness. Do not weaken checks to obtain a pass.

## Documentation

Keep project rules here; detailed procedures and active task state belong in their respective documents. Harness adapters load this file instead of copying it.

- [Development](docs/development.md): setup, work loops, verification, and handoffs.
- [Architecture](docs/architecture.md): modules, data flow, and lifecycle boundaries.
- [README](README.md): public API, defaults, styling, and installation.
- [Integration guide](docs/integrations.md): consumer framework lifecycle examples.
- [Roadmap](docs/roadmap.md): product direction and completed initial-delivery records.
- [Feature template](docs/specs/feature-spec.md): planning substantial changes.
