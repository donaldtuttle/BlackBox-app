# BlackBox

**[Open BlackBox in your browser](https://donaldtuttle.github.io/BlackBox-app/)**

Explore a simulation recording one step at a time. Compare a replay with the original, change an input or setting, and see where the two paths first diverge. BlackBox runs in your browser without an account or installation.

Local Observatory is a second mode in the same page. It replays an L3-VAL-01 or L3-VAL-02 launcher ZIP, or a VAL-01 scoring ledger CSV. It does not convert those records into R¹².

## Try the demo

1. Choose **R¹² demo** to generate a 96-step example on your device.
2. At step 0, open **fork** and choose **Fork at step 0**. Change **Stimulus after the fork** to **basin**.
3. Under **First divergence**, select **basin selection**. At step 15 the baseline chooses basin 4 and the branch chooses basin 3.
4. Choose **Audit** to save your experiment. To reopen it, return to **Native**, select **Load**, and choose the saved file.

## Local Observatory

Choose **Local Observatory**, or open the page with `#observatory`.

- **Open ZIP or CSV** reads one original launcher archive or a VAL-01 ledger. The file is not executed and is not uploaded.
- **Watch folder** is read-only. Desktop Chrome or Edge can follow `manifest.json` in one run directory. Disconnect keeps the last snapshot.
- Playback, the seed filter, and the score subset stay in this mode. Space and the arrow keys do not move an R¹² trace while Observatory is open.
- A dash means the field was not in the file. It is not a zero. **P_Conf** is recorded reflex confidence. **Confidence** in the table is the model reply.
- Scores use complete windows only. The primary result stays withheld unless the run is a finished engineering pass with 196 complete windows.
- VAL-01 seed 0 is exploratory. The validation filter excludes it. VAL-02 condition C is deterministic.

Mock protocol archives are rejected. That is intentional.

## Use a recording

Export a JSON session from the [QOSMOS R¹² Simulator](https://donaldtuttle.github.io/qoft-calculus/simulator/). In BlackBox, select **Load** and choose the file. BlackBox also reads Dynamics and Agent traces, CSV, JSON and JSONL.

BlackBox processes your selected files locally. Save your work before leaving the page. **Original** returns the original session bytes. **Save input audit** preserves the file you opened. **Audit** creates a new snapshot that includes the original session. Keep sensitive audits private.

An exact replay describes the original session. A fork is an experimental change to a running simulation. BlackBox distinguishes values from the recording from those reconstructed by replay.

## Offline use and reference

To work offline, [download the HTML file](https://github.com/donaldtuttle/BlackBox-app/raw/refs/heads/main/index.html) and open it in a desktop browser. If the file opens as text, use **Download raw file** from [index.html](./index.html) and keep the .html extension.

BlackBox 0.7 uses the unmodified [qoft-calculus reference implementation](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd) under [MPL 2.0](https://github.com/donaldtuttle/qoft-calculus/blob/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd). The HTML includes the dependency notices.

## Rebuild

`base.html` is the unmodified compiled release. Do not edit it by hand. `obs/` is the Observatory addition. From this directory:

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

See [REGRESSION.md](./REGRESSION.md) for the checks that were actually run.
