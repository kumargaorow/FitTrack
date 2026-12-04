# FitTrack V2 test cases

## Phase 5 automated checks

```text
node --check app.js
node --check data.js
node --check sw.js
node --check tests/exercises.test.cjs
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs tests/programs.test.cjs tests/exercises.test.cjs
```

[tests/exercises.test.cjs](./tests/exercises.test.cjs) adds 21 deterministic checks:

- Complete 33-guide registry coverage for all programs/replacements/custom library, canonical aliases, unchanged IDs/snapshots and three-set defaults.
- Distinct per-movement setup/execution, breathing, mistakes, safety, equipment, muscle descriptions, rest and valid alternative references or an explicit unloaded alternative.
- Honest zero-media coverage, manifest completeness, source/license/missing status and manual-review statements. If a future approved local path is registered, it must exist. Currently no media path is registered; this is not a successful visual inspection of any asset.
- Workout guidance, non-gating fallbacks, unmatched imported/custom names and equipment, correct replacement guide and escaped user/filter text.
- Failed media events leave set saving functional; synthetic approved image/video entries test explicit loading, native controls, no autoplay, lazy images, source/license gating and path restrictions. Those fixtures do not exist in the shipped asset inventory and are not counted as coverage.
- Combined text/muscle/equipment filters, clear/alternative actions, and preserved draft/history/timer during navigation.
- Add-to-template reuse of existing transactional persistence, quota retry, custom count retention and duplicate movement prevention.
- Guidance stays outside saved workout records; backup compatibility is unchanged.
- Reduced-motion/reserved-aspect declarations, eight-resource shell installation without media, separate optional-media cache bounds, offline/cache failures and uncached range requests.

### Phase 5 execution record - 2026-12-04

- Existing five suites: **151 passed, 0 failed**, unchanged.
- New exercise suite: **21 passed, 0 failed**.
- Combined six-suite result: **172 passed, 0 failed, 0 skipped**.
- All modified JavaScript/new test syntax checks: passed. Editor diagnostics and final whitespace checks: passed.
- No failing automated tests or assertion weakening. A content review replaced an inappropriate generic leg-press alternative for calf work with a supported unloaded calf raise. The guide-completeness check explicitly accepts that useful non-registry variant.
- No real-time waits, new packages/server, browser automation, personal browser-record reads/writes, commit, push or deployment.

### Actual asset coverage and manual acceptance

[EXERCISE_ASSETS.md](./EXERCISE_ASSETS.md) records **33 unique movements; 0 verified animations; 0 static demonstrations; 33 missing visual demonstrations with offline instructional fallbacks; 0 media bytes**. Source collection licensing statements are not treated as proof of exact exercise accuracy or original-author ownership. Automated tests cannot certify either.

1. Have a qualified trainer review all 33 guides, secondary-muscle descriptions, alternatives and equipment-specific setup. Confirm the legacy generic Leg curl variant with the user/gym.
2. Before shipping visual media, inspect the exact movement/equipment/start/end positions and establish each file's redistribution rights, original creator, attribution and any share-alike conditions. Verify real playback on target devices; synthetic test approval is never production approval.
3. At 320/375/390/430px, check collapsible technique, visible set inputs, reading order, search/filter focus and Add to template with VoiceOver and the iPhone keyboard.
4. Navigate to the library during an active workout/rest, read alternatives, return and reload. Confirm set counts, values, completion markers, history and timer association/deadline are unchanged.
5. Upgrade/reopen offline under `/FitTrack/`; confirm the eight-resource shell and all authored instructions work without network requests or media. Real future media load/error/native-controls checks remain pending until licensed files exist.
6. Retain existing Safari storage/background/audio limitations. A release promising a verified GIF library remains blocked by absent reviewed media; the explicitly permitted instructional-fallback implementation is available now.

## Phase 4B automated checks

### Three-working-set preference update - latest results

