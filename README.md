# Bad Batch

Medicines can fail a government test months after you buy them. Save the strips you have at home, and this page keeps checking them against India's official lists of failed batches.

**Try it:** https://anishmanchanda.github.io/hack-bad-batch/ (no account, works on a phone, English and Hindi)

**Slides:** [bad-batch-slides.pdf](bad-batch-slides.pdf) · **Video (1:20):** https://youtu.be/VrV3o-16neY

Made by Anish Manchanda for Beyond Tomorrow Summit, Chapter 2 (Healthcare Technology).

## The problem

In September and October 2025, 19 child deaths in Madhya Pradesh were linked to one cough syrup, Coldrif ([NDTV](https://ndtv.com/health/news/toxic-cough-syrup-deadly-fallout-heres-how-the-health-crisis-unfolded-9416032), [WHO alert](https://www.who.int/news/item/13-10-2025-medical-product-alert-n-5-2025--substandard-(contaminated)-oral-liquid-medicines)). The poison was in batch SR-13, made in May 2025. That number was printed on the bottle, and a family had no simple way to check it. The batch reached the national list for October 2025. A monthly list is slower than an emergency alert, so this page would not replace one.

India's regulators test medicines after they are on sale and publish the batches that fail. Nobody tells the people who already bought them.

We read the national regulator's public list from January 2024 to November 2026: 5,293 entries. In the 5,170 with usable dates:

- half of the failed batches were listed 10 months or more after they were made
- the middle batch still had 14 months to go before its expiry date
- 2,900 had not expired at the start of December 2026

So one check on the day you buy isn't enough.

## What it does

1. **Add a strip.** Type the name and batch, or scan the code on packs that carry one.
2. **Get an answer.** Failed, reported as fake, look again, or not on the lists. It shows the published reason word for word and links to the official list.
3. **Hear about it later.** Each time the page opens, saved strips are checked against the newest lists. Some Android browsers can also check in the background.
4. **Check a shelf.** A chemist can paste up to 500 lines and see only the ones that need attention.

It never says a medicine is safe, because most batches are never tested. For contaminated or fake packs it says to stop using that pack and get help. For other failures it says not to stop treatment without asking.

Saved medicines stay on the phone. There is no server and no tracking.

## Results

Run `node tests/marks.js`. The targets were set before the code was written.

| Test | Target | Result |
|---|---|---|
| Listed batches typed as printed are found | 100% | 5,504 of 5,504 |
| Listed batches typed with slips are found, or shown as "look again" | 98% | 1,000 of 1,000 (70 found, 930 look again) |
| Same slips, plain search ignoring case | none | 39 of 1,000 |
| A listed batch number with another medicine and maker is called failed | 0 | 0 of 500 |
| Saved strips are warned in the month their batch is listed, replaying real lists | 200 of 200 | 200 of 200 |

The first build missed two of these targets, and we fixed the matcher, not the targets. The replay test was also corrected: it had counted strips that were already on an undated list.

With three other random draws, the wrong-medicine test gave 0, 1 and 0 false alarms: 1 in 2,000 overall. The slips are made by a program, not by people.

A second AI review then tried to break the page. It found, for example, that one ingredient could confirm a different combination pill, and that a hand rub that failed for methanol got the mild advice. Both are fixed and have tests in `tests/review-match.test.js`. When details conflict, the page now asks you to compare the pack instead of saying "failed".

## How it works

| Part | What it is |
|---|---|
| `collector/collect.py` | Reads the national list, the national fake medicines list and Maharashtra's list. Python standard library only |
| `match.js` | Compares batch numbers, then checks that the medicine or maker also agrees, because two makers can use the same number |
| `scan.js` | Reads the text inside pack codes |
| `sw.js` | Works offline and compares saved strips when the lists change |

Run it with `sh run.sh`, then open http://localhost:8080. Test it with `sh test.sh`.

## What it can't do yet

- Nobody outside the project has tried it.
- Pack codes were tested as text we wrote, not on real packs.
- Background checks have not been tested on a real phone. Checking when the page opens has.
- States that publish their lists elsewhere are missed, unless they also report to the national list.
- The lists contain mistakes. We show them as published.
- Medicine names must be typed in English letters, as the lists print them.
- Which reasons count as dangerous is our own rule. No doctor or pharmacist has checked it.
- The page needs one visit online before it works offline.
- **The national list doesn't update by itself yet.** A daily job on GitHub refreshes Maharashtra's list, but the national site timed out from GitHub's servers when we tried. It works from a connection in India, so for now we run the collector ourselves. That list changes about once a month, and the page shows the date each list was last read.

## Similar tools

[MedicineWatch](https://x.com/docjais/status/2076694443277865266), as its maker describes it, lets you search official alerts by batch or name. We haven't tested it. Bad Batch keeps the strip and checks again as new lists come out.

## Earlier work and AI use

The idea was first submitted as slides, with nothing built, to DreamSpark 2026 on 27 December 2026. If it is shortlisted there, this build will be entered in Round 2. All the code was written from 29 December 2026.

Claude (Anthropic) chose the design, wrote the specification, and reviewed and tested the build. OpenAI Codex wrote most of the code. The demo video uses an AI voice.

Libraries: [jsQR](https://github.com/cozmo/jsQR), Apache 2.0. Data: [CDSCO](https://cdscoonline.gov.in/CDSCO/viewPublicNSQDrug) and [Maharashtra FDA](https://fda.maharashtra.gov.in/nsq-alerts/). Neither is linked to this project.

This is not medical advice.
