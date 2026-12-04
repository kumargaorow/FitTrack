# FitTrack — personal iPhone PWA

A static, light-theme, offline-first fitness tracker. No build tools, npm, account, server database or API keys needed.

## Windows: test locally
1. Extract FitTrack.zip.
2. Open a terminal in the FitTrack folder (the folder containing index.html).
3. With Python 3 installed, run `python -m http.server 8000` (or `py -m http.server 8000`).
4. Visit http://localhost:8000 in Edge or Chrome. Do not open index.html by double-clicking: service workers require localhost or HTTPS.

## Install on iPhone
1. Deploy the contents of this folder to any static HTTPS host. For example, create a GitHub repository, upload the files at the repository root, then enable GitHub Pages from Settings > Pages, Deploy from a branch, main / (root). Use the HTTPS address Pages provides. Public hosting exposes the source files, not your locally logged data. Do not upload backup files or photos to the repository.
2. Open the HTTPS URL in Safari on your iPhone. Wait for the first page load while online.
3. Tap Share > Add to Home Screen (on newer iOS versions enable Open as Web App if shown) > Add.
4. Launch FitTrack from your home screen. Test logging a workout and opening it in airplane mode after the first successful online load.

A plain HTTP address on your Windows PC's LAN is not enough for offline PWA support. Use HTTPS hosting for iPhone. No Apple Developer account or App Store submission is necessary.

## Features and usage
- Home: weekly session count, latest weight, daily protein, next A/B/C workout and elapsed-time recovery indicators.
- Workout: Five-Day Bodybuilding, Three-Day Push/Pull/Legs, Four-Day Combined Muscle Split, original A-E full-body routines, custom templates, validated sets, bodyweight and timed holds, previous performance, explicit exercise completion, skip/undo, partial-workout confirmation, summaries and detailed history. Active workouts resume from saved exercise definitions. Progressive overload recommendations are not implemented in active V2 code.
- Diet: Indian veg days Tue/Thu/Sat, nonveg Sun/Mon/Wed/Fri, a searchable food library, custom protein and optional calorie logging. Portions/protein estimates are not individualized medical advice.
- Body: starting weight 74.5 kg, optional waist/chest/arm/thigh, weight trend and history.
- Photos: choose front/side/back progress pictures, stored as compressed JPEG locally.
- Backup: export/import JSON, including photos and current draft. Import replaces all data. Keep backups private.

## Privacy and limitations
No analytics or network data upload by the app. Local storage is device/browser/origin-specific, not encrypted by the app, and may be cleared by iOS or the user. It has limited capacity; export backups frequently, especially with photos. The installed home-screen app may have separate storage from Safari depending on iOS version. No account sync, Apple Health, native notification, App Store binary or hosted URL is included. Rest timer may not alert when the screen is locked; it recalculates remaining time on return. Recovery is a simple 48-hour elapsed-time heuristic, not a physiological measurement. Starting loads are deliberately unspecified.

## Files
[index.html](./index.html) (shell), [style.css](./style.css) (light-theme design system, responsive layouts, workout controls and notifications), [app.js](./app.js) (UI/event handlers), [data.js](./data.js) (validation, migration, persistence and workout operations), [manifest.webmanifest](./manifest.webmanifest) (installation metadata), [sw.js](./sw.js) (offline caching), icon PNG files, [tests/persistence.test.cjs](./tests/persistence.test.cjs) and [tests/workout.test.cjs](./tests/workout.test.cjs), and [tests/timer.test.cjs](./tests/timer.test.cjs), and [tests/ui.test.cjs](./tests/ui.test.cjs), and [tests/programs.test.cjs](./tests/programs.test.cjs), [tests/exercises.test.cjs](./tests/exercises.test.cjs), and [EXERCISE_ASSETS.md](./EXERCISE_ASSETS.md).