Run the same five-suite command below. The latest combined run passed **151 tests, 0 failed, 0 skipped**: 31 persistence + 24 workout + 40 timer + 16 UI + 40 program tests. All application/new-test syntax checks passed. This supersedes the earlier 141-test execution record below. No test failed during this update and no corrective test loop was needed.

Ten added checks verify:

1. Every built-in exercise prescribes three sets and every new built-in session initializes three unchecked rows per exercise.
2. Five-day totals 12/12/15/18/15 = 72, plus PPL/Combined/A-E session totals.
3. Stable A-E IDs, repetition/duration targets and original rest settings alongside revised set defaults.
4. Existing two-set active snapshots, checked values, history, timer and custom templates preserved through reload and backup restore.
5. Legacy records without definitions recover their recorded two-set targets without adding rows or changing values.
6. Previous two-set performance prefills the first two new rows; the third is blank/unchecked; custom templates still start with their own saved two-set count.
7. Add/Remove Set permits two/four-set customization and preserves those choices after reload.
8. Planning estimates reflect actual counts, configured rests, timed targets and unilateral work without mutating records.
9. Program preview total 72, revised session totals, new-session progress and estimate refresh after manual set changes.
10. Resumed old sessions display their own two-set recommendations and original progress counts rather than new defaults.

**Intentional assertion changes:** only expected working-set counts of 2 in the built-in prescription checks were changed to 3: five-day cable fly/straight-arm pulldown/face pull/cable crunch/hammer curl, PPL reverse pec deck and plank, and the shared four-day shoulders/abs definition. Existing custom two-set fixtures and assertions in the other suites are unchanged. No tests were removed and no assertions were loosened to hide failures. The preserved disabled V1 source retains its original prescriptions as historical reference.

**Manual acceptance still pending:** on iPhone, confirm new sessions show three rows, older sessions/custom templates retain saved rows, per-session preview totals and duration ranges are readable, and Add/Remove Set updates progress. Duration ranges are planning estimates, not measured time or a guarantee of a 60-minute session. Existing Phase 4/4B device, keyboard and offline update checks still apply.

```text
node --check app.js
node --check data.js
node --check sw.js
node --check tests/programs.test.cjs
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs tests/programs.test.cjs
```

[tests/programs.test.cjs](./tests/programs.test.cjs) adds 30 deterministic tests using actual catalog definitions, persistence/workout operations and app handlers with in-memory storage and a fixed clock. Coverage:

- All four programs; exact exercise ordering/set/repetition/seconds prescriptions; shared leg/shoulder days and unchanged A-E definitions.
- New-install default versus existing-user migration, selected-program save/reload and original V1 key preservation.
- Independent progress, switching between three/five days, full cycles, manual out-of-order sessions, repeated finish credit and missed weeks without resets.
- Partial/empty workout behavior; active snapshot/timer protection; credit attributed to the source program after switching.
- Stable aliases, no equivalent registry duplicates, cross-program/legacy performance reuse and frozen historical snapshots.
- Explicit muscle/equipment/rest/type/measurement metadata, unilateral per-side counts, unchanged volume, bodyweight and timed compatibility.
- Recovery from actual checked primary-muscle sets, preserved fatigued days and an all-candidates-recent rest suggestion.
- Reload/backup with selected program, independent progress, custom templates, active session and rest timer.
- Corrupted program/progress/measurement backups rejected without overwriting valid state; simulated quota failures during activation/start/finish and successful retry.
- Home program/target/progress rendering, accessible preview controls, preview without activation, save error messaging, protected Resume, manual session start, shared-library templates and replacements.
- Relative offline cache assets and updated cache version without external dependencies.

### Phase 4B execution record - 2026-12-04

