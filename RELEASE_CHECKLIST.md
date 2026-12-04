# FitTrack V2.0.0 release checklist

Audit date: 2026-12-04. Candidate branch: `feature/fittrack-v2`; audited starting checkpoint `5124cee`. Phase 7 is deferred to V2.1. No commit, push, merge or deployment was performed.

## Decision: NO-GO pending manual release gates

No unresolved confirmed code blocker remains in this audit. Production migration, installed-PWA upgrades and physical iPhone behavior still require the checks below. Automated success is not production deployment approval.

## Repository and production identity ? passed

- Correct repository: origin `https://github.com/kumargaorow/FitTrack.git`, branch `feature/fittrack-v2`; starting tree clean.
- Reviewed `git status`, recent log, remotes, main-to-HEAD diff, current source/tests, manifest, media provenance and documentation.
- Production URL remains **https://kumargaorow.github.io/FitTrack/**. Read-only HTTP check returned **200**, HTML, at the same URL. The web tool could not retrieve it; Windows HTTPS client succeeded with normal certificate validation. This checks availability only, not deployment revision or authenticated Pages settings.
- Manifest `id`, `start_url` and `scope` all remain `./`, byte-equivalent values to main. No URL, repository slug or install identity change.
- Release label/meta: V2.0.0 / 2.0.0. Shell cache: `fittrack-v2-phase4-1-programs-1-sets3-1-phase6-1-release-2.0.0`; compatibility prefix retained for existing tests. Optional media cache unchanged.

## Automated verification ? passed

- **213 passed, 0 failed**: all 208 existing cases plus five release tests. No existing test was removed or weakened.
- Syntax: `node --check app.js`, `node --check data.js`, `node --check sw.js`; syntax checks for all test JavaScript files.
- Command executed includes all seven requested suites plus `tests/release.test.cjs`:

```text
node --test tests/persistence.test.cjs tests/workout.test.cjs tests/timer.test.cjs tests/ui.test.cjs tests/programs.test.cjs tests/exercises.test.cjs tests/analytics.test.cjs tests/release.test.cjs
```

- `git diff --check` passed.
- Migration tests use fixtures derived from actual `main:app.js` original V1 structures. They cover history, diet, measurements, synthetic photo data, preferences, active drafts/skips, stable IDs, idempotence, original V1 key retention, missing definitions, templates, backups, invalid restore rejection and quota/read failures.
- Program/workout/timer/analytics suites cover all four programs, three-set defaults, replacement, prefill, completion, partial save/rotation, skips, timestamp/reload timer states, optional RIR, conditional progression, PR save/duplicate handling, calendar/charts/weekly math and active-state protection.
- Media tests check the two actual MP4 hashes/paths/container data, attribution metadata, external-link markup, safe loading failures, synthetic photo switching and cached byte ranges. These do not certify exercise form or physical Safari decoding.
- Release worker tests verify eight existing relative shell files, install failure not activating an incomplete shell, old cache cleanup preserving optional media/unrelated caches, and no LocalStorage access. PNG icon signatures and 192/512 dimensions passed.

## Confirmed bug fixed

Unreadable photo decoding previously rejected without a visible error and leaked its temporary object URL. `addProgressPhoto()` now catches decoding/canvas failures, shows an accessible alert and always revokes the object URL. Failed decoding does not modify memory or storage. Successful encoding still uses the existing save/retry mechanism. A synthetic failing Image test verifies the error and unchanged records. No real photos or fitness records were opened.

## Migration and upgrade readiness

**Synthetic data checks passed; installed-device upgrade is pending.** Migration writes only V2 storage and leaves the original V1 key intact. Valid V2 data takes precedence thereafter; V1 is not a continuously synchronized backup. Missing metadata is normalized without inventing RIR or rewriting saved historical dates/conventions. Legacy full-body progress is derived from completed history; existing users retain full-body preference until explicit selection; new-user default remains bodybuilding-5. Custom templates/session snapshots stay independent.

The worker installs the complete shell before activation, never precaches optional videos, preserves LocalStorage and does not reload an active page. Existing loaded pages continue their running code until the owner safely reopens/reloads. No update prompt or forced reload was added. Code-level cache simulation cannot establish a real iOS upgrade or cross-version multi-tab safety.

## Mobile/accessibility inspection ? limited desktop check passed