## Verification
JavaScript syntax checked with Node. Actual iPhone installation and browser interactions require testing on your device. To update deployed source, bump CACHE in sw.js to a new version so the offline cache refreshes.

## Phase 1: data persistence and stability

The active storage key remains `fittrack-v2`, with `version: 2` and `schemaVersion: 1`. Phase 1 changes persistence and error reporting without redesigning the workout UI or rest timer.

| Field | Meaning |
| --- | --- |
| `templates[name]` | Persisted exercise objects, including stable `id`, `name`, `muscle`, `equipment`, `sets`, `min`, `max`, and `rest`. |
| `draft.id` / `sessions[].id` | A session gets its ID when started and keeps it when finished; retries replace that ID rather than append another record. |
| `draft.definition` / `sessions[].definition` | Independent `{id, name, ex}` snapshots. Each exercise includes its ID and name. Snapshots are frozen in memory and serialized with the workout. |
| `draft.sets`, `current`, `skipped` | Values/completion flags, resume position, and skip reasons. Missing optional properties are normalized. |
| `food`, `body`, `photos`, `goal`, `settings` | Existing records and preferences are retained, including original historical dates. Other existing metadata is retained. |

Exercise replacements create a new snapshot for the active workout only. A–E and the source template remain unchanged. Replacement clears that exercise's entered values after the replacement prompt; completed sets must first be unchecked to prevent accidental reassignment. Template edits or deletion do not affect existing draft/history snapshots.

### Migration and restoration

- Existing V2 data is preferred. If absent, V1 is validated and migrated without changing or deleting `fittrack-v1`.
- Missing record IDs are generated deterministically; existing IDs are retained. Duplicate legacy records are preserved with distinct IDs. Repeated migration does not append records or rewrite already-normalized state.
- V1 built-in workouts receive snapshots using their original exercise labels and positions. Empty collections remain empty. Missing draft skip lists and positions are initialized.
- Old custom session codes such as `X...` cannot reliably be matched to a template: the checkpoint never stored that relationship. Their sets remain intact with clearly labeled unknown exercises and no inferred recovery credit. Replacement choices that were never saved cannot be reconstructed.
- Compatible unversioned V1, version 1, checkpoint V2, and Phase 1 V2 backups are accepted. Required collections, nested sets, definitions, templates, numbers, dates and photo data URLs are validated before confirmation or persistence. Missing optional fields receive defaults.
- Invalid stored data is not reset or overwritten automatically. The recovery screen offers Backup for a raw export or restoration of a valid backup. A raw recovery export is diagnostic data, not directly importable as a fitness backup.
- Restore is a confirmed replacement, not a merge. Validation or storage failure leaves current memory and stored data unchanged. A successful restore includes custom templates, active snapshots and historical snapshots.

### Save failures and recovery

Input changes remain in memory when autosave fails. A persistent accessible notification offers **Retry save**; keep the page open and export a backup before closing it. Finish writes the completed record and cleared draft together in one LocalStorage operation, and only adopts the result after success. Failed finish retains the active draft; retrying uses the same session ID. Confirmed deletion and restore also commit only after successful storage.

New daily dates use the device's local calendar. Historical dates are never shifted. Recovery counts only exercises with valid completed sets, using the saved exercise muscle and session timestamp; unknown muscles and incomplete sets receive no credit.

### Verification and remaining limits

Run `node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs tests/programs.test.cjs`, `node --check app.js`, `node --check data.js`, and `node --check sw.js` from this Git checkout. The tests derive representative V1 fixtures from `git show main:app.js`; no packages, browser, or server are needed. See [TEST_CASES.md](./TEST_CASES.md) for actual results and pending device checks.

LocalStorage remains device/origin-specific and is not a multi-tab transaction database: simultaneous editing in different tabs can overwrite changes. Failed writes cannot survive closing the page unless exported. Actual Safari installation, service-worker updates and offline behavior still need device checks. Verified exercise animations and progression recommendations remain unavailable. Phase 5 supplies movement-specific instructional fallbacks; Phase 3 addresses timer formatting and expiry.

