# Changelog

## V2.0.0 ? release candidate (2026-12-04; not deployed)

- Consolidates persistence/migration, workout programs and three-set defaults, reliable set/exercise/workout saving, rest timer, partial exercise demonstrations and offline analytics. Phase 7 deferred to V2.1.
- Fixes unreadable-photo errors and object-URL cleanup; retains existing fitness data and storage keys.
- Adds private-export ignore rules, consistent release labels and a new shell cache revision without changing the production URL or manifest identity.
- Release audit: **213 passed, 0 failed** (208 regressions + 5 release tests). See [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md) for pending physical iPhone, installed-upgrade, backup, privacy and approval gates. Not production-approved yet.


## Unreleased - Phase 5: exercise guidance and demonstration fallbacks

- Inventoried 33 canonical movements across all four programs, replacements and custom templates without adding exercise identities or changing saved snapshots.
- Added original movement-specific setup, execution, breathing, mistakes, safety, muscles/equipment, rest and alternatives. Workout technique stays expandable so logging is immediately available; unknown/mismatched saved movements get a safe unmatched fallback.
- Added a searchable Exercise Library with muscle/equipment filters, related-entry previews, and transactional Add to custom template using existing template persistence.
- Documented a bounded media-source/license assessment in EXERCISE_ASSETS.md. **0 verified animations, 0 static demonstrations, 33 instructional fallbacks; 0 bytes of new media.** No third-party media or unverified URLs shipped. Qualified form review and licensed visual assets remain release limitations.
- Added opt-in local-media loading/native controls, reserved layout, no autoplay, reduced-motion styling and isolated media error states. These future-media paths are tested with synthetic fixtures, not claimed as shipped demonstrations.
- Kept mandatory shell installation to eight resources; separated optional bounded media caching and handled cache failures without affecting fitness LocalStorage.
- Added 21 exercise tests; all prior 151 tests are unchanged. Final result: **172 passed, 0 failed**. Syntax checks and editor diagnostics passed; actual device/form/license verification remains manual.
- Bumped cache to `fittrack-v2-phase4-1-programs-1-sets3-1-phase5-1`. No dependencies, framework, backend, nutrition changes or Phase 6 analytics.

## Unreleased - Phase 4B: multiple training programs

### Preference update: three working sets

- Standardized every built-in exercise in PPL, Combined, Bodybuilding and Full-Body A-E to three working sets. Replaced only two-set default prescriptions; retained exercise names/IDs, repetition/duration targets, muscles and rest settings.
- Revised five-day totals to Chest 12, Back 12, Legs 15, Shoulders/Abs 18, Arms 15: **72 working sets** per full rotation.
- Kept active/history snapshots, performed sets and saved custom templates unchanged. Missing-definition recovery retains recorded row counts; previous performance still prefills new sessions, leaving an unmatched third set blank.
- Added read-only planning-duration ranges and refreshed preview/session totals. Progress continues to use actual active rows; Add/Remove Set remains fully functional.
- Added 10 checks, bringing the program suite to 40 tests and the combined total to **151 passed, 0 failed**. Updated only explicit outdated two-set targets in the existing program-prescription assertions; preserved custom two-set tests and all other coverage.
- Updated offline cache to `fittrack-v2-phase4-1-programs-1-sets3-1`. No schema reset, personal-record update or Phase 5 work.

### Original Phase 4B implementation

- Added Five-Day Bodybuilding (new-install default), Three-Day Push/Pull/Legs and Four-Day Combined Muscle Split alongside the unchanged Full-Body A-E definitions.
- Added accessible program previews/activation, manual session starts, dashboard program/rotation/target details and recovery-aware suggestions using actual checked sets.
- Persisted independent rotations without weekday resets. Active workouts/timers and historical snapshots survive program changes; partial workouts retain work without advancing a new program rotation.
- Added a deduplicated movement registry with stable aliases, muscle/equipment/type/rest/measurement metadata, cross-program prefill, template support and exercise replacement. Kept entered-load volume unchanged with explicit per-dumbbell/per-side guidance.
- Extended compatible V1/V2 migration and backup validation with optional training progress and program/session metadata. Kept original V1 storage intact. Program selection/start and finish/progress commits preserve state on storage failure.
- Added 30 program tests. All 111 existing regression tests remain unchanged: final **141 passed, 0 failed**. Syntax and editor checks passed; physical-device acceptance remains pending.
- Updated the offline shell to `fittrack-v2-phase4-1-programs-1`; no new assets, packages, framework, GIFs or advanced analytics.

## Unreleased - Phase 4: UI/UX redesign

- Added a consistent light theme with CSS tokens, local system typography, inline SVG icons, rounded cards, restrained shadows, focus outlines and reduced-motion support.
- Redesigned Home, active Workout, rest-timer presentation, Diet, Body, Photos, workout History, custom-template cards, recovery, settings and backup/restore presentation.
- Added read-only elapsed workout minutes, explicit exercise progress, completed-set styles, clearer empty states, saved-record summaries, diet calorie display and chronological measurement change.
- Added six labeled navigation controls, active-page semantics, safe-area spacing and responsive narrow/desktop layouts. Fixed navigation hides while main form fields have focus in browsers supporting CSS `:has()`; workout controls stay in normal flow.
- Retained all functional selectors and existing persistence/workout/timer actions. The data engine, storage schemas and all 95 regression tests are unchanged. No fitness records were altered.
- Added 16 deterministic UI renderer/handler and shell checks: combined result **111 passed, 0 failed**. Syntax checks and editor diagnostics passed. Real viewport/Safari/VoiceOver and offline-device checks remain pending.
- Updated the offline cache to `fittrack-v2-phase4-1`; no new external assets or dependencies. No Phase 5 GIFs or advanced analytics.