A standalone, script-free HTML document was rendered from synthetic VM fixtures with the actual stylesheet and generated workout, analytics, library, program and history DOM. It was opened under `file:` and did not read the application origin, its LocalStorage or any personal records. One bounded desktop Chromium viewport pass checked widths **320, 375, 390, 430** (844 height): no horizontal overflow, no unlabeled inputs/selects and no visible buttons below 44px height in that document. Calendar cells exceeded 24px width; they are not claimed to be 44px wide at 320px. The synthetic analytics fixture had empty charts; populated-chart behavior is unit-tested, full visual/device readability is pending.

Source inspection confirms viewport-fit, safe-area top/bottom spacing, bottom-content padding, focus indicators, numeric input modes, labels and reduced-motion/no-autoplay behavior. Representative contrast ratios: white/primary 5.17, secondary/white 5.43, nav-muted/white 4.76, success text/background 5.21, warning text/background 6.84. These pass 4.5:1 for the checked pairs only; gradients, disabled controls, full WCAG conformance, VoiceOver, keyboard behavior and physical safe-area layout remain manual checks.

## Public repository privacy ? bounded scan passed, owner review pending

Tracked working-tree inventory contains application code/docs/tests, two app icons and only the two approved exercise MP4s plus license/provenance. No fitness backup/export, private progress-photo file, rejected evaluation media or unrelated corporate document was identified. Synthetic tests intentionally contain example measurements and tiny photo strings; source also retains the longstanding V1/default seeded measurement (74.5kg), not a newly accessed personal record. Owner should approve publishing those pre-existing example constants.

A bounded tracked-text scan found no common GitHub/AWS token signatures, private-key blocks or populated password/API-key patterns. This is not a comprehensive secret scan of all historical blobs. Author history includes personal Gmail and corporate `adeccogroup.com` email addresses, alongside GitHub noreply. No Git history was rewritten. Owner must accept that exposure or request a separately planned remediation; configure a GitHub-provided noreply author for future commits if desired.

Added `.gitignore` excludes FitTrack backup/recovery JSON names, private export/photo directories, environment files, dependencies and temporary audit output while keeping approved media and provenance eligible. Ignore rules cannot untrack already committed files or guarantee that every possible private filename is excluded. Review staged paths before every public commit.

The two video files retain per-asset Goulart / CC BY-SA 4.0 attribution, original source links, unmodified status, license text and hashes in [EXERCISE_ASSETS.md](./EXERCISE_ASSETS.md) and [provenance](./assets/exercises/provenance.json). No new media rights claims were added. Professional technique and independent chain-of-title review are not automated certifications.

## Manual desktop checklist ? pending

- [ ] Use synthetic data in a separate browser profile. Review actual production backup only privately by its owner, never in a public issue/repository.
- [ ] Start/close/reopen/resume; exercise all four programs and custom templates; verify replacements and three default sets.
- [ ] Add/remove/edit sets; optional RIR; complete exercises; skip/undo; cancel partial completion; confirm partial saves and rotation.
- [ ] Test Rest/Ready/Pause/Resume/+15/+30/Skip, expired extension, navigation and reload while running/paused.
- [ ] Inspect populated charts, range filters, calendar date/month navigation, direct-muscle summaries and conditional recommendations; confirm no weights change automatically.
- [ ] Finish a PR workout once; simulate storage failure; retry; reload; confirm one history record and no repeated PR notice.
- [ ] Log diet/measurements, upload a valid photo, reject a broken photo, create/use/delete a custom template; restore valid V1/V2 backups and reject corrupt backups without changes.
- [ ] Load both local videos explicitly, follow three external links, then test missing media and offline cached video seeking while workout logging/timers remain usable.
- [ ] Keyboard-only navigation, focus visibility, 200% zoom and readable chart/history tables.

## Manual physical iPhone checklist ? pending (not performed)