## Phase 2: workout management

1. Start a built-in or custom workout. Previous valid completed sets prefill the matching exercise by its saved ID. New sets also use previous values when available; all start unchecked.
2. Enter a finite non-negative weight, or leave weight blank/use zero for bodyweight. Repetitions and hold seconds must be positive whole numbers. Plank and side plank use seconds; imported definitions can specify their mode. Invalid edits show a message and retain the previous value. Blank counts are allowed while editing, but cannot be marked complete.
3. Add/remove sets as needed (at least one set remains). Accepted edits autosave immediately. Check each completed set, then select **Save & Complete Exercise**. All remaining sets must be checked and valid. The completion marker and next position persist together before advancing; on failure the current exercise stays open with Retry save.
4. Use **Review exercises**, **Previous**, or **Next / review** to revisit exercises. Reviewing does not mark them complete. Editing a completed exercise makes it pending again; clearing a checked set's count also unchecks it. Save it as complete again when ready.
5. **Skip exercise** saves a reason and advances after successful persistence. Skipping keeps any performed sets and values. **Undo skip** makes the exercise editable again. Skipped exercises count separately and do not count as completed; any valid checked sets still count toward actual training.
6. **Finish Workout** is available throughout the workout. At least one valid checked set is required. Unfinished or skipped exercises require confirmation to save a partial workout. Failed saves retain the draft and its ID for retry; successful saves open the detailed history entry and summary.
7. **View history** also works during an active workout. **Resume workout** returns to the same saved exercise, without replacing the draft. History shows each exercise, skip reason, individual set weight, repetitions/seconds and completion status.

Summaries report elapsed duration in rounded minutes (including time away from the app), explicit completed exercises, skipped exercises, valid checked sets, repetitions, hold seconds, lifting volume and muscles actually trained. Lifting volume is entered kilograms multiplied by repetitions for non-timed sets; no body mass is estimated and timed holds do not add lifting volume or repetitions. Per-dumbbell/per-leg entries are not automatically doubled.

### Compatible schema additions

The storage key and schema version remain unchanged; additions are optional for older backups:

- `definition.ex[].mode`: `weighted`, `bodyweight` or `timed`. Missing modes are inferred from the existing exercise name/equipment; stored set values remain unchanged.
- `completedExercises`: unique exercise indexes explicitly saved as complete. These markers are validated on restore, cleared by edits/replacements and persisted with the active draft/history snapshot.
- `sessions[].partial`: records whether any exercise was not explicitly completed at finish.

Older active drafts remain pending until explicitly completed. For older historical records without completion markers, an exercise is displayed as completed only if all of its recorded sets are checked and valid. This is an inference from preserved set data, not evidence that the old app had an exercise-completion action. Unknown legacy custom definitions remain labeled as unknown. Invalid legacy sets remain visible in history and do not contribute to summary totals or prefill.

Phase 2 adds only workout controls and mobile-friendly table/set layout. The Phase 2 checkpoint left the timer unchanged. Phase 3 additions are described below; GIFs remain unimplemented.


## Phase 3: rest timer and Ready

