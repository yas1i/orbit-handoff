# Orbit against the NCSC factory connection principles

Checked and updated on 23 December 2026 against [Secure connectivity principles for Operational Technology](https://www.ncsc.gov.uk/files/ncsc-secure-connectivity-for-operational-technology.pdf) (NCSC and partner agencies, 2026).

**Result: Orbit is a simulation, so it does not meet these principles yet.** Nothing is connected to a plant. The simulated order now shows signed messages, advice only, a saved log and working without Orbit. The guidance describes goals, not minimum requirements. It is written mainly for plant owners, and it also asks suppliers to provide secure products and the documents a site needs to judge the risk. That second part is ours.

## Each principle

| Principle | What Orbit does today | Needed before a first site | Who |
|---|---|---|---|
| 1. Balance risks and opportunities | Assumptions and limits are written down. If Orbit does not answer, the simulated line is not supplied and the shift lead decides | A business case with a named senior risk owner. A tested manual way to work when Orbit is down | Both |
| 2. Limit exposure | The local page answers only on its own computer. No plant connection exists | The site sends records out to Orbit. No open inbound ports on the plant side. Support access only when needed, through the site's gateway | Both |
| 3. Centralise and standardise connections | One record format for robot, scanner and quality | One standard connection used at every site, not a new one each time | Orbit |
| 4. Standard, secure protocols | Known fields and values only. Extra fields, unknown values and more than 500 records are refused. In the simulated order, every message and record is signed with Ed25519 over its whole content. Changed, false and old messages are refused | The same checks over a standard such as OPC UA, MQTT over TLS or HTTPS. Keys that are stored safely, shared in advance and can be replaced | Orbit |
| 5. Harden the boundary | No accounts or passwords exist yet | Strong sign in with a second factor, least access for each user and system, no default passwords | Both |
| 6. Limit the impact of compromise | A source cannot send another source's type of record. Orbit only advises. Plant control decides whether a vehicle moves, and it can say no | Orbit gives a result only. The site's own system decides whether a vehicle moves. Orbit sits in its own network segment | Both |
| 7. Log and monitor | The simulated order can be saved as a log with time, sender, receiver and owner. The check shows if an entry was changed, moved or removed | Real clock times and named users. Storage the site controls, and a feed to its own monitoring | Orbit |
| 8. Isolation plan | One case disconnects Orbit. The shift lead compares the records by hand and the line keeps running | A way to disconnect Orbit without stopping the plant, tested on a schedule | Both |

## What changed, and what is still open

| Gap found | Now | Still open |
|---|---|---|
| Orbit trusted the sender's name | The order loop refuses a false, changed or old message, and a record its maker did not sign | The keys are made in the page. The separate record checker (WH-1) still trusts the source name in records you paste into it |
| Orbit's result started vehicles | Orbit advises, plant control decides | Plant control is simulated. No real control system has been connected |
| No saved log, no disconnect plan | A log that shows later changes, and a case without Orbit | The simulation assumes the shift lead reaches the same answer by hand. A site must test this with people |

A saved log carries its own public key. That shows the file is whole, not who made it. To check who made it, use a key you already trust.

## Outside this guidance

- Robot and machine safety stays in its own system. Orbit must never be part of it.
- Cameras count as connected devices, so they need the same controls.
- Two related references named in the guidance apply to us as a supplier: IEC 62443-4-1 on secure product development, and the UK Software Security Code of Practice.

## How this was checked

The full document was read. Bad fields, unknown values, too many records and missing answers were run through the code. Tests now cover false, changed and old messages at every step, false records from every source, and a change to or removal of every log entry. The installed packages have no known faults according to `npm audit`. This is our own check, not a security test or a certificate.