- Final syntax checks for application/data/service-worker scripts and the new test script: passed.
- Existing suites: **111 passed, 0 failed** (31 persistence + 24 workout + 40 timer + 16 UI), unchanged.
- New program suite: **30 passed, 0 failed**.
- Final combined five-suite run: **141 passed, 0 failed, 0 skipped**.
- The first regression run found an unnecessary second migration write caused by different progress-field serialization order. One targeted correction restored byte-idempotent migration without changing the test.
- A new backup test initially compared plain-object and intentionally null-prototype template dictionaries. Its fixture assertion now compares JSON backup contents, preserving all field comparisons and the hardened restore implementation. No existing assertions changed.
- No unresolved automated test failures. No dependencies, browser automation, additional server, commit, push or deployment were used. Tests use synthetic records, not personal browser data.

### Phase 4B manual acceptance (not executed)

1. At 320/375/390/430px and desktop, open Change Program/More, preview all four plans and expand days. Check wrapping, numeric inputs, focus, VoiceOver labels and target-set readability.
2. On a new origin, confirm five-day default. On an existing installation, confirm A-E remains selected until explicit activation; export a private backup before testing real data.
3. Finish several sessions on irregular weekdays, switch programs, return after a missed week, and verify each rotation persists independently. Save a partial session and verify sets remain in history without crediting that day as fully complete.
4. Start a workout/rest, change the preferred program, Resume, reload and inspect unchanged active sets, replacement, position and timer. Complete it and confirm credit goes to its original program.
5. Verify unilateral per-side instructions and per-dumbbell weights; compare recorded summary/history volume to entered kg x count once. Confirm no hidden two-side/two-dumbbell multiplier.
6. Export/restore and reopen offline under `/FitTrack/`; verify program selection, progress, custom templates and active snapshots after the cache update.
7. Existing iOS background audio/vibration limits, storage quotas and concurrent-tab write limitations still require care; recovery remains an estimate from primary-muscle sets rather than a readiness measurement.

## Phase 4 automated checks

```text
node --check app.js
node --check data.js
node --check sw.js
node --check tests/ui.test.cjs
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs
```

[tests/ui.test.cjs](./tests/ui.test.cjs) adds 16 dependency-free deterministic tests. They execute the real renderers/event handlers with simulated DOM nodes, LocalStorage, timestamps, timeouts and intervals. Coverage:

- Six SVG navigation controls, names, active-page semantics and preserved sessions/timers across tabs/settings/backup.
- Dashboard values derived from saved history, food and dated measurements; unknown recovery/empty states without fake weights.
- Workout input labels/modes, completed styling, all existing action selectors, elapsed label updates/cleanup and accurate progress.
- Timed exercise labels, imported-name escaping, running/paused/expired timer presentation and retained timer controls.
- Accessible visible validation/persistence errors and successful retry.
- Existing diet-day preferences, saved calorie/protein display and missing optional calorie labels.
- Actual chronological measurement change, chart alternatives, labeled measurement inputs and empty history.
- Existing private photo records, category/upload labels, descriptive alternatives and empty timelines.
- History cards, captions/column headings, preserved summary totals and safe escaping of imported content.
- Template label escaping, keyboard/focus/safe-area/reduced-motion declarations and the relative offline shell cache inventory.

### Phase 4 execution record - 2026-12-04

- Requested three-script syntax checks plus the new UI test syntax check: passed.
- Existing three suites: **95 passed, 0 failed, 0 skipped** (31 persistence + 24 workout + 40 timer).
- Combined four-suite run: **111 passed, 0 failed, 0 skipped**, including **16 UI tests**.
- No failing tests or test correction attempts. Existing assertions were not weakened or modified.
- Editor diagnostics: no errors in changed application JavaScript, HTML, CSS, service worker or UI tests.
- No new server, browser automation, package install, commit, push or deployment. Tests use synthetic fixtures, not the user's browser records.
- The data engine and existing regression files remain unchanged. These checks do **not** prove pixel layout, actual overflow avoidance, touch target geometry or physical iPhone accessibility.

### Phase 4 manual acceptance checklist (not executed)