- Checking a valid set saves that set and starts its rest timer in one storage write. Failed validation or persistence does not start a new timer. Saving the exercise keeps the final set's rest deadline, including when rest was already ended with Ready or Skip Rest; it does not restart the same rest.
- **Rest** starts a manual rest for the displayed exercise. Defaults are compound 120 seconds, isolation 90 seconds and core 60 seconds. Classification uses the saved exercise name and muscle. Customize each type under **More** using 60/90/120/180 seconds. The older `settings.rest` preference is retained in backups; new timers use type defaults/preferences.
- **Pause / Resume**, **+15 seconds**, **+30 seconds**, and the duration choices persist immediately. Choosing a duration replaces the remaining time; a paused timer stays paused. Extending an expired timer starts counting again from the time of the extension.
- **Ready** and **Skip Rest** end rest and return to the next unchecked set, or to Save & Complete Exercise if the exercise still needs saving. They never check sets, complete exercises or skip unfinished exercises. Once the source exercise is complete, the next pending exercise is offered. Workout finish remains explicit.
- The rest card shows the saved source exercise, completed set number when associated with a set, remaining sets, upcoming work and previous performance when available. Reviewing another exercise does not relabel the timer. Removing a set updates its associated index; removing the rest source clears that timer only after saving succeeds.
- Countdown and progress use `deadline - Date.now()`, clamped at zero. One foreground interval repaints the display; it is not the clock. Visibility and page-show events recalculate remaining time. Running/paused timers survive reload, and overdue timers become expired when the app runs again. History and navigation preserve rest state. Successful workout finish/discard clears it; failures preserve it with a visible retry action.

### Compatible timer state

The key remains `fittrack-v2`, `version: 2`, `schemaVersion: 1`. The optional top-level `timer` contains `id`, `sessionId`, `exerciseId`, `exerciseIndex`, `setIndex`, `status`, `trigger`, `startedAt`, `deadline`, `duration`, `pausedRemaining`, `upcoming` and `alerted`. Times/durations are milliseconds; settings use seconds. Status is running, paused, expired, ready or skipped. Terminal state is retained until another rest or workout cleanup to avoid restarting rest when saving an exercise. Live timers are not copied into history.

Older backups without timers normalize to `timer: null`; missing optional alert, paused and upcoming fields receive defaults. A stale session/exercise association is discarded without changing fitness records. Current timer structures and new `settings.restByType` / `settings.restAlerts` preferences are validated on restore. The original V1 key stays untouched.

### iPhone / Safari and other limitations

Alerts are off by default. Enable **Alerts** to allow a short locally generated Web Audio tone and vibration where the browser permits them. Audio is prepared on user interaction; unsupported or denied APIs are caught. An expiry is marked as alerted before attempting playback, preventing repeats after reload even if the browser cannot play it.

Do not rely on background sound, vibration or notifications on iPhone. Backgrounding or locking can suspend JavaScript and audio; no notification service or background audio workaround is included. On return, the stored deadline restores the correct countdown or expired state without requiring background execution. A paused timer remains paused. Sound can require a fresh interaction after reload, and vibration may be unavailable. Physical Safari/PWA checks remain pending.

Changing the device clock can change a timestamp-based countdown. Concurrent editing across browser tabs is not synchronized. Storage failures cannot survive closing the page unless unsaved data was exported. Timer tests use mock APIs and timestamps; they do not certify physical-device audio, touch layout, service-worker updates or lock-screen behavior.


## Phase 4: light-theme UI and accessibility

The interface uses local system fonts and inline SVGs, with shared color, spacing, border, radius, shadow and touch-size tokens in [style.css](./style.css). Primary actions use blue; success and warning states include text as well as color. Focus outlines, a skip-to-content link, reduced-motion support, labeled navigation, form labels and accessible error/retry notifications are included. There are no new external assets, libraries or network dependencies.

### Screens

- **Home:** saved-workout resume, the existing A-E rotation, local date, this week's session count and 3-5 target, latest dated weight, daily protein, recovery estimates and a recent saved-session summary. Missing records display empty states rather than example fitness values.
- **Workout:** elapsed minutes, explicit completion progress, saved exercise details, recommended set/repetition counts, previous performance, numeric inputs and completed-set styling. Add, remove, complete, skip/undo, replace, review and finish actions keep their existing handlers. The demonstration area is a clearly labeled placeholder inside expandable technique information; no exercise GIFs were added.
- **Rest:** stable-width timestamp countdown, linear progress, textual running/paused/expired states, prominent Ready, rest controls and the existing saved upcoming context. Only presentation attributes were added to the tested timer updater.
- **Diet:** existing day preferences, daily protein and entered-calorie totals, food ideas drawn from the existing library and portions, searchable food cards, custom logging and saved-food deletion. Calories with no entered value are labeled as missing. No new nutrition database, meal plans or edit behavior was introduced.
- **Body:** latest dated weight, simple change between the oldest and newest saved weights, the existing chart with a text alternative, optional circumference fields and measurement history. No new measurements are generated by the redesign.
- **Photos:** labeled local upload/category controls, private photo cards, dates, descriptive image alternatives, deletion and an empty timeline state. No upload service was added.
- **History and More:** expandable saved-session cards, readable individual-set tables with captions/column headings, the existing summary totals, custom templates, rest/alert preferences and a direct shortcut to the existing backup/restore interface.

