# NN. Feature name

Status: draft | approved | done
Branch: feature/<short-kebab-name>
Date: YYYY-MM-DD

## Goal

One or two sentences: what the user can do after this, and why.

## Context

What exists today that this builds on (files, earlier plans by file name), and the docs or skills read.

## Decisions

Answers the user gave, then defaults picked (marked "default").

## Scope

- In:
- Out (for later):

## Screens, API and design

Screens and routes, API calls (routes used, query keys, cache invalidation), states (loading, error, empty), proposed new tokens (name, value, where used), assets needed. Note any backend change this depends on.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. Step. Files: ... Tests: ... Commit: `feat(scope): ...`
2. ...

## Tests

- Unit: rules covered and the spec files.
- End-to-end: only if this is an agreed critical flow; name the scenarios.

## Verification

Commands to run and what each should show (typecheck, lint, unit tests, Maestro flow if any, `smoke --android` screenshot compared with the design).

## Result

Filled in at close-out: what shipped, what differed from the plan, what is left.