| Environment | Required checks |
| --- | --- |
| 320, 375, 390 and 430px viewports | Every screen, long imported names, all timer statuses and 24-hour countdown, set inputs/removal, open history tables, form validation and notices: no unintended horizontal scrolling or overlap. |
| Desktop and landscape | Centered layout, navigation, keyboard-only operation, visible focus and long text wrapping. |
| iPhone Safari and standalone PWA | Safe areas, portrait/landscape, scroll to numeric inputs, number/decimal keyboards, focus-based nav hiding/restoration, and no fixed controls covering the active input. |
| Accessibility | VoiceOver reading order/names, dynamic error and completion announcements, 200% text zoom/larger system text, reduced motion, measured contrast and actual touch targets. |
| Workout lifecycle | Begin/resume custom and A-E sessions, edit/check sets, complete/skip/undo/replace exercises, browse history, adjust timer, close/reload and finish/discard; confirm all records and timer associations survive as expected. |
| Offline and subdirectory | Load/update the Phase 4 cache under `/FitTrack/`, then reopen offline; verify SVGs, styles, scripts, icons, backup and locally saved photos. |
| Alerts and background | Lock/background during running and paused rests; verify deadline reconciliation on return. Sound may need user interaction; background alerts and vibration are not guaranteed on iPhone. |

The focus-based navigation rule uses CSS `:has()`. Older browsers lacking this selector keep the padded bottom navigation; keyboard avoidance there needs separate manual evaluation. Existing multi-tab and storage-capacity limitations remain. No Phase 5 assets or advanced analytics were added.

## Phase 3 automated checks

```text
node --check app.js
node --check data.js
node --check sw.js
node --check tests/timer.test.cjs
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs
```

[tests/timer.test.cjs](./tests/timer.test.cjs) contains 40 deterministic tests. Pure data operations and actual application event handlers run with in-memory storage, a mock clock, an interval registry and optional mock audio/vibration APIs. No real-time waiting, browser automation, server or new dependencies are required.

Coverage includes:

- Formatting at 0, 59, 60, 90 and 120 seconds; fractional-second rounding and zero clamping.
- Start, deadline-based countdown, simulated background inactivity, expiry, pause/resume, running/paused/expired extensions and all duration choices.
- Compound/isolation/core defaults and persisted customization; Ready/Skip without completing sets or passing unfinished exercises.
- Atomic set completion/rest start, rejected validation, failed saves and retry; exercise rest without duplicate final-set timers.
- Running/paused reload, expired restoration, visibility and page-show reconciliation, interval cleanup and no duplicate intervals or expiry alerts.
- Finish/discard success and quota failure, session/exercise association, history/review navigation, skip/replacement and accurate upcoming work.
- V1/V2 backups without timers, optional timer defaults, current timer round-trips and corrupted backup rejection without data loss.
- Optional alerts, disabled/unsupported/denied APIs, expiry persistence failure, retry notification cleanup and previous-performance display.
- Set-removal index shifts, source removal, failed-removal retry and immediate upcoming-context refresh after editing a completed exercise.

### Phase 3 execution record - 2026-12-04

- Resumed the existing uncommitted implementation without discarding changes. Initial verification: **91 passed, 0 failed** (55 existing + 36 timer tests).
- Review identified set-index shifts after removal, stale displayed upcoming work after edits, and an expiry retry notice that did not clear. Targeted fixes added four tests and strengthened the existing retry assertion.
- Final requested combined run: **95 passed, 0 failed, 0 skipped**: **31 persistence + 24 workout + 40 timer**. The original 55 regression tests are unchanged.
- Syntax checks for the three application scripts and timer test file: passed. No additional JavaScript module was introduced.
- Editor diagnostics: no errors in changed JavaScript, CSS or timer tests.
- No unresolved automated failures. Physical-device checks remain outstanding; mock API tests do not establish real Safari audio, vibration, layout or offline update behavior.

### Pending Phase 3 device acceptance

