# BlackBox

**[Open BlackBox in your browser](https://donaldtuttle.github.io/BlackBox-app/)**

Explore a simulation recording one step at a time. Compare a replay with the original, change an input or setting, and see where the two paths first diverge. BlackBox runs in your browser without an account or installation.

**Companion apps**  ·  [R¹² Simulator](<https://donaldtuttle.github.io/R12-app/>)  ·  [AI Meter](<https://donaldtuttle.github.io/R12-app/meter/>)

The app links open a separate tab. Your recording stays in BlackBox. To inspect an R¹² simulation, export its session JSON and choose **Load** here.

[Open the complete suite in one tab](https://donaldtuttle.github.io/R12-app/suite.html) · [Original QOFT simulator](https://donaldtuttle.github.io/qoft-calculus/simulator/)

## Try the demo

1. Choose **R¹² demo** to generate a 96-step example on your device.
2. At step 0, choose **Fork** and **Fork at step 0**. Change **Stimulus after the fork** to **basin**.
3. Under **First divergence**, select **basin selection**. At step 15 the baseline chooses basin 4 and the branch chooses basin 3.
4. Choose **Audit** to save your experiment. To reopen it, return to **Native**, select **Load**, and choose the saved file.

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