### Mobile behavior and verification limits

Content uses fluid grids with narrow-screen rules for 320/375/390/430px viewports, safe-area padding and desktop navigation. Set removal moves onto another row below 360px instead of squeezing the number inputs. Primary controls have at least 44px targets; the completion checkbox is inside a larger clickable label. The bottom navigation has reserved content space and is hidden while an input/select in the main content has focus using CSS `:has()`. Workout actions remain in document flow, not fixed over the keyboard. This focus rule requires a browser supporting `:has()`; older browsers retain navigation plus the reserved bottom padding.

Elapsed workout time is a read-only label refreshed every 30 seconds while the workout screen is visible, and on return from backgrounding. It uses the existing start timestamp, adds no saved fields and does not replace the rest countdown. All storage keys, schemas, workout calculations, backup formats and data migration remain unchanged; [data.js](./data.js) and the original 95 tests are unchanged.

Run the syntax checks and all four suites described in [TEST_CASES.md](./TEST_CASES.md). The final automated result is **111 passed, 0 failed** (95 regression + 16 UI). These VM/source checks do not verify real layout, VoiceOver, keyboard avoidance or iPhone behavior. Manual viewport, desktop, standalone-PWA, offline-cache update, contrast/zoom and physical Safari checks remain required before release. iOS sound/background/vibration limitations from Phase 3 still apply.

The offline cache is now `fittrack-v2-phase4-1`; inline SVGs require no extra cache entries. Relative asset paths and the existing manifest scope remain compatible with `/FitTrack/`. Cache updates do not change LocalStorage records. Phase 5 animations and later analytics remain unimplemented.


## Phase 4B: multiple training programs

Open **Change Program** on Home or **More > Training Programs**. Choose a preview, expand its days to inspect exercises and target sets, then select **Activate**. Previewing never changes your selected program. Activation is adopted only after a successful save; errors offer Retry save. Switching while a workout is active changes the preference for future sessions only. Resume keeps the active snapshot, entered sets, exercise position and rest timer.

| Program | Sessions |
| --- | --- |
| Five-Day Bodybuilding Split | Chest; Back; Legs; Shoulders and Abs; Biceps and Triceps. |
| Three-Day Push/Pull/Legs | Push; Pull; Legs and Core. |
| Four-Day Combined Muscle Split | Chest and Triceps; Back and Biceps; Legs; Shoulders and Abs. |
| Existing Flexible Full-Body A-E | A/B/C rotation with optional D/E. All built-in exercises now default to three working sets; other exercise metadata is preserved. |

A completely new installation (neither V2 nor V1 storage present) starts with Five-Day Bodybuilding. Existing installations/backups with no program preference retain Full-Body; select another program explicitly. No historical workout is assigned to a new split automatically. The suggested five-day week is Mon Chest, Tue Back, Wed Legs, Thu Rest, Fri Shoulders and Abs, Sat Arms, Sun Rest. This is guidance only: attendance dates never reset a rotation. With three visits in a week, continue the remaining five-day sessions on later visits, or explicitly switch programs.

### Rotation and recovery