## Unreleased - Phase 3: rest timer and Ready

- Added a persisted, session-bound timestamp timer with automatic rest after a successfully saved set and rest after exercise completion without duplicate final-set rest.
- Fixed whole-minute formatting, zero-clamped expiry, restarting expired timers with extensions, pause/resume, interval cleanup and stale session state.
- Added Rest, Ready, Skip Rest, +15/+30 seconds, 60/90/120/180 duration choices, type defaults (120/90/60), optional alerts and touch-friendly countdown/progress controls.
- Ready respects unfinished exercises. Rest context comes from session snapshots and updates after edits, skips and set removal.
- Added durable transitions, reload/background reconciliation, atomic finish/discard cleanup, visible failures and retry. Successful expiry retries clear their error notice.
- Extended compatible V1/V2 restore validation with optional timer/preferences; kept the V1 key and existing fitness records unchanged.
- Added 40 deterministic timer tests. All 55 existing regression tests are unchanged. Device checks remain pending; background alerts are not guaranteed on iPhone.
- Bumped the offline cache to `fittrack-v2-phase3-1`. No Phase 4 features, new dependencies, framework or backend.

## Unreleased — Phase 2: workout management

- Added validated weight/repetition/seconds editing, bodyweight support, set addition/removal, individual completion and previous-performance prefill. Accepted edits autosave; invalid edits leave previous values intact.
- Added explicit Save & Complete Exercise, persisted completion status, review/edit behavior, and transactional skip/undo/navigation. Editing reopens completed exercises; failed saves do not advance position.
- Added Finish Workout with empty-workout rejection and partial-workout confirmation. Existing stable IDs and transactional persistence prevent duplicate records and preserve drafts on failure.
- Added summaries for duration, completed/skipped exercises, sets, repetitions, hold seconds, lifting volume and trained muscles. Timed holds do not inflate repetition or volume totals.
- Added detailed per-exercise/per-set history accessible during active workouts without losing progress, and only supporting mobile-friendly CSS.
- Added optional compatible exercise modes, completion markers and partial flags. Kept Phase 1 migration, snapshot independence, restore validation and data preservation.
- Added 24 workout tests; all 31 existing persistence tests remain unchanged. Combined result: 55 passed, 0 failed.
- Bumped the offline shell cache to `fittrack-v2-phase2-1`. Rest-timer redesign, GIFs and unrelated features remain deferred.

## Unreleased — Phase 1: data persistence and stability

- Added a shared dependency-free data layer with validated schema version 1 under the existing V2 storage key.
- Persisted immutable exercise definition snapshots and stable session/exercise IDs; custom sessions and replacements now survive reload independently of templates.
- Made workout finish and backup restore transactional with respect to LocalStorage success. Failed writes retain the active data and expose an accessible retry notification.
- Normalized V1/checkpoint V2 drafts, identifiers and settings; preserved all collections, historical dates and the untouched V1 storage key. Missing legacy custom definitions receive placeholders instead of crashes or guessed identities.
- Accepted compatible V1/V2 backups with nested validation before replacing data. Invalid existing storage is blocked from automatic overwrite and can be exported for recovery.
- Consolidated template deletion into one confirmed handler; history and active snapshots survive deletion.
- Restored local calendar dates and based recovery on valid completed sets of snapshotted exercises.
- Added focused Node tests, including real app event handlers with DOM/storage adapters and V1 fixtures derived from `main`.
- Added the data layer to the offline shell and bumped the cache to `fittrack-v2-phase1-1`. Browser/device offline checks remain pending.
- No UI redesign, timer redesign, exercise GIFs, progressive overload, framework or backend changes.

## 2.0.0

Checkpoint scope below describes the earlier implementation; it is not a record of completed device verification. Phase 1 corrects its persistence and backup-validation defects.

- Added versioned V1 to V2 LocalStorage migration without clearing fittrack-v1.
- Added guided exercise-by-exercise workouts, durable set completion, resume, skip, history, volume, and previous-performance prefill.
- Added timestamp-based rest timer with pause/resume, 15/30 second extensions, Ready, vibration/audio where supported, and 60/90/120/180 second defaults.
- Added searchable Indian food library, approximate raw/cooked serving labels, diet logging, measurement trend chart, recovery estimates, and validated backup restore.
- Added exercise documentation with an explicit offline fallback where no verified local animation asset is available.
- Bumped the service-worker cache to fittrack-v2-1 and kept all paths relative for GitHub Pages subdirectories.


## Unreleased - Phase 5B: media verification blocker

- Evaluated nine small CC0-declared MP4s at a pinned source revision: file hashes matched and Chromium decoded three sampled timestamps per clip. Exact useful movement/equipment was not established, so all evaluation files were removed and no mappings were approved.
- Rejected a Commons bench-press candidate with a disputed permission notice. Recorded sources, candidate sizes and verification limits in EXERCISE_ASSETS.md. Coverage remains zero; Phase 5B is incomplete. Application engines and service-worker cache version remain unchanged because no application asset changed.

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