1. On iPhone Safari and the installed PWA, start rest, lock/background for longer than the duration, then return. Confirm expired 0:00 and no automatic completion or advancement.
2. Pause, close/reopen, and confirm the same paused duration; resume and verify the deadline. Reload a running timer and extend an expired timer.
3. Confirm touch targets, long exercise names, readable countdown/progress and visible retry errors on narrow screens.
4. Enable alerts through a user gesture and test foreground sound where permitted. Repeat with alerts disabled. Background sound/notifications and vibration are not guaranteed; APIs may be unavailable and audio can require another gesture after reload.
5. Check service-worker cache update and offline launch using the Phase 3 shell. These checks were not performed during this execution.

## Phase 2 automated checks

```text
node --check app.js
node --check data.js
node --check sw.js
node --test tests/persistence.test.cjs tests/workout.test.cjs
```

[tests/workout.test.cjs](./tests/workout.test.cjs) adds 24 deterministic tests. The 31 tests in [tests/persistence.test.cjs](./tests/persistence.test.cjs) are unchanged. No packages, servers or browser automation are used. New coverage includes:

- Set addition/removal, minimum set count, index checks, and previous valid-performance prefill.
- Invalid weight/count rejection, checkbox validation, bodyweight and timed exercises.
- Explicit exercise completion with validation, transactional advancement, quota failure and retry.
- Reviewing/editing completed exercises, reopening status, and clearing checked-set values.
- Durable skipping and undo, retained performed sets, and no automatic finish on the last skip.
- Resume and compatible backup restoration with completion/skip state; invalid markers are rejected.
- Empty-workout rejection, partial confirmation/cancellation, full completion and duplicate prevention.
- Accurate duration, completed/skipped exercises, sets, repetitions, timed seconds, volume and muscle totals.
- Actual app handlers for autosave, visible validation errors, retry, completion progress, detailed history, imported-text escaping and history access during active workouts.

### Phase 2 execution record — 2026-12-03

- All three requested syntax checks: passed.
- Combined suite: **55 passed, 0 failed, 0 skipped** (31 persistence + 24 workout), on the first combined run.
- Editor diagnostics: no errors in changed JavaScript, CSS and new tests.
- `git diff --check`: passed; only Git line-ending conversion notices.
- No test corrections or unresolved automated failures. No browser or physical-device checks were performed; layout, Safari storage and offline installation/update behavior remain manual checks.

## Phase 1 automated checks

Run from the repository root with Node.js and Git already installed:

```text
node --check app.js
node --check sw.js
node --check data.js
node --test tests/persistence.test.cjs
```

The suite uses Node's built-in test runner, strict assertions and VM contexts. V1 fixtures are derived from the actual `main` source, including original plans, initial state and set counts. DOM/storage adapters execute the actual browser scripts without browser automation, a local server, dependencies, or filesystem data writes. Storage failures are simulated; the India date check runs with `TZ=Asia/Kolkata` at 01:30 local time.

### Required coverage

1. V1 migration preserves history, diet, measurements, photos, preferences, draft and original labels.
2. Repeated migration preserves identifiers and does not duplicate records or rewrite normalized storage.
3. Custom templates and workout definitions survive reload.
4. Exercise replacements persist without changing A–E or earlier snapshots.
5. Resume preserves ID, position, values and skipped exercises.
6. Missing legacy custom definitions preserve sets using safe placeholders.
7. Successful finish persists history and clears the draft atomically.
8. Quota errors and general LocalStorage exceptions return explicit failures.
9. Failed finish retains the draft and unsaved edits; retry succeeds.
10. Repeated finish with the same session ID creates only one record.
11. Compatible V1 backup restoration normalizes optional properties.
12. V2 backup restoration retains custom templates, replacements and history after reload.
13. Invalid nested backup structures are rejected without data loss.
14. Template deletion persists while leaving history and drafts intact.
15. Future template mutations do not alter saved snapshots.
16. Local dates before 05:30 in India use the correct day; historical dates remain untouched.
17. Recovery considers valid completed sets only.

Additional cases cover failed restore/deletion, corrupt startup data, migration quota failure, empty measurements, preference preservation, duplicate legacy IDs, replacement safeguards, previous-performance attribution, and actual app event handlers for save retry, resume, deletion confirmation, restore validation, recovery rendering and storage-access recovery. Static checks verify notification markup and inclusion of the data layer in the offline shell.

