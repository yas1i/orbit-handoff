# Pull up a chair

A sentence in an issue is enough. Comments are public. Use an account name you are comfortable sharing. Give feedback on the rule, respect different experience levels and avoid personal remarks, sales pitches and unsolicited private messages. Maintainers may hide abusive or sensitive posts.

For code, fork the repo, add an original synthetic example in its own directory with a short explanation, run the checker and tests, then open a pull request. Sign off your commits with git commit -s to confirm you have permission to contribute under the project MIT licence. Retain ownership of your contribution. Check the public author details before pushing. Avoid any third-party confidential material, network calls, automated equipment access or install scripts.

A maintainer should obtain a second review before merging a change to scoring. Preserve previous fixtures and document versions. An example is independently reproduced only when another person posts the steps and result on a fresh setup. Report setbacks too. No vendor ranking or automated telemetry.

For sensitive concerns use GitHub private vulnerability reporting under Security when available. Never include secrets or private data in a public issue.

## Round 01 · Who can clear a hold?

1. [Try a blind replay](https://yas1i.github.io/orbit-handoff/#round1-HDIS). Decide first. Then read the rule and change one event.
2. Copy the replay link from the lab. Ask an independent reviewer to decide before looking at your answer. Post the code, your role, decision and reason in [the review thread](https://github.com/yas1i/orbit-handoff/issues/2). Share only fictional examples. No account is needed to run a replay.
3. Reviewers should reply on the same thread with the sequence they saw, their own decision and any disagreement. A repeated run by the author does not count as an independent review.
4. Maintainers can add an agreed example to rounds/01.json. A change to the rule belongs in a new version with the original preserved. Credit contributors by public handle only with permission.

Each entry has a code of 2–12 letters and a boolean count. H opens a hold, I passes inspection, R records authorised release, S matches the tote, D reports delivery, F fails inspection and W scans a different tote. The last scan wins. H and F reset inspection. R clears an open hold only after I. At the end, count requires D, a matching latest scan and no open hold. These are fictional acceptance rules.

To contribute a test, append one unique entry such as `{"code":"DSH","count":false}` to rounds/01.json. Run `npm ci`, `npm run build`, `npm test` and `npm run test:ui` with Node 24. Include the rebuilt index.html and link the review in your pull request. If the rule itself is disputed, keep both interpretations in the thread until a reviewer agrees on the next experiment.
