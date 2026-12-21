# BlackBox

**[Open BlackBox](https://donaldtuttle.github.io/BlackBox-app/)** · [Open all three apps](https://donaldtuttle.github.io/R12-app/suite.html)

**[Download R12 Live Recorder for Windows](https://github.com/donaldtuttle/R12-app/raw/refs/heads/main/downloads/R12-Live-Recorder-2.1-Windows.zip)** · [Setup and first experiment](https://github.com/donaldtuttle/R12-app/tree/main/recorder#readme)

## What it is

BlackBox lets you replay a recording one step at a time. With an R¹² simulation, you can pause at a step and try a different input. BlackBox keeps the original run alongside the changed version so you can compare them. It calls this split a *fork*.

## Why it matters

Two runs can look similar at the end even if they took different paths. BlackBox lets you find the first time they chose different targets, then check whether they reached those targets at different times.

## Quick start

1. Open BlackBox and choose **R¹² demo**. You’ll get a 96-step example without needing a file.
2. At step 0, choose **Fork** and **Fork at step 0**. Set **Stimulus after the fork** to **basin**.
3. Under **First divergence**, select **basin selection**. A basin is a target the simulation can move toward. At **step 15**, the original run chooses target 4 and the changed run chooses target 3.
4. Choose **Audit** to save both paths. To reopen them, choose **Native**, then **Load** and select the saved file.

To inspect a recorded AI response, open a Meter recording and try **Next non-top**. It jumps to a moment when the model picked a piece of text that ranked below its first choice.

**Explore the guides** · [R¹² Simulator](https://github.com/donaldtuttle/R12-app#readme) · [BlackBox](https://github.com/donaldtuttle/BlackBox-app#readme) · [AI Meter](https://github.com/donaldtuttle/AI-Meter-app#readme)

## State Dynamics Lab

[State Dynamics Lab](https://donaldtuttle.github.io/state-dynamics-engine/simulator/) runs the simulation. [BlackBox](https://donaldtuttle.github.io/BlackBox-app/#state-dynamics) lets you examine a run. In the Lab, choose **Inspect in BlackBox** at a recorded tick. BlackBox opens on the corresponding step with the whole original run available. You can also choose **Export trace JSON** in the Lab, then **Load** or **State Dynamics** → **Open Lab JSON** in BlackBox.

**Try it without a file**

1. Open **State Dynamics** and choose **Try 96-step demo**. The gold line shows the original run. Three diamonds mark projections at steps 30, 66 and 74. Use **Next projection** to visit each one.
2. Choose **Compare memory** and then **First difference**. At step 13 (Lab tick 14), the replay with recall off first takes a different path. **Projection difference** jumps to step 30.
3. Choose a change and **Fork here** to apply it after the selected step. Both paths keep the recorded pulses. **Original JSON** saves the unchanged input. **Analysis JSON** saves the selected point, check results and comparison details. To replay later, reopen the original file.

The [R¹² Simulator](https://donaldtuttle.github.io/R12-app/) uses `qoft-simulator-session/v1`. The Lab uses `state-dynamics-session/v2`. Both describe twelve coordinates. Each has its own field names, state identifiers and replay checks. Use **R¹² & traces** for the original R¹² workflow.

**Exact replay** means all 14 Lab checks passed. Numerical differences between browsers can prevent an exact replay. When all structural checks and hashes agree and the maximum absolute numerical difference is at most `1e-12`, a nonexact replay opens **read-only**. Charts use the recorded values and the vector is reconstructed locally. Try the browser that created the file for forks. Incomplete, unsupported or materially different files produce an error.

## Local Observatory

[Open Local Observatory](https://donaldtuttle.github.io/BlackBox-app/#observatory) to compare forecasts with the next ten ticks of a simulation. This mode reads Local Observatory files separately from R¹² traces.

1. Choose **Open ZIP or CSV**. Use an original L3-VAL-01 or L3-VAL-02 results ZIP, or a VAL-01 scoring CSV. To try it without a model, open the [synthetic ledger](https://github.com/donaldtuttle/BlackBox-app/blob/main/fixtures/synthetic-ledger.csv) and choose **Download raw file** in the GitHub file toolbar.
2. Select a seed and use the arrow keys to move one forecast at a time. Look for a check mark beside each correct regime prediction. In the sample, choose **All complete** to see Observer A score 98 of 196 on invented data.
3. Choose **R¹² & traces** to return. Switching modes pauses playback and stops folder monitoring.

**Watch folder** reads one run folder containing `manifest.json` in desktop Chrome or Edge. It checks for new calls every two seconds. Choose **Disconnect** to keep the last view. Watching a folder only reads data. It cannot launch an experiment.

The reader checks ZIP file hashes and the supported protocol versions. CSV ledgers have no integrity manifest. A dash marks an unavailable value. **P_Conf** comes from the observer. **Confidence** in the table comes from the model response. Only complete windows count toward accuracy. VAL-01 excludes exploratory seed 0 by default. In VAL-02, C is a deterministic rule. The primary comparison requires a finished, verified archive with all 196 windows. Live and partial views are provisional.

Files are processed locally. Keep real results, ledgers and prompts private. L3-VAL-02B uses a different protocol and is outside this reader’s supported formats.

## Open your experiment in R¹²

In BlackBox, choose **Open R¹² app** on a native simulation. The simulator opens at the selected step with the full run available on the timeline. The suite asks before replacing an existing simulator view. Standalone BlackBox opens a new tab.

An active fork opens as a read-only replay. Choose **Open original run** to work with the original simulation at the same step. Use **Audit** in BlackBox to save both paths. The companion links are for navigation. **New R¹² simulation** starts a fresh example when viewing other recording types.

## Use a recording

Export a JSON session from the [QOSMOS R¹² Simulator](https://donaldtuttle.github.io/R12-app/). In BlackBox, select **Load** and choose the file. BlackBox also reads Dynamics and Agent traces, CSV, JSON and JSONL.

BlackBox processes your selected files locally. Save your work before leaving the page. **Original** returns the original session bytes. **Save input audit** preserves the file you opened. **Audit** creates a new snapshot that includes the original session. Keep sensitive audits private.

An exact replay describes the original session. A fork is an experimental change to a running simulation. BlackBox distinguishes values from the recording from those reconstructed by replay.

**Interpreting a replay.** Seeing two paths diverge shows that recall changed the simulation. The [R¹² memory studies](https://github.com/donaldtuttle/R12-app/tree/main/docs/memory-forecast) separately tested prediction and retrieval. In an [exploratory analysis of saved MF-6 states](https://github.com/donaldtuttle/R12-app/tree/main/docs/memory-forecast/exploratory), all 26 summaries remained available, yet the lookup often chose recent background. The analysis used synthetic R¹² v1 states offline. No personal recording is needed to read the results.

## Audit and replay

Matching state hashes alone cannot establish exact replay. R¹² v1 and [State Dynamics v2](https://github.com/donaldtuttle/state-dynamics-engine/blob/main/docs/TRACE_FORMAT.md#state-hash) use `toFixed(6)` to format the 12 latent coordinates, coherence and either `fluxEnergy` (v1) or `inputStrength` (v2) for each 32-bit FNV-1a state hash. Small numerical differences can disappear in that formatting.

The session JSON retains the original numerical values. For an audit, check the full replay result. BlackBox reconstructs the run from its seed, configuration and input schedule, then compares the recorded fields and hashes. The six decimal places set no tolerance for those comparisons.

## Inspect AI Meter tokens

Choose **Load** and open an R12-local or BlackBox-Meter JSON file. On a phone, choose **Scope**. The **Token Inspector** appears above the charts for recordings with token data.

- Select a token in **Captured output** or move the replay cursor. **Next non-top** jumps to the next step where the selected token scored below the leader.
- Each bar shows the model’s recorded probability for that next token given the actual preceding text. **Other** groups the unlisted probability. **Uncertainty** is one minus the highest probability. Quotes preserve spaces and show line breaks as `\n`.
- **P_Conf** and **Coherence ρ** describe the R¹² observer. Neither tells you whether an answer is correct. Each alternative belongs to one step. Combining alternatives cannot recover a second response or private reasoning.
- **Save token text** exports the captured output and ranked choices for the selected run. A capture limit can leave the last sentence incomplete. Audits and text exports can include sensitive content. Keep these files private.

Meter replay is read-only. It makes no model calls. For multi-run R12-local files, use the run selector. The JSON audit saves the selected run. Keep the original file for the other runs.

## Offline use and reference

To work offline, [download the HTML file](https://github.com/donaldtuttle/BlackBox-app/raw/refs/heads/main/index.html) and open it in a desktop browser. If the file opens as text, use **Download raw file** from [index.html](./index.html) and keep the .html extension.

BlackBox 0.8 uses the unmodified [qoft-calculus reference implementation](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd) under [MPL 2.0](https://github.com/donaldtuttle/qoft-calculus/blob/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd). The HTML includes the dependency notices.

## Rebuild and test

`base.html` is the unmodified compiled release. Do not edit it by hand. `obs/` contains the Observatory reader and mode bar. `v2/` contains the Lab reader and routing code. Run the build from this directory.

```text
python3 build.py
```

That writes `index.html` and refreshes the script hash in the content-security policy. `connect-src` stays `none`.

`generate.py` builds invented fixtures and a test-only page. Do not publish `Synthetic-Only.html`. It uses mock protocol pins so the interface can be tested. A synthetic pass flag is not an experimental result.

```text
python3 generate.py
node test.cjs
node r12.cjs
```

The offline Lab bundle is generated from [three pinned State Dynamics sources](https://github.com/donaldtuttle/state-dynamics-engine/tree/69eb116660069f6871b41b13a868142f2297f794) and the local adapter. See [pack.mjs](./v2/pack.mjs) for the input hashes and original credits. State Dynamics Engine is copyright 2026 Donald Tuttle under [MPL 2.0](https://github.com/donaldtuttle/state-dynamics-engine/blob/69eb116660069f6871b41b13a868142f2297f794/LICENSE). [Origin and attribution](https://github.com/donaldtuttle/state-dynamics-engine/blob/69eb116660069f6871b41b13a868142f2297f794/NOTICE).

See [REGRESSION.md](./REGRESSION.md) for the checks that were actually run.