### Execution record — 2026-12-03

- `node --check app.js`: passed.
- `node --check sw.js`: passed.
- `node --check data.js`: passed.
- `node --test tests/persistence.test.cjs`: **31 passed, 0 failed, 0 skipped**, using Node v24.21.0.
- Editor diagnostics: no errors in the changed JavaScript, HTML, CSS or test files.
- `git diff --check`: passed; Git emitted only line-ending conversion notices.

The first test invocation stopped on a fixture setup error (an object literal evaluated as a statement). Parenthesizing the expression fixed it; the subsequent 28-test run and final expanded 31-test run passed. No unresolved test failures remain. No browser or physical-device checks below were executed during Phase 1.

## Pending manual browser checks

1. Start A-E workouts; add/remove sets; edit set values; complete and skip exercises.
2. Confirm completed sets immediately persist after reload and unfinished sessions resume.
3. Confirm rest timer uses the displayed timestamp-derived countdown after tab backgrounding.
4. Finish a session once and reload; confirm no duplicate record appears.
5. Log library and custom foods; add and delete body measurements; add and delete compressed photos.
6. Create a custom template using library exercise names, use it, and delete it.
7. Export a backup, alter data, restore it, and verify validation rejects malformed JSON.
8. Seed fittrack-v1 with V1 data, open V2, and confirm sessions, food, body, photos, preferences, and draft remain present.
9. Serve under a subdirectory such as /FitTrack/ and verify manifest, service worker, and assets resolve.
10. Load once online, then use airplane mode to verify the cached shell.

## Pending physical iPhone checks

- Safari Add to Home Screen and standalone launch.
- Safe-area layout on notched and Dynamic Island devices.
- Backgrounding/locking during rest and workout resume.
- Storage quota behavior with a large photo collection.
- Vibration/audio behavior and iOS autoplay restrictions.


## Phase 5B media verification

- Nine real CC0-declared MP4 candidates: publisher SHA-256 match, browser decode and timestamp sampling succeeded; movement suitability failed. These are source-evaluation checks, not approved demonstration tests. Evaluation downloads were removed.
- Preserve all 172 regression tests, including the intentional zero-media assertion because actual approved coverage is still zero. Add a guard ensuring rejected candidates cannot silently appear as approved mappings.
- Real-asset offline caching, native iPhone playback and full-motion trainer review remain blocked until suitable assets are obtained. Existing synthetic tests exercise cache/failure/logging/timer behavior only.

Phase 5B verification result: **173 passed, 0 failed** across all six suites (all 172 existing tests retained plus one rejected-candidate guard). `node --check` passed for app.js, data.js, sw.js and tests/exercises.test.cjs. No editor diagnostics were reported. These results do not certify real-asset offline playback or exercise form.

## Phase 5C: alternative demonstration sources

- Two actual local MP4 demonstrations: flat barbell bench press and seated dumbbell shoulder press, credited to Goulart under each video's CC BY-SA 4.0 license from wger. Original, unmodified files total **4,652,794 bytes**; attribution/license/provenance are recorded in [EXERCISE_ASSETS.md](./EXERCISE_ASSETS.md).
- Three verified original-page instructional links: incline dumbbell press and leg extension (Muscle & Strength), and plank (ScottHermanFitness). Internet required; nothing is downloaded from these publishers.
- Coverage: **2 animations, 0 static demonstrations, 3 external links, 28 written-only fallbacks** among 33 exercises. Five-day bodybuilding: 2 local + 3 external of 24 exercises. All instructions remain offline.
- Added explicit labelled start/finish photo switching for future licensed pairs; tested with fixtures only. Free Exercise DB photo provenance remained insufficient for bundling; no static coverage is claimed.
- Native controls, opt-in loading, no autoplay and reduced-motion behavior remain. Optional complete-file caching now supports cached video byte ranges offline; storage/eviction failures retain written instructions and workout logging. No mandatory media precache.
- Existing IDs, programs, three-set defaults, historical records, active drafts, nutrition and rest timers are unchanged. No new persistence schema or dependencies. Shell cache advanced to phase5c-1.
- Physical Safari/iPhone offline playback and qualified trainer review remain pending. Historical zero-media statements above/below refer to earlier checkpoints and are superseded by this section.

