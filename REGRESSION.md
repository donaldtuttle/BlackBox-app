# BlackBox and Local Observatory regression checks

20 December 2026 · Integration against [BlackBox 0.8 at 7d805b7](https://github.com/donaldtuttle/BlackBox-app/commit/7d805b7eedab26c1531cf109b432f7ca5e486de1)

`base.html` matches that commit's `index.html` byte for byte (git blob `98ddbc9d85602e4fb253e401aeceb2e43ed65cf9`). The compiled R¹² bundle was not rewritten. Observatory is `obs/reader.js`, `obs/ui.js`, and `obs/panel`, inserted by `build.py`.

## What changed

- A mode bar switches between R¹² & traces and Local Observatory. `#observatory` opens Observatory. Leaving the mode clears that hash.
- Observatory uses the existing page tokens (`--color-bg`, `--color-accent`, `--color-warn`, `--color-info`, IBM Plex). The companion links and mode bar occupy separate rows above the player.
- Opening Observatory pauses an R¹² or trace playback that is already running, and stops keyboard playback from crossing modes.
- Production protocol pins are unchanged. A synthetic protocol ZIP is rejected before scoring.
- Missing ledger fields stay null. A dash marks missing values, including absent event counts and flags. Model confidence and P_Conf stay separate.
- Incomplete windows are excluded from `score()`. The primary line stays withheld for partial and live snapshots.

## Commands actually run

Run these commands in the repository root with Python 3.10+ and Node.js 24.

```text
python3 build.py
python3 generate.py
node test.cjs
node r12.cjs
```

The reader tests passed.

- Content-security policy hashes match both inline scripts.
- Synthetic VAL-01 full: 196 complete windows, 392 calls. Production reader rejects the same bytes with `Unexpected protocol`.
- Synthetic VAL-02 full: 196 windows, 588 calls. Summary `Noncollapsing B − A · +33.33 pp`.
- Synthetic VAL-02 partial: 13 complete windows, 41 calls, primary withheld. Call 41 is a token-limit failure.
- Corrupt archive fails the checksum check. A truncated ZIP is rejected.
- Growing `model-calls.jsonl` slices, including a partial last line, withhold the primary result.
- Synthetic ledger: 196 rows.

The R¹² replay tests passed.

- The Observatory page's original script is identical to `base.html`.
- `createSession({seed:"83", runId:"blackbox-demo"}).stepMany(96)` reloads as `EXACT REPLAY`, max absolute error 0, no discrete mismatches. Forks stay enabled.

## Local browser checks

The production page and the separate test page were checked in headless Chromium 149 and WebKit 26.5 at 1280×800 and 390×844. No unexpected network requests or console errors were observed. The browser checks used an external local test harness. The commands above cover the reader and replay tests only.

- Production page rejects the synthetic ZIP and reads the synthetic ledger: 196/196, drift and P_Conf shown as dashes, no integrity manifest.
- Arrow keys move one window. Space plays when focus is not already on a control.
- Switching back to traces clears `#observatory`.
- R¹² demo shows `EXACT REPLAY` and maximum error `0.00e+0`.
- Fork at step 0, stimulus `basin`: basin selection at step 15 is reconstructed baseline basin 4 (recall) versus counterfactual basin 3 (tension).
- Synthetic page: VAL-01 all-complete observer A is 98/196. VAL-02 seed 202 filters. Partial run names call 41. Corrupt ZIP does not replace the open partial view.
- Neither viewport grows the page wider than the screen. The forecast table scrolls inside its section.

The desktop integration checks used local copies of the public apps and synthetic data in both browsers.

- The R¹² transport paused when Observatory opened. Arrow keys moved the forecast without moving the underlying recording.
- Saving and reopening the fork audit preserved the original bytes and restored the branch. The simulator reopened step 15 with the same original and branch state hashes.
- Standalone reports with a fork and embedded reports from a 128-step simulator run downloaded as PDF, Markdown and JSON. Replay was exact.
- AI Meter transferred 160 of 160 synthetic tokens into Token Inspector. **Next non-top** selected step 4.
- In Chromium, an automated substitute for the folder picker returned a temporary browser directory. The reader requested read-only access, advanced from 5 to 15 calls, ignored an unfinished line and retained the 15-call snapshot after disconnecting.

## Verification limits

- `python3 live.py` with a real directory picker. The operating system permission dialog and a physical phone were outside the automated checks.
- No private L3 archive and no private ledger. Only invented data was used in these checks.
- No second, independent R¹² runtime. `comparison.independentReference` remains untested, as in the previous release.
- `Synthetic-Only.html` was used only as a local test page. It is excluded from publication.

## Limits

This repository distributes the compiled HTML release. Rebuilding `index.html` from an older component tree would drop the 96-step demo, reports, save-input audit, and the simulator link. Observatory is therefore a wrapper around the current bundle. The readable diff is `obs/`. `index.html` is the build output.
