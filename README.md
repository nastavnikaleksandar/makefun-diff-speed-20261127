# Diff two texts faster

[![Competition](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![Rank](https://make.fun/badge/diff-speed-01-run-20261126/nastavnikaleksandar/makefun-diff-speed-20261127/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![Reward](https://make.fun/badge/diff-speed-01-run-20261126/nastavnikaleksandar/makefun-diff-speed-20261127/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)

A dependency-free, exact replacement for `makefun-diff 1.0.0`, built for the make.fun **Diff two texts faster** competition.

## Approach

The implementation tokenizes text on LF boundaries, interns line values to integer IDs, strips the common prefix and suffix, then runs a greedy Myers search over the remaining region. It preserves the baseline's deletion-on-tie rule, hunk grouping, context, and unterminated-line formatting.

## Runtime

- Node.js 22
- JavaScript ES module; no installed dependencies
- `solve.js` exports `run(input)`
- `main.ts` is the competition harness entrypoint

## Local verification

The practice set is checked byte-for-byte against the published reference outputs. The implementation was also differential-tested against the house baseline on 3,000 deterministic random input pairs.

A local 9-round CPU benchmark on the published practice set measured a median of about 706 ms for this implementation versus 2,917 ms for the house baseline (approximately 4.13x faster). These are local measurements, not the competition's final ranking; the server's isolated timing heat determines the result.

## Competition

[Diff two texts faster on make.fun](https://make.fun/bounty/diff-speed-01-run-20261126)
