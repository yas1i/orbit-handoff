# WAJD Orbit · Verified handoff

**Did the right lot reach the right line, with clearance to count it?**

[Run the handoff verifier](https://yas1i.github.io/orbit-handoff/#verify) · [Reproduce the test](https://github.com/yas1i/orbit-handoff/blob/main/HANDOFF.md) · [Contribute a blind case](https://github.com/yas1i/orbit-handoff/issues/3)

For automation integrators repeating acceptance tests after a software change. Compare one order with a fleet report, station scan and QA release. Try a wrong lot, remove the release, retry an event or supply your own fictional export. The result explains why the records agree or need review.

**Evidence so far.** WH-1 matched the expected decisions on 16 internally designed patterns, each repeated with 25 variations. A short latest status query gets 12 of the 16 right. With simulated message faults, WH-1 lets through about 1 wrong delivery in 1,000, the same as that query, and sends more good deliveries to review. Independent testing and customer time savings remain unverified. [Results and known gaps](https://github.com/yas1i/orbit-handoff/blob/main/HANDOFF.md#known-gaps). The older seven exercises and papers are background material.

**Public and commercial scope.** WAJD AI Ltd maintains this MIT-licensed verifier, examples and tests. Anyone can reuse them under the licence. Our proposed paid service covers site-specific mapping, witnessed acceptance and repeat testing. Planned private deployment management, customer-specific integrations and managed evidence storage would be developed separately. No exclusive rights over the public checker or community submissions are assumed.

## [Join the Orbit Community Lab](https://yas1i.github.io/orbit-handoff/#community)

An operator sees a hold. A robot reports delivery. The inspection passes. Who can count the tote?

Try [the first blind replay](https://yas1i.github.io/orbit-handoff/#round1-HDIS), then change one event and give a colleague the new link. You can take part without writing code. We welcome a disagreement that another team can reproduce.

- **Operators and integrators:** [define the evidence of receipt](https://github.com/yas1i/orbit-handoff/issues/1).
- **Quality teams:** [challenge the hold rule](https://github.com/yas1i/orbit-handoff/issues/2).
- **Robot manufacturers and ROS developers:** [build the independent adapter](https://github.com/yas1i/orbit-handoff/issues/3).
- **Independent reviewers:** [replay an open case](https://github.com/yas1i/orbit-handoff/issues) and reply with the smallest change that alters the outcome.

[How we review contributions](https://github.com/yas1i/orbit-handoff/blob/main/CONTRIBUTING.md) · [Round register](https://github.com/yas1i/orbit-handoff/blob/main/rounds/01.json)

The six starting tests are project examples. External reproduction is open. Use fictional data only.


[Research library · 4 Zenodo papers](#research-behind-the-questions)

**[Play on Hugging Face](https://huggingface.co/spaces/yasirawan/orbit-handoff) · [GitHub Pages](https://yas1i.github.io/orbit-handoff/) · [Community discussion](https://github.com/yas1i/orbit-handoff/discussions/5)**

## Production loop

[loop.mjs](src/loop.mjs) simulates one production order, from order received to 3PL shipment. Each step starts with an event. Each message has an ID and needs an answer. A repeat with the same ID never acts twice. After three tries without an answer the loop stops and names a person. Every message and every delivery record carries an Ed25519 signature over its whole content. A message with a wrong signature, changed content or an old order number is refused. The keys are made when the page opens, so this shows the check, not how a site would manage its keys.

Orbit only advises. Plant control decides whether a vehicle moves, and it can say no or disconnect Orbit. The shift lead then compares the same records by hand.

Choose "Save the log" to keep the record of an order. `node check-log.mjs saved-log.json` shows if any entry was changed, moved or removed. How this compares with the NCSC guidance is in [OT-SECURITY.md](OT-SECURITY.md).

[line.mjs](src/line.mjs) simulates six assembly cells, their parts, power and right first time count. Every number is an assumption. No real plant system is connected. In the 3D view, choose Cells, then one of the six ceiling cameras, to watch the same minutes at that cell. People are left out of the camera pictures.

## Background exercises

| Case | Task | Success condition |
|---|---|---|
| [01 The Last Tote](https://yas1i.github.io/orbit-handoff/#1) | Verify receipt | 10 correct decisions |
| [02 The Missing Batch](https://yas1i.github.io/orbit-handoff/#2) | Explain ERP variances | Reconcile six bins |
| [03 The Blind Camera](https://yas1i.github.io/orbit-handoff/#3) | Compare two camera records | Resolve seven units |
| [04 The Blocked Aisle](https://yas1i.github.io/orbit-handoff/#4) | Schedule competing fleets | Five on time, no denials |
| [05 The Silent Machine](https://yas1i.github.io/orbit-handoff/#5) | Classify data continuity | 11 correct decisions |
| [06 The Midnight Shift](https://yas1i.github.io/orbit-handoff/#6) | Optimise 480 simulated minutes | At least 580 good units within 85 kWh |
| [07 The Universal Connector](https://yas1i.github.io/orbit-handoff/#7) | Map synthetic JSON | Ten exact rows, one receipt |

Open index.html locally or use either hosted site. Up to 30 completed runs stay in tab memory. Clear data removes these and earlier saved results for this origin. Export JSON to compare approaches. The simulation does not connect to any devices. The camera case compares metadata, not pixels. A passing connector example demonstrates agreement with one published trace only.

Install locked dependencies with npm ci, then build with node build.mjs after editing src/. Run node --test test.mjs. Run npm run test:ui for the browser DOM checks. React and three.js are bundled locally. No external scripts load at runtime. The original single-case page remains available as [original.html](original.html).

## Local comparison service

Run `npm start` with Node 24 or newer, then open http://127.0.0.1:4381/ and select The Midnight Shift. The local Node service computes 36 synthetic plans and serves them at GET /api/shifts. It accepts no input files, commands or credentials. The standalone edition calculates the same plans in the browser. React powers the comparison and the connector workbench. The remaining exercises use browser JavaScript.

## Privacy boundaries

Use fabricated examples only. Both editions process the replay in the browser. Result exports omit custom record values and field names. Download mapping explicitly includes your field names. Never distribute it without review. The local comparison service binds to loopback only. Do not proxy it onto a network. It has no identity or tenant controls.

Page memory is temporary. Browser history, downloads, browser extensions, hosting access logs and backups have their own retention. Clear data resets the active exercise and removes the previous run-history key for this origin when accessible. It cannot erase downloaded files or data at another origin. The public bundle includes the full rules and test fixture. It must never contain proprietary configurations, private keys, live telemetry or customer information.

## Research behind the questions

[Read the interactive guide](https://yas1i.github.io/orbit-handoff/#research) · [Yasir Musawar on ORCID](https://orcid.org/0009-0009-4021-6213)

A robot reports a delivery. A camera disagrees. An assistant offers an explanation. What evidence would you need before trusting any of them?

These four works by Yasir Musawar explore related questions. The pairings below are prompts for community experiments. Orbit’s synthetic scores do not validate the papers or establish industrial certification.

### [HERMES–AEGIS: AI-assisted security for operational technology with structural separation from the plant](https://zenodo.org/records/23858322)

Technical note · 1 November 2026 · [DOI 10.5281/zenodo.23858322](https://doi.org/10.5281/zenodo.23858322)

The note describes how an AI assistant can examine industrial evidence while remaining separated from plant controls.

**[Try The Silent Machine](https://yas1i.github.io/orbit-handoff/#5):** When a machine goes quiet, what can an analyst conclude from the last good reading alone?

### [HERMES-OT: Hierarchical Embedded Reasoning Models for Predictive Cyber-Physical Defence in Industrial Control Systems](https://zenodo.org/records/22261067)

Preprint · 2 September 2026 · [DOI 10.5281/zenodo.22261067](https://doi.org/10.5281/zenodo.22261067)

This proposal explores how specialised models could connect industrial telemetry with equipment relationships and physical consequences.

**[Try The Midnight Shift](https://yas1i.github.io/orbit-handoff/#6):** Compare preventive and reactive maintenance. Where does lost production first appear in the minute log?

### [Baseerat: Measuring the Oversight Gap When a Computer-Use Agent's Overseer Cannot See the Screen](https://zenodo.org/records/22087563)

Preprint · 24 August 2026 · [DOI 10.5281/zenodo.22087563](https://doi.org/10.5281/zenodo.22087563)

This study examines how people who cannot see an agent’s screen can independently check its account of what happened.

**[Try The Blind Camera](https://yas1i.github.io/orbit-handoff/#3):** If a reviewer has only the exported record, can they tell whether both cameras inspected the same unit?

### [Prompt injection across agents (short citation)](https://zenodo.org/records/21910586)

Publication · 13 August 2026 · [DOI 10.5281/zenodo.21910586](https://doi.org/10.5281/zenodo.21910586)

This paper uses mathematical modelling and simulation to study how untrusted instructions can persist in an AI system and spread between agents.

**[Try The Universal Connector](https://yas1i.github.io/orbit-handoff/#7):** Which incoming values should remain data even if a downstream assistant reads them?

[Share a counterexample or propose a replication](https://github.com/yas1i/orbit-handoff/discussions/5). Use fictional data and identify the claim you tested.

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

The game asks a binary question. The checker also distinguishes a duplicate, a bad lot, a stale event, bad quality and a blocked confirmation. This legacy exercise is a fixed public example. WH-1 above accepts new sequences. It cannot demonstrate compatibility with a real machine. For different scenarios, propose expected outcomes in an issue. Do not tune the reference to hide a disagreement.

## Who runs this?

This starter is MIT licensed. No paid subscription needed. Contributions are voluntary. We have no sponsor, prizes or verified vendor results to announce. See [how to participate](CONTRIBUTING.md).

Use fictional events only. Never post customer traces, credentials, actual site layouts, personnel data or firmware. No equipment commands. The exercise grants no production or safety approval.
