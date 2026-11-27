# make.fun bounty task: Diff two texts faster

Competition slug: `diff-speed-01-run-20261126`
Official brief: https://make.fun/bounty/diff-speed-01-run-20261126
Reward pool: $100 USDC, ten paid places at $10 each, free entry.
Deadline: 2026-11-29 06:07 UTC.

## Goal

Build a faster, exact drop-in replacement for makefun-diff 1.0.0. The competition kit is in ../diff-speed-01-run-20261126-kit. Read its RULES.txt, competition.yaml, kit.json, baseline source, and practice inputs before implementing.

## Exact behavior

- Split text only after LF (\n); CR remains part of a line; a final unterminated line is a line.
- Compare exact JavaScript UTF-16 code units, including newline presence.
- Keep the common prefix, then common suffix; between them use the specified greedy Myers algorithm.
- On equal delete/insert reach, choose deletion. Never prune edge diagonals; follow equal runs fully.
- Match patch headers, hunk positions, context, operation order, and final unterminated-line marker byte-for-byte.
- Identical texts output only the first line.

## Deliverables

- `solve.js`: dependency-free ES module exporting `run(input)`.
- `main.ts`: Node 22 harness entrypoint.
- Root MIT LICENSE; preserve the make.fun anchor and build history.

## Constraints

- Node 22; JavaScript/TypeScript source only; no installed dependencies.
- Each case is independent; do not cache between cases.
- Exact correctness is mandatory before speed counts.
- No paid APIs, external model APIs, subscriptions, paid services, wallet funding, entry fees, or blockchain transactions.
- Do not expose or copy wallet keypair material.
- Do not submit a weak or untested entry.

## Submission

- This competition's published `submission_rule.transcripts_required` is `false`; its RULES.txt explicitly says the transcript gate is optional. Do not claim a transcript bundle is mandatory.
- A GitHub repository entry must be public, belong to the linked account, and have been created after the competition opened.
- The submitted commit must include the three live make.fun README badges with the owner and repository filled in, plus the required GitHub About website and `makefun` topic.
- Use the kit's CLI for local checks, grading, and submission. Do not submit until the final source, tests, repository, and checks are verified.
