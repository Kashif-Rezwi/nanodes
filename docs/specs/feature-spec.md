<!-- ai-dev-workflow:managed v1 -->
# Feature specification template

Copy this file to `docs/specs/<feature>.md` for a substantial change. Replace the guidance with concrete requirements and remove sections that add no value. Follow the [development workflow](../development.md); small reversible changes do not need a spec.

## Goal

Describe the user-visible outcome and why it is needed.

## Non-goals

Identify related capabilities and cleanup that are explicitly outside this change.

## Acceptance criteria

- [ ] State an observable outcome and how it will be checked.
- [ ] State the compatibility or visual behavior that must be preserved.

## Constraints

Record relevant API, browser/SSR, dependency, performance, asset, and scope boundaries. Link existing architecture or API documentation instead of copying it.

## Approaches and decision

Compare reasonable alternatives for nontrivial design decisions: benefits, costs, compatibility, and risks. Record the chosen approach and its rationale. Agree on that approach before implementation; already approved choices do not require another approval.

## Implementation plan

Break the change into ordered tasks or phases. For each, name the affected files, intended behavior, and verification. Complete and review one phase before starting the next.

- [ ] Describe a concrete task, affected files, and completion check.

## Verification and review

Map each acceptance criterion to an automated or manual check. Include `npm run verify` and any necessary browser review; record actual results as work proceeds. Keep unrelated verification failures separate from failures introduced by this change.

## Risks and rollback

Describe realistic failure modes and how to reverse the change without disturbing unrelated work. Record a separate ADR only if a durable decision needs one.

## Handoff checkpoint

Use this section only when unfinished work crosses sessions or tools; otherwise remove it. Record the goal, branch/base commit, modified files, decisions, checks/results, remaining work, and next action using the [handoff format](../development.md#continuing-in-another-session-or-tool).