Phase 5C final validation: **178 passed, 0 failed** across all six suites (151 persistence/workout/timer/UI/program regressions plus 27 exercise/media tests). All 173 existing test cases remain; the two exercise assertions that intentionally required zero media/bench fallback now require actual video coverage and lazy native video markup. Five new cases cover real MP4 integrity/provenance, photo-pair switching, unsafe pair fallback, external links/state preservation and cached offline ranges. Existing UI tests are unchanged; their loading-placeholder regression was fixed in the renderer. Syntax checks passed for app.js, data.js, sw.js and tests/exercises.test.cjs; editor diagnostics and git diff --check passed.


## Phase 6 - performance, progressive overload and analytics

Progress & analytics is available from More. Views derive from saved session snapshots; opening charts, changing date ranges or browsing the calendar never writes workout records, active drafts, timers or rotation state. Everything runs offline from local records; the existing media mappings remain unchanged. The service-worker shell cache is now `fittrack-v2-phase4-1-programs-1-sets3-1-phase6-1`, with the same eight shell resources and no new dependency.

### Calculation definitions

- Eligible work requires a checked, valid completed set with positive whole repetitions/seconds, finite nonnegative recorded load and valid optional RIR. Unchecked, invalid and skipped exercise rows are excluded. Missing effort stays missing; no weights, reps, duration or records are fabricated.
- Exercise history shares canonical IDs across programs only when the saved movement name/variant, equipment, mode, weight basis and repetition basis also match. Legacy missing conventions are inferred from saved equipment/mode/name without rewriting snapshots. Unknown equipment stays distinct. Different physical machines cannot be distinguished unless their saved identity/equipment differs.
- Recorded volume = sum(recorded kg * completed repetitions), counted once. Dumbbell kg means per dumbbell; unilateral repetitions mean per side. This is a comparable recorded-load index, **not physical total tonnage**; neither dumbbell count nor side count is multiplied. Holds contribute seconds, not lifting volume. Weekly volume is separated by exercise/convention rather than presented as a misleading mixed-machine total.
- Exercise records show last date, completed sets, highest observed working weight, best reps at each recorded weight, best session recorded volume and longest valid timed hold. These are working-set records; no estimated 1RM is produced. Session-to-session deltas require the same measurement convention and completed-set count; volume changes can still reflect different exercises' target/effort conditions and are not a strength diagnosis. History session counts include partial sessions containing eligible performed sets.
- Weekly calculations use local Monday through today: nonpartial saved sessions with valid work, partial sessions separately, valid working sets, recorded reps, hold seconds and recorded minutes. Partial sessions contribute eligible work without advancing program rotation. Duration is summed once per eligible session and never inferred from missing historical values. Weekly target defaults to 3 and is user configurable (1-14).
- Direct muscle sets use saved primaryMuscles, otherwise the saved legacy muscle group. A set can directly train multiple primary muscles; per-muscle totals therefore need not sum to overall sets. Frequency is the number of eligible sessions per direct muscle, counted once each. Secondary muscles are not counted as direct work.
- Calendar dates are saved local calendar strings. Months align Monday-Sunday. Unlogged dates remain unlogged; only explicit existing `restDays` date entries display rest. This phase adds no fabricated rest/missed-day records or rest-day logging workflow. Select a date to inspect existing detailed history, workout/program name and target groups.
- Charts cover 4 weeks (today plus prior 27 days), 12 weeks (today plus prior 83 days), 6 calendar months, or all dates through today. Working load, total session reps and comparable recorded volume are separate series; holds show longest set duration. SVG charts include titles and an accessible table of exact recorded sets. One point is a valid data series; empty ranges display an empty state.