- Each program remembers its own completed session keys, cursor and cycle count. Switching between programs preserves both histories and both rotations; it does not transfer completion credits between different splits.
- Fully completed program workouts advance their source program only after the completed record and progress are saved together. A partial workout retains its performed sets in history but does not advance the program rotation. Skipped exercises make the workout partial. Discarded or empty workouts do not advance it.
- Manual session choice is available, including days outside the suggested order. A repeated day does not count twice in the same rotation. Completing every required day begins the next rotation; neither Monday nor missed days trigger this.
- Full-Body preserves its legacy saved-session behavior for older untagged A-C records. Optional D/E and custom template sessions do not advance a core program rotation. Deleting a history entry does not silently undo an earned rotation credit.
- Recommendations start with the next incomplete day, then prefer an incomplete day whose primary muscle groups were not trained within the existing 48-hour estimate. They use actual valid checked sets, including sets in partial workouts, not merely planned exercises. A reordered recommendation leaves all unfinished days pending. If every remaining day was recently trained, the interface suggests rest while still allowing manual selection.

Recovery is a primary-muscle elapsed-time estimate, not a medical/readiness assessment. Secondary-muscle metadata is available in the library but does not add inferred training credit or change the established recovery totals. Program length does not guarantee an exact 60-minute duration; use the existing partial-save controls if your session runs long. A saved partial workout is not automatically merged into a new session later.

### Shared exercises and measurements

The exercise library registers every supplied movement once with a stable ID, primary/secondary muscle groups, equipment, compound/isolation/core type, rest duration and measurement conventions. Equivalent labels such as Flat Barbell Bench Press/Flat bench press and Dumbbell Lateral Raise/Lateral raise resolve to shared IDs. Legacy Dumbbell biceps curl performance can be reused for Biceps curl without rewriting historical records. EZ-bar curls and dumbbell curls remain distinct. Program prescriptions override set/repetition targets without duplicating the registered movement.

Default rest is compound 120 seconds, isolation 90 seconds, core 60 seconds; existing per-type user preferences still take priority. Straight-arm pulldowns explicitly use isolation rest rather than the older name-only heuristic. New exercises are available to custom-template creation and replacement, with the existing completed-set replacement safeguards.

- Dumbbell loads are entered **per dumbbell**, not the sum of the pair.
- Barbell/EZ-bar and machine/cable loads are entered as **total load** (include the bar for barbells).
- Unilateral row repetitions are **per side**. Perform both sides, then check the one set. Do not add another set just to record the second side.
- Bodyweight uses blank/zero weight; timed holds use seconds and add no lifting volume.
- The established volume metric remains **entered kg x count once**. No automatic multiplier for two dumbbells or two sides is added. This preserves legacy totals; it is an entered-load reference, not a reconstructed whole-body tonnage estimate. Values with different measurement conventions should not be interpreted as directly equivalent tonnage.

The workout and per-set inputs, timer context and historical exercise details explain these conventions. Existing saved weights/counts are never rescaled.

### Compatible persistence additions

The storage key remains `fittrack-v2`, `version: 2`, `schemaVersion: 1`; `fittrack-v1` is untouched.

- Optional `training.selectedProgram`: `bodybuilding-5`, `ppl-3`, `combined-4` or `full-body`.
- `training.progress[programId]`: `{cycle, cursor, completed, creditedSessionIds}`. Completed session keys apply to the current rotation; stable credited workout IDs prevent duplicate finish/retry credit. The credit ledger survives history deletion.
- New program drafts/history include `programId` and `programSessionId` alongside the existing stable session ID and immutable definition snapshot. Changing programs does not modify the snapshot.
- Optional exercise snapshot fields: `primaryMuscles`, `secondaryMuscles`, `type`, `weightBasis`, `repsBasis` and `unilateral`. Existing `mode` still controls weighted/bodyweight/timed handling.

