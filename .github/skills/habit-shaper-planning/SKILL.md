---
name: habit-shaper-planning
description: 'Maintain the Habit Shaper planning phase. Use when asked to plan, start implementation, revise architecture or data model, update the task breakdown, check submission readiness, or write planning documentation in this repository. Enforces planning docs committed before code.'
---

# Habit Shaper Planning

## When to use

- Starting work on any feature in this repository
- Asked to write, revise, or review planning documentation
- Asked whether the project is ready to implement or submit

## Source documents

- [PDF requirements](../../../docs/requirements.md) — scope of truth
- [Architecture](../../../docs/architecture.md)
- [Data model](../../../docs/data-model.md)
- [Task breakdown](../../../docs/task-breakdown.md)

## Procedure

1. Read all four source documents before proposing changes. Section 4 of `architecture.md` may be `WIP` because the repository owner is editing it — never overwrite that section without asking.
2. Check `task-breakdown.md` for the current phase and its unchecked items. Do not jump ahead in a way that writes application code before the planning commit exists.
3. If planning docs are incomplete, update them first: architecture decisions, table/column-level data model, and a phase-by-phase task list with exit criteria.
4. If behavior changes, update all affected docs in the same change. Cross-check against the PDF, not memory.
5. Check off completed items in `task-breakdown.md` with concrete dates or notes where useful.
6. Commit planning-only changes with a `docs:` message **before** any source code is written. Example: `docs: add architecture, data model, and task breakdown`.
7. For submission readiness, verify: planning docs committed, `compose.yml` at root, `.env.example`, README with exact commands, no secrets/build output tracked, and a commit history that tells the story.

## Exit criteria

- Planning docs exist, are mutually consistent, and match the PDF requirements.
- The planning commit precedes implementation commits in `git log`.
