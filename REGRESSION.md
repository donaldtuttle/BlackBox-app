# Observatory regression

Date: 2026-12-20. Branch target: `main` at `f23a0a9e6231dd75f96735e20e86b74f3d352528`. Not merged.

`base.html` matches that commit's `index.html` byte for byte (git blob `e2be5a20d6124309a93e5a4c163392f262187459`). The compiled R¹² bundle was not rewritten. Observatory is `obs/reader.js`, `obs/ui.js`, and `obs/panel`, inserted by `build.py`.

## What changed

- A mode bar switches between R¹² & traces and Local Observatory. `#observatory` opens Observatory. Leaving the mode clears that hash.
- Observatory uses the existing page tokens (`--color-bg`, `--color-accent`, `--color-warn`, `--color-info`, IBM Plex). It is not a separate mint/navy skin.
- Opening Observatory pauses an R¹² or trace playback that is already running, and stops keyboard playback from crossing modes.
- Production protocol pins are unchanged. A synthetic protocol ZIP is rejected before scoring.
- Missing ledger fields stay null. The screen shows a dash, not zero. Model confidence and P_Conf stay separate.
- Incomplete windows are excluded from `score()`. The primary line stays withheld for partial and live snapshots.

## Commands actually run

From the integration directory, after the palette and keyboard edits:

```text
python3 build.py
python3 generate.py
node test.cjs
node r12.cjs
```

`node test.cjs` passed:

- Content-security policy hashes match both inline scripts.
- Synthetic VAL-01 full: 196 complete windows, 392 calls. Production reader rejects the same bytes with `Unexpected protocol`.
- Synthetic VAL-02 full: 196 windows, 588 calls. Summary `Noncollapsing B − A · +33.33 pp`.
- Synthetic VAL-02 partial: 13 complete windows, 41 calls, primary withheld. Call 41 is a token-limit failure.
- Corrupt archive fails the checksum check. A truncated ZIP is rejected.
- Growing `model-calls.jsonl` slices, including a partial last line, withhold the primary result.
- Synthetic ledger: 196 rows.

`node r12.cjs` passed:

- The Observatory page's original script is identical to `base.html`.
- `createSession({seed:"83", runId:"blackbox-demo"}).stepMany(96)` reloads as `EXACT REPLAY`, max absolute error 0, no discrete mismatches. Forks stay enabled.

Browser, desktop 1280×800 and mobile 390×844, no console errors:

- Production page rejects the synthetic ZIP and reads the synthetic ledger: 196/196, drift and P_Conf shown as dashes, no integrity manifest.
- Arrow keys move one window. Space plays when focus is not already on a control.
- Switching back to traces clears `#observatory`.
- R¹² demo shows `EXACT REPLAY` and maximum error `0.00e+0`.
- Fork at step 0, stimulus `basin`: basin selection at step 15 is reconstructed baseline basin 4 (recall) versus counterfactual basin 3 (tension).
- Synthetic page: VAL-01 all-complete observer A is 98/196. VAL-02 seed 202 filters. Partial run names call 41. Corrupt ZIP does not replace the open partial view.
- Neither viewport grows the page wider than the screen. The forecast table scrolls inside its section.

## Not run

- `python3 live.py` with a real directory picker. The folder reader is covered by `test.cjs` using stand-in directory handles: partial lines, withheld primary, and growing logs. A headed permission prompt was not granted here.
- No private L3 archive and no private ledger. Nothing in this branch is an original experimental result.
- No second, independent R¹² runtime. `comparison.independentReference` remains untested, as in the previous release.
- `Synthetic-Only.html` was used only as a local test page. It is not in this branch.

## Limits

This repository is the compiled HTML release, not a React source tree. Rebuilding `index.html` from an older component tree would drop the 96-step demo, reports, save-input audit, and the simulator link. Observatory is therefore a wrapper around the current bundle. The readable diff is `obs/`. `index.html` is the build output.