Older backups normalize absent training fields and seed full-body rotation progress from existing saved A-C work, without rewriting the historical records. Missing optional progress entries can be reconstructed from tagged history. Existing valid fields are retained. Invalid program IDs, rotation shapes or measurement metadata are rejected before restore changes data. All program activation/start/finish writes are transactional with the existing LocalStorage error handling. Completed history and new rotation progress are committed in one operation.

The shared catalog lives in [data.js](./data.js); no new script or external asset is required. The offline shell version is `fittrack-v2-phase4-1-programs-1-sets3-1`, with relative paths preserved for `/FitTrack/`. All **151 tests pass** (111 unchanged regression + 40 program tests). See [TEST_CASES.md](./TEST_CASES.md) for exact commands, coverage and pending manual device acceptance. Phase 5 GIFs and unrelated analytics remain unimplemented.


### Phase 4B preference update: three working sets

Every exercise in all four built-in programs now starts with **exactly three working sets**, including every original A-E exercise. Names, stable IDs, repetition/seconds targets, muscle groups, equipment and prescribed rest durations are unchanged. This intentionally supersedes earlier two-set prescriptions in Phase 4B. Add Set and Remove Set remain available; customized active set counts persist without being forced back to three.

| Five-Day Bodybuilding session | Default working sets |
| --- | ---: |
| Chest | 12 |
| Back | 12 |
| Legs | 15 |
| Shoulders and Abs | 18 |
| Biceps and Triceps | 15 |
| **Full rotation** | **72** |

PPL totals are 15/18/18 (51 across the rotation). Four-Day Combined totals are 15/15/15/18 (63). Full-Body A/B/C each have 18 sets; optional D/E each have 15 (54 core sets, 84 including both optional sessions).

This is a **new-workout default**, not a data migration to three sets. Existing active drafts, performed sets, saved history and custom templates retain their exact set counts and definition snapshots, including two-set exercises. For older records without a saved definition, recovery infers targets from the number of recorded set rows without adding rows. The original V1 code/storage is untouched. New three-set sessions reuse available previous weights/repetitions by stable exercise ID; if only two previous sets exist, those two prefill and the third starts blank and unchecked.

Previews, workout selection, Home and active workouts show the applicable set totals and a clearly labeled estimated duration range. New progress denominators use the actual new rows; resumed old sessions continue to show their saved row counts. Estimates are computed from 8 minutes of warm-up, one minute per exercise transition, 30-60 seconds per repetition-based set (twice that allowance for per-side exercises), timed holds using their prescribed seconds range, and configured type-based rest after sets except the final workout set. Bounds round outward to five minutes. Manual Add/Remove Set and rest preferences update this planning estimate. It is not remaining time, a promised session length, or a replacement for measured elapsed minutes in workout history.

Ten additional automated checks cover all built-in defaults and new-session initialization, the 72-set total, unchanged A-E metadata, two-set snapshots/custom-template preservation through reload/restore, missing-definition recovery, previous-performance reuse, manual customization, estimates, previews and progress. Explicit outdated two-set expected targets in the program-prescription tests were updated to three; custom two-set fixtures and all other regression assertions remain in place. Final combined result: **151 passed, 0 failed**.


## Phase 5: exercise guidance and searchable library

**Actual visual coverage: 0/33 verified animations, 0/33 static demonstrations; 33/33 movement-specific instructional fallbacks. Total new media size: 0 bytes.** This is the permitted fallback implementation, not a completed GIF collection. The bounded asset-source review and full inventory are in [EXERCISE_ASSETS.md](./EXERCISE_ASSETS.md). No third-party assets or copied dataset instructions were included; no license or original-creator attribution is invented for absent assets.

Open **More > Exercise library**, or **Browse exercise library** during a workout. Search names or target muscles, combine muscle-group/equipment filters, and clear filters without saving fitness data. Each card has an expandable setup, execution, breathing, common-mistake and safety guide, required equipment, primary/secondary muscle descriptions, recommended rest and alternatives. Alternative buttons navigate to related registered entries; the calf guide also describes an unloaded supported option. Use **Add to custom template** to append the registered exercise to an existing or new template using transactional save/retry. Duplicate movement entries are not added to the same template.