- [ ] Safari and existing Home Screen installation: open at the unchanged production URL and verify safe areas/nav at device widths 320/375/390/430 where available, portrait/landscape and larger text.
- [ ] Numeric keyboard, input scrolling, RIR select, VoiceOver labels/focus, calendar touch targets and populated chart readability.
- [ ] Lock/background during rest; reopen/reload running, paused and expired timers; test optional sound/vibration without assuming background delivery.
- [ ] Airplane mode after shell install: resume and log workouts, navigate analytics/history/library, finish and reopen.
- [ ] Download/cache a local video online, then airplane-mode playback/seek; verify written fallback after eviction or failed fetch.
- [ ] Upgrade an existing V1 installed PWA using synthetic V1 storage in a dedicated test device/profile: verify one migration, repeat launch, all collection counts/dates, original V1 key and draft retention.
- [ ] Test a V2-to-V2 installed upgrade during an unfinished workout: no forced reload, no missing draft/timer, consistent shell after safe reopen.
- [ ] Test realistic photo storage pressure and private export/restore. Never clear the user's browser data to test recovery.

## Owner's production data backup ? pending, must precede deployment

1. On the production device, finish or safely save the active set and use one tab/PWA instance. Export with the existing Backup tool before deploying; V1 and V2 both expose a private export path.
2. Save the file to a private folder outside the repository and any public cloud/share. Backups include photos/measurements and must never be attached to GitHub.
3. Privately confirm that JSON is readable and contains the expected sessions, food, body, photos and draft. Keep the original export immutable, plus a second private copy.
4. Record only aggregate counts/dates locally for upgrade comparison; do not provide this agent actual data. Validate restore using a separate private test environment if feasible.
5. Do not uninstall the PWA, clear Safari site data, delete keys or treat the stale original V1 key as a current V2 backup.

## GitHub Pages deployment preparation ? pending approval

1. Complete manual gates and owner privacy review; obtain explicit production approval.
2. Review the exact diff and staged paths; exclude private files; manually commit/review the release candidate. This audit does not commit or merge.
3. In repository Settings > Pages, confirm the existing publishing source/workflow. Its actual authenticated settings were not inspected; do not assume main/root or create a replacement workflow.
4. Merge/publish only through that existing reviewed Pages mechanism. Keep repository `FitTrack`, base path `/FitTrack/`, manifest identity and production URL unchanged.
5. Confirm the Pages job succeeds and the public URL serves V2.0.0 before inviting the owner to safely reopen. Do not force reload during an active workout.

## Production upgrade verification ? pending approved deployment

- [ ] Correct URL and V2.0.0 label; manifest/icon requests resolve below `/FitTrack/`.
- [ ] New worker/cache active after a safe reopen; HTML loads compatible data.js/app.js/style.css.
- [ ] Owner privately compares collection counts, dates, snapshots, photos, draft/timer, templates, selected program and independent rotations with the predeployment backup.
- [ ] Reopen twice: no repeated migration, duplicate sessions, PR notices or automatic program reset.
- [ ] One offline smoke workout and online/offline media fallback pass. No browser-storage deletion.

## Rollback ? manual only

- Keep a reviewed last-known-good **V2-compatible** commit and complete shell snapshot before release. Starting checkpoint `5124cee` is a candidate, subject to manual review; it is not an instruction to deploy it.
- If a blocker appears, stop new edits and privately export current V2 data first. Publish the reviewed V2-compatible shell through the existing Pages mechanism, with a fresh cache identifier if files differ; preserve URL, scope and storage keys.
- Reopen only after saving/backup; verify record counts, drafts/timers and offline shell. Cache cleanup must never include LocalStorage clearing.
- Do not simply deploy original V1/main code after V2 data has accumulated: V1 reads its old key and cannot represent newer V2-only records. A V1 rollback requires an explicit, separately reviewed data reconciliation plan. Never overwrite current records with a stale backup automatically.

## Known limitations and release gates

- Media: 2 local videos, 0 photo demonstrations, 3 external links, 28 written-only of 33 guides; full visual coverage is not promised.
- iOS background sound/vibration/execution are unreliable; timestamp recovery is the supported timer approach.
- Concurrent tabs have no conflict merge/locking; use one writer. Storage is quota-limited and may be evicted/cleared; private backups remain necessary.
- Different physical machines/resistance scales are not interchangeable; dumbbell/unilateral volume is the recorded-load index, counted once. Ambiguous legacy conventions stay separate.
- Progressive overload is optional and conditional on technique/effort, not professional assessment or automatic load selection.
- Remaining release gates: physical-device upgrade/offline checks, complete manual functional/accessibility checks, owner's private predeployment backup and public-author/seed-constant privacy sign-off. No confirmed unresolved code blocker after this audit; **NO-GO until these gates and deployment approval are satisfied**.
