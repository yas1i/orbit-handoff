# WAJD Orbit · Verified handoff WH-1

**Research question.** After a connector change, can an integrator identify a wrongly counted delivery with fewer engineering hours than a manual review using the same evidence?

A MATCH means one supplied transfer satisfies the rules below. REVIEW means evidence is missing or conflicting. An invalid file has no verdict. The verifier never issues commands or counts physical inventory.

## Reproduce

Use Node 24 or newer. The verifier and benchmark have no package dependencies.

```sh
node check.mjs --verify sample.json
node benchmark.mjs
node --test test.mjs
```

Start with [sample.json](sample.json). Change the order and event identifiers together, then alter the scanned lot alone. Expect MATCH then REVIEW. Exit codes are 0 for match, 1 for review and 2 for invalid input. The older command without --verify retains the ten-row regression exercise.

## Contract

- Supply one order with transfer, lot, bay, start and end. Each event needs id, transfer, source, status, lot, bay and time. Identifiers use 1–64 ASCII letters, digits, underscores, full stops or hyphens and start with a letter or digit. Timestamps are nonnegative safe integers in the same unit and clock domain. The order window is inclusive.
- Use 0–500 events in observed order. An optional top-level mapping replaces all seven event field names. For example, use {"id":"eventID","transfer":"job","source":"system","status":"state","lot":"batch","bay":"slot","time":"tick"} with those keys in every row. Normalise source and status values before testing.
- Require a single fleet delivered event followed by a station scan for the expected transfer, lot and bay. Reject a mismatch anywhere in the submitted trace. Require a qa pass followed by qa release. QA may precede transport. A later hold, reject or new pass invalidates release. Release without a current pass requires review.
- Ignore identical retries with the same source and ID. Flag conflicting reuse, ambiguous ordering, times outside the window and repeated delivery with a new ID. Missing evidence never produces a match.
- Source roles and completeness are assumed. A forged label, omitted final hold or inaccurate clock can invalidate the conclusion. No live integration, source authentication, quantity reconciliation, multi-transfer splitting or physical verification is claimed. Never supply operational records to the public demo.

## Internal benchmark

[Code and expected labels](benchmark.mjs) · 16 designed patterns × 25 identifier and time variations. Three positive and thirteen negative patterns. The variations test invariance. They do not produce 400 independent observations.

| Decision rule | False matches / 325 | Missed matches / 75 |
|---|---:|---:|
| Delivery report alone | 300 | 0 |
| Delivery plus matching station scan | 225 | 0 |
| In-window delivery, scan, pass and release joined on transfer, lot and bay | 125 | 0 |
| WH-1 | 0 | 0 |

The strongest baseline checks all four event types and the time window but ignores event order, later holds and identity conflicts. They are illustrative rules, not competing products or a customer's measured performance. The same team wrote the rules and labels. A site SQL join or existing MES rule may perform just as well.

## Independent challenge

1. Freeze the repository commit. Have a separate team author 20 fictional transfers, including at least five valid receipts and five cases that must stay unresolved. Record expected decisions and reasons before running the tool. Include at least one novel event ordering.
2. Compare the current manual or scripted process with WH-1 using matched sets. Swap reviewers between sets. Include mapping, investigation and adjudication time. Record invalid inputs separately. Keep the initial answers if the rules change.
3. [Report a reproduction](https://github.com/yas1i/orbit-handoff/issues/3) with commit, method, positive and negative counts, false matches, missed matches, invalid files and one minimal fictional counterexample. Any false match triggers review. No company details or raw production records.
4. A second reviewer should repeat the case on a clean setup. Record disagreement. A trace created by a maintainer stays labelled internal.
