# Orbit Handoff
**[Play on Hugging Face](https://huggingface.co/spaces/yasirawan/orbit-handoff) · [GitHub Pages](https://yas1i.github.io/orbit-handoff/) · [Community discussion](https://github.com/yas1i/orbit-handoff/discussions/5)**

| Case | Task | Success condition |
|---|---|---|
| [01 The Last Tote](https://yas1i.github.io/orbit-handoff/#1) | Verify receipt | 10 correct decisions |
| [02 The Missing Batch](https://yas1i.github.io/orbit-handoff/#2) | Explain ERP variances | Reconcile six bins |
| [03 The Blind Camera](https://yas1i.github.io/orbit-handoff/#3) | Compare two camera records | Resolve seven units |
| [04 The Blocked Aisle](https://yas1i.github.io/orbit-handoff/#4) | Schedule competing fleets | Five on time, no denials |
| [05 The Silent Machine](https://yas1i.github.io/orbit-handoff/#5) | Classify data continuity | 11 correct decisions |
| [06 The Midnight Shift](https://yas1i.github.io/orbit-handoff/#6) | Optimise 480 simulated minutes | At least 580 good units within 85 kWh |
| [07 The Universal Connector](https://yas1i.github.io/orbit-handoff/#7) | Map synthetic JSON | Ten exact rows, one receipt |

Open index.html locally or use either hosted site. Completed runs are kept in browser storage where allowed, up to 30 attempts. Export JSON to compare approaches. The simulation does not connect to any devices. The camera case compares metadata, not pixels. A passing connector example demonstrates agreement with one published trace only.

Build with node build.mjs after editing src/. Run node --test test.mjs. The optional UI check uses jsdom 26 and node ui-test.cjs. No runtime dependencies. The original single-case page remains available as [original.html](original.html).

## Where this began

A few photos of an old delivery robot started this project. We were trying to get a small ZIP file off its Android screen. The robot could tell us how much charge it had and show us a list of files. What we really wanted to know was whether another system could understand what the robot had done.

That led to a question for anyone who has ever stood beside a production line.

> The robot says “delivered”. The person waiting for the parts says “I can't use this”. Can both be right?

## Take the receiving shift

Imagine the last tote of the shift is on its way from the day store. The robot arrives. An arrival message repeats. A confirmation names the wrong lot. Then quality puts the delivery on hold. Ten messages arrive in all. Which one should count?

**[Play the two-minute challenge](https://yas1i.github.io/orbit-handoff/)** or download [index.html](index.html) and open it locally. No robot, account or installation needed to play.

[Join the conversation](https://github.com/yas1i/orbit-handoff/issues/1) with one sentence. What would you check before you signed for that tote?

## Help us make the test harder

| If you work with… | An easy first contribution |
|---|---|
| A line, warehouse or lab | Point out one assumption that would fail on your shift. |
| PLCs, ERP or quality records | Describe the smallest missing signal that changes your answer. |
| Robotics, Node-RED or simulation | Translate the ten messages into a fictional vendor format and show how to map it back. |
| Commissioning | Compare two adapter setups and document the first discrepancy. |
| A different language | Translate the rules and one tricky decision. |

**[See the open tasks](https://github.com/yas1i/orbit-handoff/issues) · [Propose your own case](https://github.com/yas1i/orbit-handoff/issues/new/choose)**

A failed attempt with a clear explanation can help another team more than ten perfect scores. We want to pair the author of a case with someone who can reproduce it independently. Ask for credit by handle or leave it out of the summary.

## Developer track

Use Node 24 or 26. No packages to install.

~~~sh
node check.mjs reference.json
node check.mjs vendor-example.json mapping.json
node --test test.mjs
~~~

The first command checks the [reference](reference.json). The second uses [alternative field names](vendor-example.json) and a [mapping](mapping.json) from canonical to alternative keys. Keep all ten rows in arrival order. Times are synthetic milliseconds. Each record carries id, asset, batch, location, time, status and quality. A pass requires exact agreement with this fixture and one confirmation. Exit codes are 0 for pass, 1 for mismatch and 2 for malformed input.

The game asks a binary question. The checker also distinguishes a duplicate, a bad lot, a stale event, bad quality and a blocked confirmation. This is a fixed public example. It cannot demonstrate compatibility with a real machine. For different scenarios, propose expected outcomes in an issue. Do not tune the reference to hide a disagreement.

## Who runs this?

WAJD AI Ltd maintains this experiment and is exploring commercial products for industrial integration. This starter is MIT licensed. No paid subscription needed. Contributions are voluntary. We have no sponsor, prizes or verified vendor results to announce. See [how to participate](CONTRIBUTING.md).

Use fictional events only. Never post customer traces, credentials, actual site layouts, personnel data or firmware. No equipment commands. The exercise grants no production or safety approval.
