# Impeccable usage log

Session of 2026-12-16, CrossDocQ (project 1 of 3).

## What ran

- `impeccable context` in `~/contextmax/CrossDocQ`: resolved project root, no
  PRODUCT.md at the time, incumbent visual implementation detected.
- Direction roll: `impeccable concept-seed --scope surface --mode operate`
  (after the required telemetry question was answered by the user).
  Dealt indices 4, 5, 3; the user locked index 4 (boarding pass + gate board).
- `impeccable surface-brief write src/pages/index.tsx` with the direction
  contract (THESIS, OWN-WORLD, STORY, FIRST VIEWPORT, FORM, FINISH).
- `impeccable first-viewport http://localhost:3000 --thesis ... --action ...`
  at 1440x900 and 390x844: all fold, gap and action checks pass.
- `impeccable detect --json src`: no findings.
- Finish review: delegated to an independent subagent (the harness does not
  ship Impeccable's own reviewer agent).

## Artifacts written in the project

- `PRODUCT.md` (inferred from the brief, labeled where inferred)
- `DESIGN.md` (token-bearing, from the built UI)
- `.impeccable/surfaces/src-pages-index-tsx.md` (surface brief + contract)
- `.impeccable/review/desktop.png`, `mobile.png` (captures)

## Tooling installed on the VPS for this

- Skill at `~/.config/opencode/skills/impeccable` (from
  github.com/pbakaus/impeccable, Apache-2.0), command
  `~/.config/opencode/commands/impeccable.md`.
- Engine `0.1.51` at `~/.impeccable/bin/0.1.51/impeccable`, downloaded from the
  project's GitHub release and verified against the repo's
  `engine-checksums.txt` (sha256 match) before execution.
- Chromium (apt) for the headless captures.

## Cleanup (with the rest of the VPS plan)

- Keep the skill if useful; otherwise remove
  `~/.config/opencode/skills/impeccable`, `~/.config/opencode/commands/impeccable.md`
  and `~/.impeccable/`.
- Chromium can be purged after the visual checks are done.