### Conservative double progression and effort

Optional RIR is available in a collapsed Effort control per set: not recorded, 0, 1, 2 or 3+. The value 3 represents the 3-or-more category, not an exact count. Existing records without RIR remain unchanged. New optional fields are `set.rir`, `settings.increments` (keyed by exercise/measurement convention) and `settings.weeklyTarget`. No analytics aggregates or PR flags are persisted; existing backup validation accepts the optional fields and rejects invalid values.

Recommendations use the latest compatible saved session. All prescribed working sets must reach the upper rep/duration target. Otherwise maintain load and gradually build reps/time. Mixed working weights, recorded RIR 0, or a decline at comparable load/set count prompt maintaining/reviewing recovery, technique and load. Achieved targets may suggest +2.5 kg for barbell/machine/cable or +1 kg per dumbbell by default; each exercise/convention can configure its actual equipment increment. Increments over 10% are blocked. These defaults are suggestions, not claims about equipment availability. Missing RIR makes the increase explicitly conditional on good technique and manageable effort; technique is never automatically inferred. Timed targets progress by a small duration increment (up to 5 seconds, approximately 10% of the upper duration target), with no arbitrary weight increase. Bodyweight movements recommend controlled repetition progression. **Nothing automatically edits logged or entered weight.**

New PR notices appear only after successful workout persistence, only for strict improvements/new load-specific rep records. Ties and repeated session IDs are not new records. Reload does not replay a notice; failed persistence leaves the draft for retry and announces no PR. A first valid performance establishes a baseline record. Comparing prior snapshots avoids additional stored PR data.

### Validation and manual release checks

`tests/analytics.test.cjs` covers history, measurement separation, double progression, increments/effort, bodyweight/holds, records, partial work, direct muscles, calendar/ranges, invalid input, RIR/backup compatibility, accessibility, active state protection and successful-save PR delivery. Existing tests are retained unchanged.

Run syntax checks for app.js, data.js, sw.js and tests/analytics.test.cjs, then:

```text
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs tests/programs.test.cjs tests/exercises.test.cjs tests/analytics.test.cjs
```

Manual checks: physical iPhone/Safari offline navigation and service-worker upgrade; narrow-screen charts/calendar; screen-reader labels/focus; optional RIR during normal logging and after quota retry; PR save failure/retry/reload; analytics navigation while rest and media are active; exercise-specific increment availability and technique review. Analytics are descriptive and recommendations conditional, not an assessment of recovery, technique or medical readiness. Missing/ambiguous legacy conventions cannot be safely merged. Existing media coverage and iOS alert/storage limitations remain. No Phase 7 work, dependency installation, commit, push or deployment is included.

Phase 6 final result: **208 tests passed, 0 failed** across all seven suites: all **178 existing regression cases** plus **30 new analytics cases**. Syntax checks passed for app.js, data.js, sw.js and tests/analytics.test.cjs; git diff --check passed. Two initial new-test fixture issues were corrected (existing normalization adds current:0; toast text is in noticeText). Final boundary checks also cover six-month end-of-month clamping and incompatible workout previous-performance filtering. No browser automation, dependency installation, personal-record migration/write, commit, push or deployment was performed. Ready for final manual release testing, not unconditional production sign-off.

## V2.0.0 final release audit

Phase 8A result: **213 passed, 0 failed** (all 208 existing tests preserved + 5 targeted release checks). Syntax and diff checks passed. Fixed unreadable-photo error handling; confirmed unchanged manifest identity and production URL. Desktop synthetic layout inspection covered 320/375/390/430px without accessing real browser data. Physical iPhone/installed-PWA upgrades and private backup/privacy approval remain pending: **NO-GO until the manual gates pass**. See [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md) for passed checks, manual desktop/iPhone checklists, migration/upgrade evidence, privacy concerns, deployment and rollback steps. No commit, push, merge or deployment performed.
