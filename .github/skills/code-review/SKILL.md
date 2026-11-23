---
name: code-review
description: 'Review Habit Shaper changes against the PDF requirements and quality bar. Use when reviewing a diff, pull request, or implementation completeness before submission; checks feature coverage, Fastify SSR conventions, streak correctness, data model consistency, security, Docker runtime, and git history.'
---

# Habit Shaper Code Review

## When to use

Reviewing a diff or PR, checking completeness before submission, or asked "is this ready?".

## Baseline

Compare against [requirements](../../../docs/requirements.md), [architecture](../../../docs/architecture.md), [data model](../../../docs/data-model.md), and [task breakdown](../../../docs/task-breakdown.md). Use the repo-wide instructions in `.github/copilot-instructions.md`.

## Review checklist

**Feature completeness**

- Build habits: create, daily completion, consecutive-day streak, weekly completion rate with missed days.
- Break habits: create, clean-day streak counting (Day 1, Day 2, …), reset on relapse with history preserved.
- Goals: add, edit, remove; each linked to a build or break habit.
- Auth: register/login with email and password; no email verification required.

**Code and architecture**

- Single Fastify + `@fastify/react` SSR app, React UI, TypeScript target, MySQL.
- Streak/summary logic is pure and in `domain/`, with table-driven tests for edge cases.
- API routes use Zod validation, user-scoped queries, `404` for foreign IDs, and generic error responses.
- SSR data comes from `getData` and `client/context.ts`; no duplicate streak math in components.
- Schema matches `data-model.md`; migrations are ordered and run on first boot.

**Delivery and security**

- Root `compose.yml` starts everything with `docker compose up`; no local toolchain needed.
- `.env.example` has placeholders; secrets, `node_modules`, and build output are not tracked.
- README documents exact commands and required variables.
- Commit messages are meaningful and planning docs precede code in history.

## Output format

Report findings by severity (`blocker`, `major`, `minor`, `nit`) with file paths and a concrete fix for each. Distinguish "not implemented yet" from "implemented incorrectly". Do not modify code unless explicitly asked.