Active workouts show the same movement-specific guide in a collapsed technique card. Set inputs and completion actions stay immediately available; demonstrations are optional and never gate logging. The saved exercise ID, canonical alias and equipment must match the guide. Unknown/custom or mismatched imported definitions show an explicit unmatched fallback instead of unrelated form instructions. Replacement refreshes the matching guide without changing historical records. The legacy generic Leg curl entry acknowledges that its original data does not identify seated versus lying equipment, and defers exact setup to the machine placard/gym staff.

All guidance is original project-authored instructional text, not professional form certification. A qualified trainer should review the 33 entries, equipment assumptions and alternatives before production reliance. Muscle descriptions are display content only: they do not rewrite stored muscles, alter recovery credit, introduce exercise identities, change volume or rescale weights. No workout, history, draft, timer, nutrition or measurement schema changed. Four programs, three-set defaults, saved custom counts, previous performance and backup compatibility remain intact.

### Media and offline policy

No GIF/video URLs were fabricated or hotlinked. Targeted review did not yield a visually inspected, exact-match animation with confirmed redistribution rights. RepDB free terms exclude its animation previews, the inspected CC0 illustration collection disclaims qualified form review, and individual wger media was not verified. Details and primary-source links are recorded in the inventory. No media compression/conversion was performed because no approved input media was obtained.

The optional renderer accepts only reviewed relative `assets/exercises/` image/video entries with source/license metadata. There are currently **no approved entries**. Its loading/failure behavior is tested with synthetic fixtures only. Future videos use explicit Load, native Play/Pause controls, `preload="none"`, no autoplay and a fixed aspect ratio; static images are lazy-loaded. Reduced-motion users are never forced into playback. Failure replaces only the media panel and leaves written guidance/set logging intact.

The shell installs the same eight lightweight resources. Original guidance lives in the already cached [data.js](./data.js). Future optional local media has a separate cache limited to 20 full responses with declared size up to 4 MiB each, with no mandatory media precache, no range-response caching and safe handling of cache failure. Offline missing visuals show the text fallback. The new shell cache is `fittrack-v2-phase4-1-programs-1-sets3-1-phase5-1`; relative paths remain suitable for `/FitTrack/`. No LocalStorage keys are deleted during service-worker activation.

### Verification and release limits

Run all six suites:

```text
node --check app.js
node --check data.js
node --check sw.js
node --check tests/exercises.test.cjs
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs tests/programs.test.cjs tests/exercises.test.cjs
```

Result: **172 passed, 0 failed** (151 unchanged regression + 21 exercise tests). Media-handler tests simulate approved files and failures; they do not verify a real GIF/video, exercise form or legal rights. No media path-existence check is represented as actual asset coverage: the registered media list is empty.

Before release, complete qualified technique review and physical iPhone/Safari checks for reading order, narrow-screen expansion, filtering, keyboard/focus behavior, resumed logging and offline upgrades. A visual-library release additionally requires obtaining/inspecting appropriate licensed assets and documenting attribution per file. Existing iOS alert/background, storage capacity and concurrent-tab limits remain. Phase 6 analytics were not implemented.

### Phase 5B: actual media remains blocked

A bounded follow-up evaluated nine downloaded CC0 MP4 candidates with matching publisher hashes and successful Chromium decoding. None passed exact movement verification; they were removed and no media was registered. A Commons bench video also had an unresolved permission deletion notice. Actual coverage remains **0/33 animations, 0/33 static demonstrations, 0/24 bodybuilding exercises; 0 bytes shipped**. See [the verification record](./EXERCISE_ASSETS.md#phase-5b-verification-attempt-2026-12-04). Phase 5B is incomplete; functional synthetic media tests cannot substitute for suitable licensed exercise footage.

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
