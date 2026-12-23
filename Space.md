---
title: WAJD Orbit Handoff
emoji: 📦
colorFrom: green
colorTo: blue
sdk: static
app_file: index.html
license: mit
tags:
  - robotics
  - simulation
  - industrial-automation
  - interoperability
---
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


A delivery robot showed us a 49 KB file we were struggling to retrieve. That small problem led to a bigger question. When the robot says “delivered”, how does the rest of the factory know?

Choose a role and try one fictional case. Compare your result with someone who works on another part of the line.

1. **The Last Tote:** verify a receipt across ten messages.
2. **The Missing Batch:** reconcile warehouse counts with ERP records.
3. **The Blind Camera:** resolve conflicting inspection evidence.
4. **The Blocked Aisle:** schedule two fleets through one crossing.
5. **The Silent Machine:** handle missing, repeated and reset telemetry.
6. **The Midnight Shift:** balance output against energy in an eight-hour simulation.
7. **The Universal Connector:** map a synthetic vendor JSON export to a common contract.

[Source and tests](https://github.com/yas1i/orbit-handoff) · [Share a counterexample](https://github.com/yas1i/orbit-handoff/discussions/5) · [Manufacturer challenge](https://github.com/yas1i/orbit-handoff/issues/3)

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

WAJD AI Ltd maintains this voluntary MIT-licensed experiment. The exercises use synthetic inputs, local scoring and no machine controls. Results stay in page memory for up to 30 attempts. Use Clear data to remove previous saved history on this origin. Export results before closing. Never submit private plant records. A fixed example cannot demonstrate general compatibility, safety or regulatory compliance.
