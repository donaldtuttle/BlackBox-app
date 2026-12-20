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

**Explore the guides** · [R¹² Simulator](https://github.com/donaldtuttle/R12-app#readme) · [BlackBox](https://github.com/donaldtuttle/BlackBox-app#readme) · [AI Meter](https://github.com/donaldtuttle/R12-app/tree/main/meter#readme)

## Open your experiment in R¹²

In BlackBox, choose **Open R¹² app** on a native simulation. The simulator opens at the selected step with the full run available on the timeline. The suite asks before replacing an existing simulator view. Standalone BlackBox opens a new tab.

An active fork opens as a read-only replay. Choose **Open original run** to work with the original simulation at the same step. Use **Audit** in BlackBox to save both paths. The companion links are for navigation. **New R¹² simulation** starts a fresh example when viewing other recording types.

## Use a recording

Export a JSON session from the [QOSMOS R¹² Simulator](https://donaldtuttle.github.io/R12-app/). In BlackBox, select **Load** and choose the file. BlackBox also reads Dynamics and Agent traces, CSV, JSON and JSONL.

BlackBox processes your selected files locally. Save your work before leaving the page. **Original** returns the original session bytes. **Save input audit** preserves the file you opened. **Audit** creates a new snapshot that includes the original session. Keep sensitive audits private.

An exact replay describes the original session. A fork is an experimental change to a running simulation. BlackBox distinguishes values from the recording from those reconstructed by replay.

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
