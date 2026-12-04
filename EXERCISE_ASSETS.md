# Exercise assets and instruction inventory

## Current Phase 5C coverage (2026-12-04)

- Unique canonical exercises: **33**; IDs unchanged.
- Actual local animations: **2/33** (MP4 videos, not GIFs).
- Static demonstrations: **0/33** (no photo rights chain established).
- External instructional links: **3/33**; original publisher/video pages only; internet required.
- Written-only fallbacks: **28/33**. All 33 retain offline written instructions.
- Five-day bodybuilding coverage: **2/24 local videos + 3/24 external links; 19/24 written-only**.
- Local media payload: **4,652,794 bytes** (4.44 MiB); no posters or static photographs. License/provenance text is additional, not media.

## Phase 5C source and license assessment

One targeted batch inspected the [live API root](https://wger.de/api/v2/), 176 video records and exercise metadata. The [changelog](https://wger.readthedocs.io/en/stable/changelog.html) donation statement was context only: each selected video's own license/author fields were checked against the [license endpoint](https://wger.de/api/v2/license/). License ID 2 resolves to CC BY-SA 4.0, explicitly permitting redistribution with attribution and ShareAlike conditions. wger's software license was not used as a media license.

The two unmodified clips below credit **Goulart**, as specified by their individual records. No author URL or separate title was supplied. Attribution, original source and license links appear in the UI; license text and provenance are retained beside the clips. Byte-for-byte copies retain the original license; no conversion, cropping, compression or other modification was performed. No endorsement is implied. The implementation/application code is separate from these licensed media files.

Both MP4 files match the API's declared sizes and decode in Chromium. Frame-presented samples at 0.2, 2 and 4 seconds show flat free-bar bench pressing on a flat bench and seated dumbbell overhead pressing on a supported bench. This establishes movement/equipment matching for these entries, not professional form certification. Qualified trainer review and full native Safari playback remain manual release checks. Note: an initial off-DOM frame sample was stale; review waited for seek completion **and frame presentation** before assessing motion. Prior Phase 5B sampling conclusions should not be treated as definitive claims about its rejected collection's full motion; those sources were not searched or downloaded again.

[Free Exercise DB README](https://github.com/yuhonas/free-exercise-db/blob/main/README.md) explicitly mentions local use of images, and links its upstream dataset. Its [Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE.md) is expressed as a software dedication. Reviewed records do not identify individual photographers or supply per-photo original-author permissions. This evaluation therefore did not establish rights for selected third-party start/finish photographs; none were downloaded or redistributed. This is an unresolved provenance limitation, not a claim that use is forbidden.

The three external instructional pages were checked for exercise-specific title, equipment/instruction context and video availability from the original publisher's page/search metadata. They are links, not downloaded, embedded, cached or redistributed media. Their copyrighted content remains on the publisher's site; no reuse license is claimed. The ScottHermanFitness Plank title/channel was verified through primary YouTube search metadata. Availability may vary by network or region.

## Shipped video attribution and integrity

| Canonical exercise | Local file | Creator / license | Original source / per-asset record | Bytes | SHA-256 |
|---|---|---|---|---:|---|
| Flat bench press | [assets/exercises/bench-press.mp4](./assets/exercises/bench-press.mp4) | Goulart / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); unmodified | [Original](https://wger.de/media/exercise-video/73/636fc5a2-b156-4de7-9c1a-6f9ff8a74ccb.MP4) / [record](https://wger.de/api/v2/video/83/) | 602310 | `435b5e31a4d338ab7928d7481d78702a1d0acfadc6130e25e5ecca4c0257f49a` |
| Dumbbell shoulder press | [assets/exercises/dumbbell-shoulder-press.mp4](./assets/exercises/dumbbell-shoulder-press.mp4) | Goulart / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); unmodified | [Original](https://wger.de/media/exercise-video/567/f8d771f9-492f-4743-a45d-747a3ef735ae.mp4) / [record](https://wger.de/api/v2/video/114/) | 4050484 | `7d2b32e5e503464a39334ba4ab3a46cad2dc534499fdfecde36960ed65c5ca20` |

## Current per-exercise inventory

Video rows: verified movement-matched local MP4; optional offline availability after a successful full-file cache, subject to eviction/quota. External rows: verified original-page link, internet required, no local asset or redistribution license claimed. Written-only rows: no visual asset, creator/source/license N/A. Every row has offline instructions. Static position switching is implemented and fixture-tested, but **no static photo coverage** is claimed.

| Exercise ID | Exercise | Best available demonstration | Source / creator / license | Offline visual |
|---|---|---|---|---|
| `exercise-flat%20bench%20press` | Flat bench press | [MP4](./assets/exercises/bench-press.mp4) | [wger](https://wger.de/api/v2/video/83/); Goulart; CC BY-SA 4.0 | Optional cache |
| `exercise-lat%20pulldown` | Lat pulldown | Written instructions | No visual asset; license: N/A | No |
| `exercise-leg%20press` | Leg press | Written instructions | No visual asset; license: N/A | No |
| `exercise-dumbbell%20shoulder%20press` | Dumbbell shoulder press | [MP4](./assets/exercises/dumbbell-shoulder-press.mp4) | [wger](https://wger.de/api/v2/video/114/); Goulart; CC BY-SA 4.0 | Optional cache |
| `exercise-leg%20curl` | Leg curl | Written instructions | No visual asset; license: N/A | No |
| `exercise-triceps%20pushdown` | Triceps pushdown | Written instructions | No visual asset; license: N/A | No |
| `exercise-hack%20squat` | Hack squat | Written instructions | No visual asset; license: N/A | No |
| `exercise-seated%20cable%20row` | Seated cable row | Written instructions | No visual asset; license: N/A | No |
| `exercise-incline%20dumbbell%20press` | Incline dumbbell press | [Original video page](https://www.muscleandstrength.com/exercises/incline-dumbbell-bench-press.html) | Muscle & Strength; copyrighted external content; no redistribution | No |
| `exercise-romanian%20deadlift` | Romanian deadlift | Written instructions | No visual asset; license: N/A | No |
| `exercise-lateral%20raise` | Lateral raise | Written instructions | No visual asset; license: N/A | No |
| `exercise-biceps%20curl` | Biceps curl | Written instructions | No visual asset; license: N/A | No |
| `exercise-chest-supported%20row` | Chest-supported row | Written instructions | No visual asset; license: N/A | No |
| `exercise-machine%20chest%20press` | Machine chest press | Written instructions | No visual asset; license: N/A | No |
| `exercise-reverse%20lunge` | Reverse lunge | Written instructions | No visual asset; license: N/A | No |
| `exercise-seated%20leg%20curl` | Seated leg curl | Written instructions | No visual asset; license: N/A | No |
| `exercise-cable%20lateral%20raise` | Cable lateral raise | Written instructions | No visual asset; license: N/A | No |
| `exercise-plank` | Plank | [Original video page](https://www.youtube.com/watch?v=pSHjTRCQxIw) | ScottHermanFitness; copyrighted external content; no redistribution | No |
| `exercise-pec%20deck` | Pec deck | Written instructions | No visual asset; license: N/A | No |
| `exercise-reverse%20pec%20deck` | Reverse pec deck | Written instructions | No visual asset; license: N/A | No |
| `exercise-rope%20triceps%20pushdown` | Rope triceps pushdown | Written instructions | No visual asset; license: N/A | No |
| `exercise-leg%20extension` | Leg extension | [Original video page](https://www.muscleandstrength.com/exercises/leg-extension.html) | Muscle & Strength; copyrighted external content; no redistribution | No |
| `exercise-standing%20calf%20raise` | Standing calf raise | Written instructions | No visual asset; license: N/A | No |
| `exercise-cable%20crunch` | Cable crunch | Written instructions | No visual asset; license: N/A | No |
| `exercise-side%20plank` | Side plank | Written instructions | No visual asset; license: N/A | No |
| `exercise-high-to-low%20cable%20fly` | High-to-Low Cable Fly | Written instructions | No visual asset; license: N/A | No |
| `exercise-single-arm%20dumbbell%20row` | Single-arm dumbbell row | Written instructions | No visual asset; license: N/A | No |
| `exercise-straight-arm%20pulldown` | Straight-Arm Pulldown | Written instructions | No visual asset; license: N/A | No |
| `exercise-cable%20face%20pull` | Cable Face Pull | Written instructions | No visual asset; license: N/A | No |
| `exercise-ez-bar%20biceps%20curl` | EZ-Bar Biceps Curl | Written instructions | No visual asset; license: N/A | No |
| `exercise-incline%20dumbbell%20curl` | Incline Dumbbell Curl | Written instructions | No visual asset; license: N/A | No |
| `exercise-hammer%20curl` | Hammer Curl | Written instructions | No visual asset; license: N/A | No |
| `exercise-overhead%20cable%20triceps%20extension` | Overhead Cable Triceps Extension | Written instructions | No visual asset; license: N/A | No |

## Loading, offline and state preservation

Load is explicit; videos use native controls and never autoplay. A complete-file request warms the existing optional bounded cache after opt-in loading; native Range requests can then receive 206 responses from the complete cached file offline. A cache miss or storage failure never blocks logging. Offline availability requires an installed/controlling worker, successful full download/cache and retained storage; it is not guaranteed merely by selecting Load. No media is mandatory during shell installation. Static pairs are labelled Starting/Finishing position and switch on explicit clicks without animation. External links clearly require internet and open a separate page, leaving the draft and timer untouched. All metadata lives outside historical/session snapshots.

Manual verification remaining: qualified trainer review, full native iPhone/Safari playback and range seeking, real-device airplane-mode playback after caching, quota/eviction behavior, third-party link availability and accessible screen-reader operation. Automated tests establish integrity/behavior, not authorship, legal title or exercise form.

---

# Historical Phase 5 and 5B evaluation record (superseded coverage)

The following zero-coverage assessments describe earlier checkpoints, not current Phase 5C counts.

# Exercise assets and instruction inventory

Verification date: 2026-12-04. This inventory covers the same canonical registry used by all four programs, available replacements and custom-template creation. No new movement IDs were introduced.

## Actual coverage

- Unique registered movements: **33**.
- Verified GIFs or looping videos: **0/33**.
- Verified static demonstrations: **0/33**.
- Missing visual demonstrations: **33/33**; each has an original, movement-specific offline instructional fallback.
- New image/video/GIF payload: **0 bytes**. No media files, posters or external embedded players were shipped.
- No redistribution rights are claimed for any third-party media. No external media was copied, transformed, reanimated or hotlinked.

## Bounded source assessment

1. [RepDB Free Tier License](https://github.com/RepDB/exercise-dataset/blob/main/LICENSE-DATA.md): inspected the actual publisher terms. It permits attributed in-app use of its free static illustrations, but paid preview animations are evaluation-only. No animation was eligible under the free terms. No RepDB assets were imported.
2. [Open Exercise Illustrations](https://github.com/MarvinNazari/exercise-images): inspected the collection page, which identifies AI-generated images with unreviewed form and potentially inconsistent equipment geometry. Its CC0 claim alone does not verify exercise accuracy. No assets were imported.
3. [free-exercise-db README](https://github.com/yuhonas/free-exercise-db/blob/main/README.md) and [license](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE.md): the repository declares public-domain material, but this targeted review did not establish original-author rights and exact form/equipment suitability for individual photographs. Not integrated.
4. [wger project](https://github.com/wger-project/wger) and [public metadata endpoint](https://wger.de/api/v2/exerciseinfo/?limit=100&language=2): the API was available for an initial metadata inspection; records expose per-item licenses. Targeted search URLs returned 404 and a later metadata request failed certificate verification. No certificate checks were bypassed, individual media was not inspected, and no wger media license/attribution was assumed from the software license.

The search stopped here rather than repeatedly seeking uncertain media. A missing demonstration is an explicit allowed fallback, not verified animation coverage. Future assets require exact movement/equipment review plus original-author and per-asset license verification before changing an entry to verified.

## Per-exercise inventory

For every row below: **asset filename/URL: none; source: none; creator: not applicable; license: N/A (no asset); attribution required: N/A; verification: missing visual, form review pending; media offline: no; text offline: yes**. Source candidates above are not sources of shipped assets.

| Canonical exercise ID | Exercise name | Programs using the movement | Media asset | Verification / fallback |
| --- | --- | --- | --- | --- |
| `exercise-flat%20bench%20press` | Flat bench press | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-lat%20pulldown` | Lat pulldown | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-leg%20press` | Leg press | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-dumbbell%20shoulder%20press` | Dumbbell shoulder press | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-leg%20curl` | Leg curl | full-body | None | Missing; original offline technique text |
| `exercise-triceps%20pushdown` | Triceps pushdown | full-body | None | Missing; original offline technique text |
| `exercise-hack%20squat` | Hack squat | full-body | None | Missing; original offline technique text |
| `exercise-seated%20cable%20row` | Seated cable row | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-incline%20dumbbell%20press` | Incline dumbbell press | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-romanian%20deadlift` | Romanian deadlift | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-lateral%20raise` | Lateral raise | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-biceps%20curl` | Biceps curl | ppl-3, full-body | None | Missing; original offline technique text |
| `exercise-chest-supported%20row` | Chest-supported row | ppl-3, full-body | None | Missing; original offline technique text |
| `exercise-machine%20chest%20press` | Machine chest press | full-body | None | Missing; original offline technique text |
| `exercise-reverse%20lunge` | Reverse lunge | full-body | None | Missing; original offline technique text |
| `exercise-seated%20leg%20curl` | Seated leg curl | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-cable%20lateral%20raise` | Cable lateral raise | full-body | None | Missing; original offline technique text |
| `exercise-plank` | Plank | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-pec%20deck` | Pec deck | bodybuilding-5, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-reverse%20pec%20deck` | Reverse pec deck | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-rope%20triceps%20pushdown` | Rope triceps pushdown | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-leg%20extension` | Leg extension | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-standing%20calf%20raise` | Standing calf raise | bodybuilding-5, ppl-3, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-cable%20crunch` | Cable crunch | bodybuilding-5, combined-4, full-body | None | Missing; original offline technique text |
| `exercise-side%20plank` | Side plank | full-body | None | Missing; original offline technique text |
| `exercise-high-to-low%20cable%20fly` | High-to-Low Cable Fly | bodybuilding-5 | None | Missing; original offline technique text |
| `exercise-single-arm%20dumbbell%20row` | Single-arm dumbbell row | bodybuilding-5, combined-4 | None | Missing; original offline technique text |
| `exercise-straight-arm%20pulldown` | Straight-Arm Pulldown | bodybuilding-5 | None | Missing; original offline technique text |
| `exercise-cable%20face%20pull` | Cable Face Pull | bodybuilding-5, combined-4 | None | Missing; original offline technique text |
| `exercise-ez-bar%20biceps%20curl` | EZ-Bar Biceps Curl | bodybuilding-5, combined-4 | None | Missing; original offline technique text |
| `exercise-incline%20dumbbell%20curl` | Incline Dumbbell Curl | bodybuilding-5 | None | Missing; original offline technique text |
| `exercise-hammer%20curl` | Hammer Curl | bodybuilding-5, ppl-3, combined-4 | None | Missing; original offline technique text |
| `exercise-overhead%20cable%20triceps%20extension` | Overhead Cable Triceps Extension | bodybuilding-5, combined-4 | None | Missing; original offline technique text |

Every listed movement is also available for replacement and custom-template creation. Alias resolution reuses canonical IDs (for example, Dumbbell biceps curl resolves to Biceps curl) without rewriting saved snapshot IDs.

## Instruction authorship and verification

The concise instructions in data.js were written for this implementation, not copied from a third-party dataset. No third-party text license is claimed or required for these original summaries. They include setup, execution, breathing, common mistakes, safety and registered alternatives. They are informational fallbacks, not professional form certification. Primary/secondary descriptions are displayed separately and do not change saved recovery or volume calculations.

The legacy Leg curl entry does not specify a seated/lying machine variant. Its guide explicitly defers setup to the machine placard and gym staff rather than pretending a precise demonstration was verified. Unknown/custom exercises or mismatched saved equipment receive a generic safety fallback, never an unrelated registered demonstration.

## Offline and playback policy

The shell carries the text instructions only. Optional future approved local assets must use relative assets/exercises/ paths, be explicitly loaded by the user and provide source/license metadata. Videos use native controls, preload=none and no autoplay. Static images use lazy loading and reserved dimensions. Media failures replace only their own panel and cannot block set logging. No GIF-to-video conversion or media compression was performed because no verified input media was obtained.

The service worker separates optional media from mandatory installation, caching at most 20 full responses of declared size up to 4 MiB each. Range responses and unknown/oversized responses are not stored there. Current media usage is 0 bytes. Cache storage failure falls back to the network or the visible unavailable state; LocalStorage fitness records are never touched.

## Manual release checks

- A qualified trainer should review all 33 authored guides, alternatives and equipment assumptions before production reliance.
- Review original media provenance and redistribution conditions, including attribution and share-alike obligations, individually before adding any asset. Automated path/manifest tests cannot establish ownership or correct technique.
- Check iPhone narrow-screen layout, expandable instructions, screen-reader reading order, library filters, native playback controls, reduced-motion behavior and failure/offline states on a real browser.
- Verify no draft, timer or set-entry focus is lost during library browsing, and test service-worker upgrade/offline reopening under /FitTrack/.

**Release limitation:** a verified visual demonstration library is still absent. This Phase 5 implementation ships the permitted instructional fallback path, not a complete GIF collection.

## Phase 5B verification attempt (2026-12-04)

**Outcome: blocked; no candidate passed movement verification. Coverage remains 0 animations, 0 static demonstrations, 33 missing; five-day bodybuilding coverage 0/24; shipped media 0 bytes.** No runtime mappings, exercise identities, records or timer logic were changed.

- [Commons bench-press source](https://commons.wikimedia.org/wiki/File:Barbell_bench_press_exercise_demonstration.webm) carries a deletion nomination explicitly questioning the original publisher CC release. Its displayed CC BY-SA label was insufficient to establish permission. Not downloaded or bundled.
- [Workout Free Videos](https://github.com/namnq/workout-free-videos/tree/0e1efb1e514794582ff3d55122826f0aacc2c1d7) explicitly dedicates videos, data and code to [CC0 1.0](https://github.com/namnq/workout-free-videos/blob/0e1efb1e514794582ff3d55122826f0aacc2c1d7/LICENSE). Publisher: namnq/GymPlan; individual performer/creator not separately identified. Attribution is not required under the declared CC0 terms. This is the publisher's declaration, not independent chain-of-title certification.
- Nine targeted MP4s were downloaded using Windows certificate validation, pinned to the commit above, and SHA-256 matched against publisher metadata. Chromium decoded each at 1280 x 720 and at timestamps 0.2, 2 and 4 seconds without errors. These were actual MP4s, not HTML responses. Playback metadata alone did **not** establish useful exercise demonstrations.
- Sampled frames did not demonstrate a useful movement range. Several setups also conflicted with the named exercise: the hack-squat clip depicts a seated apparatus, the calf-raise candidate does not show the registered standing calf machine, and the incline-curl setup is nearly upright. Candidates were rejected rather than marked verified based on filenames or publisher claims. No claim is made about motion outside sampled timestamps.
- All nine evaluation downloads and their temporary license/metadata files were removed from the deliverable. They are not mapped, precached, hotlinked or counted as coverage. No media conversion/compression was performed. The bounded search ended here.

### Rejected evaluation files (not shipped)

All source files are under the pinned repository's `media/video/` directory. The table records evaluation payload only, not application size.

| Source filename | Bytes downloaded | Declared duration | Decision |
|---|---:|---:|---|
| `dumbbell-lateral-raise.mp4` | 317798 | 6.8 s | Rejected: useful exact movement not established |
| `incline-dumbbell-curl.mp4` | 568802 | 8 s | Rejected: useful exact movement not established |
| `seated-cable-row.mp4` | 432526 | 7.3 s | Rejected: useful exact movement not established |
| `lat-pull-down.mp4` | 488608 | 8 s | Rejected: useful exact movement not established |
| `straight-arm-lat-pull-down.mp4` | 641063 | 8 s | Rejected: useful exact movement not established |
| `leg-press.mp4` | 667366 | 8 s | Rejected: useful exact movement not established |
| `machine-hack-squat.mp4` | 750603 | 8 s | Rejected: useful exact movement not established |
| `seated-leg-curl.mp4` | 530075 | 6.8 s | Rejected: useful exact movement not established |
| `standing-machine-calf-raise.mp4` | 457605 | 8 s | Rejected: useful exact movement not established |

Evaluation downloads total: 4,854,446 bytes; retained media total: **0 bytes**.

Manual release gate: obtain original-author permission for exact exercise clips, have a qualified trainer review full motion/equipment, then inspect native Safari playback, cached byte-range playback offline and logging/timer coexistence. No real-asset offline playback claim can be made while the approved asset list is empty.
