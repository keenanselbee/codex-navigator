Verification
============

Current verified local release: **2.3.7**. Last verified Desktop release:
**2.3.7**. Last verified Marketplace release: **2.3.2**.
Native macOS/Linux acceptance remains outstanding.

Use [Release preparation](marketplace-release.md) for the current procedure and
[Development](development.md) for build commands. Record each release result here
once; packaging receipts remain the authority for archive and payload hashes.


Verified Desktop release - 2.3.7
--------------------------------

On 2026-12-21, clean commit `2a5660d3c173f4bd30264a97d2c5d05ed6518647`
produced `dist/codex-navigator-2.3.7.vsix` (711,060 bytes, universal).
All 494 archive entries matched the receipt. The Desktop copies of the
VSIX and receipt matched their originals. The VSIX SHA-256 is
`c2b1f4e198174e254d2d8d4daa195fc50ffba7c994b23d16fe7eccfc80d56f58`.

- Three tests reproduced the failures on 2.3.6 and passed after the fixes.
  If activity is unknown, switching accounts prompts before reload. A delayed
  disk scan cannot fill a different checkout under the same dashboard tab.
  Recent files and folder dates respect UTC offsets.
- All 425 tests, the public build and disposable packaging passed in
  `public-only-qroAGD`. All 78 integration checks passed on Windows x64
  with VS Code 1.150.0 in `integration-DR6CY1`, including restart and
  two-window checks.
- The exact VSIX passed five install and reinstall phases in
  `installed-acceptance-eQe9HP`. Each verified 491 files and the manifest.
- Direct upgrades from 2.3.2 (`installed-acceptance-RiOnh4`) and 2.3.6
  (`installed-acceptance-qkCY1w`) preserved settings, starred chats and a
  saved synthetic account. The 2.3.6 upgrade also preserved a TODO, its
  PNG attachment and the Matrix view.

The isolated profiles used simulated hook readiness, chat data, credentials
and legacy licence records. No provider sign-in, normal profile installation
or Marketplace upload was performed.


Verified local release - 2.3.6
------------------------------

On 2026-12-21, clean commit `2e8644710cd2acc894f61721201c1e1cceece18e`
produced `dist/codex-navigator-2.3.6.vsix` (710,688 bytes, universal).
All 494 archive entries matched the receipt. The VSIX SHA-256 is
`9476ef595f39a48aee667166a9e4f4d947d8d7d89f6466379231deebde847f29`.

- All 422 tests, the public build and disposable packaging passed in
  `public-only-BzMprU`. All 78 integration checks passed on Windows x64
  with VS Code 1.150.0 in `integration-ja8Y4W`, including restart and
  two-window checks.
- Switching repositories while a cancelled disk scan was saving could
  leave the next tab showing an active scan. The regression test failed
  before the fix and passed afterwards. The delayed-save fixture showed
  no stale results or paths from the previous repository.
- Browser checks covered 11 tracked and six disk views with three groupings
  and two metrics at 1450 and 395 pixels (204 combinations), 50 repository
  switches, 25 cancellations, and keyboard and mouse resizing on all three
  dividers. Before the indicator fix, the same scanner counted 112,720
  local files in 12.4 seconds with no skips. Five cancellations took at
  most 1 ms each in that run.
- The exact VSIX passed all five installation and reinstallation phases
  in `installed-acceptance-Hi8UDr`. Each phase verified 491 installed
  files and the manifest. The dashboard also passed 12 open and close
  cycles with repeated open commands in `installed-acceptance-SgID1K`.
- Direct upgrades from Marketplace 2.3.2 (`installed-acceptance-F51TsJ`)
  and test build 2.3.5 (`installed-acceptance-qsyHuu`) preserved settings,
  starred chats and a saved synthetic account. The latter also preserved
  a TODO, its PNG attachment and the Matrix view.

All profiles were isolated. Hook readiness, credentials, chat data and
legacy licence records were simulated. No provider sign-in, normal profile
installation or Marketplace upload was performed.

Before the GitHub push, six README image URLs returned 404. Two images,
the advanced guide and the privacy page still served older versions.
Verify the public files again before uploading to the Marketplace.


Verified Desktop test build - 2.3.5
-----------------------------------

On 2026-12-21, the local test build used the working tree based on
`120f49f5276ca6dac7925e94f62e6f11b4ed5742`. The test receipt records
the source hashes. The 710,575-byte universal VSIX and its receipt matched
the Desktop copies of `codex-navigator-2.3.5-test.vsix` and its JSON file.
The VSIX SHA-256 is
`5775e75a2e64cb519f4bad3b0e8199e1f03e147499069944149c2a486c93e13e`.

All 421 tests, the public build, and disposable packaging passed in
`public-only-B9dWVE`. A simulated 350,000-file scan preserved the full
count and byte total with 10,000 individual paths and one extension group.
A local browser fixture exercised the gallery at 1450 and 395 pixels.

All 78 isolated integration checks passed in `integration-EQuwij` after
focusing the test window for the keyboard check. This included gallery
selection, disk views, and restoring the tracked view after restart.
The exact archive passed all five install and reinstall phases in
`installed-acceptance-l0abtD` on Windows x64 with VS Code 1.150.0.
Each phase verified 491 files and the manifest. Chats, accounts, hook
readiness, and legacy licence records were simulated. The test extension
was removed. The regular profile and Marketplace were unchanged.


Verified Desktop test build - 2.3.4
-----------------------------------

On 2026-12-20, the local test build used dashboard commit
`120f49f5276ca6dac7925e94f62e6f11b4ed5742` and uncommitted version and
release notes. The test receipt records the source hashes. The previous
Desktop release remains 2.3.3.

The 704,513-byte universal VSIX and its receipt matched both Desktop
copies, `codex-navigator-2.3.4-test.vsix` and its adjacent JSON file.
The VSIX SHA-256 is
`460de2d51dc4d8977bac2c7329ea43e0e6e7e49ec6a0f7c164c4ea749c884900`.

All 419 tests, the public build, and disposable packaging passed in
`public-only-4D26Kk`. The unchanged dashboard runtime passed 78 checks
in `integration-s3bYcX`, including keyboard navigation and view restoration.

The exact VSIX passed all five install and reinstall phases in
`installed-acceptance-JKLWjt` on Windows x64 with VS Code 1.150.0.
Each phase verified 491 files and the manifest. Chats, accounts, hook
readiness, and legacy licence records were simulated. The temporary
installation was removed. The regular profile and Marketplace were
unchanged.


Verified Desktop package: 2.3.3
-------------------------------

Built from local commit `803ce77303714454f6ec15aecbe513b17002b5f4`.
SHA-256: `f2da8e25a3c15dbd308be8b2c29be495bf737b4eea706065a26784eb2066141e`.
Delivered on 2026-12-18. The universal VSIX is 662,874 bytes. Both Desktop
copies matched the archive and receipt in `dist/`.

All 366 tests, the public build, and disposable packaging passed in
`public-only-ufoK4e`. The README links and hosted listing images were checked.
The runtime was unchanged from `integration-rkuwgN`, so the initial, restart,
and second-window results from isolated VS Code 1.150.0 were reused.

In `installed-acceptance-LkNCtS`, the exact release passed all five install
and reinstall phases on Windows x64. Each verified 480 files and the manifest.
Hook readiness, chats, legacy licence records, and accounts were simulated.
The regular profile was untouched. No Marketplace upload was performed.


Verified Desktop package: 2.3.2
-------------------------------

Public build revision: `029d92f01db70aaabbcddf2c7108583ff9d1cdf1`.
SHA-256: `7975894ec1f433f6c885a8cfe5ef3b90ccd51e50383611f87058f109c7594b10`.
Verified and delivered on 2026-12-13, 627,081 bytes.

All 353 public-only tests, the full build, and disposable packaging passed in
public-only-abRQFk. The tests included local runner cleanup checks excluded
from the release commit. The hosted images are unchanged from 2.3.1.
Isolated VS Code 1.150.0 passed initial, restart, and second-window checks in
integration-y8y3OY. The first attempt (integration-eFwFq2) encountered a
Windows rename error on a synthetic hook record. The retry used the same
code and assertions in a fresh profile.

Synthetic turns verified changing and resetting Keep Awake Target during work.
Native Windows checks confirmed system-only and system-plus-display requests
on the same thread, simulated power transitions, and timeout after lost
renewals. Physical display timeout, laptop unplugging, and authenticated
Codex work were not tested.

The clean build passed all five install and reinstall phases in
installed-acceptance-80owOE, each verifying 474 files and the manifest.
Desktop archive and receipt hashes matched dist/. The regular profile and
interactive demo were unchanged. Marketplace publication remains separate.


Verified Desktop package: 2.3.1
-------------------------------

Public build revision: `4482f57a25ef6a7bdf78c40498f6f1747089c7d3`.
SHA-256: `8447fd762b6b0875e5e26a657c99609a4335de5ef872e76d5658d1757ad4214c`.
Verified and delivered on 2026-12-13, 626,413 bytes.

Keep Awake While Working defaults to Off. The public-only run
public-only-nbBt37 passed 352 tests, the full build, and disposable packaging.
That run included local test-runner cleanup checks excluded from the release
commit. A clean detached checkout of the revision above produced the VSIX.
Documentation links, hosted listing images, and whitespace checks passed.

Isolated VS Code 1.150.0 passed initial, restart, and second-window checks in
integration-rZoLLC after focusing the test window for the keyboard check.
Synthetic activity and a substitute power request verified live preference
changes and release on completion. Separate Windows checks exercised the native
display and system requests, pipe closure, the 20-second timeout, and simulated
AC, battery, and unknown power transitions. Physical unplugging, unattended
sleep, and authenticated Codex activity were not tested.

All five installation and reinstallation phases in installed-acceptance-CgBDws
verified 474 files and the manifest against the exact delivery. Desktop VSIX and
receipt hashes matched dist/. The normal profile and interactive demo were
unchanged. Marketplace publication remains separate.


Verified Desktop package: 2.3.0
-------------------------------

Public build revision: `b7c95bc944d95baf25932083109c969aaa6039da`.
SHA-256: `3efcee33b4ff703090fbdd66c16250fa3fd055516dedc2dcec20b17ecf15c9a7`.
Verified and delivered on 2026-11-11; 622,363 bytes.

Usage Icon Colours (codexNavigator.usageIconColours) is application-scoped and
on by default. Disabling it selects neutral grey percentage artwork through the
existing configuration refresh, preserving quota fill, credits behavior, summary
text, and the details toggle. No website change was requested or made.

All 28 focused tests pass, including every neutral percentage asset's geometry
and palette, default/scope metadata, quota-state preservation, and neutral-command
dispatch. All 349 public-only tests, compilation, full build, and disposable
production packaging pass in public-only-xeDe23. Isolated VS Code 1.143.1 initial,
restart, and second-window checks pass in integration-LUtMU0, including changing
the setting off and on, observing toolbar context updates without a restart,
and using the neutral icon's details toggle. Documentation links and whitespace pass.

The clean-worktree production archive passes all five installation and
reinstallation phases in installed-acceptance-18aeVT, verifying 473 installed
files and the manifest per phase. Desktop archive and receipt hashes match dist/.
The normal profile was unchanged. Synthetic checks do not establish authenticated
provider behavior or native appearance across themes and platforms. Pre-existing
verification-policy and test-cleanup edits remain outside the release commit.

No extension Git push or Marketplace publication was performed. Local-only
evidence and reproduction details are in .codex-temp/neutral-release-cipvwE/RETENTION.txt.
This excluded evidence document preserves the packaged revision and payload.


Verified Desktop package: 2.2.9
-------------------------------

Public build revision: `09b5bbcb5826b8bb2a2eafb9992948c30476f4d5`.
SHA-256: `585fd2f0ce4aa0e1b5e457dc0f88d80697606aee2ffbd6a31fc25af2bc65af30`.
Verified and delivered on 2026-11-11; 534,335 bytes.

The usage-ring centre diamond grows from 5px to 7px. An exact source comparison
confirms this path is the only icon-generation change; outer rings, credits,
colours, and toolbar spacing remain unchanged.

All 347 public-only tests, compilation, full build, and disposable production
packaging pass in public-only-Eeu9Eo. Isolated VS Code 1.143.1 initial, restart,
and second-window assertions pass in integration-dkSqzR. The runner encountered
an EPERM while retaining logs after the checks; log retention and fixture cleanup
completed separately after confirming host shutdown, without rerunning checks.

The clean-worktree production archive passes all five installation and
reinstallation phases in installed-acceptance-r46b6O, verifying 271 installed
files and the manifest per phase. Desktop archive and receipt hashes match dist/.
The normal profile was unchanged. Synthetic checks do not establish authenticated
provider behavior or native appearance across themes and platforms. Pre-existing
verification-policy and test-cleanup edits remain outside the release commit.

No extension Git push or Marketplace publication was performed. Local-only
evidence and reproduction details are in .codex-temp/centre-release-cnMJ5O/RETENTION.txt.
This excluded evidence document preserves the packaged revision and payload.


Verified Desktop package: 2.2.8
-------------------------------

Public build revision: `2acd5c64760bc87f37c0cbad6b12c7ecd1a6caed`.
SHA-256: `c0e1d5b0b0327f6ff6110c077fa943cff0b674700b64cb4be19b2e9b68cf4da6`.
Verified and delivered on 2026-11-11; 534,307 bytes.

Usage and unknown rings now paint a 16px diameter, matching Accounts. Credits
fill the same height while preserving proportions. Button spacing, colours,
commands, and preference behavior are unchanged. Geometry and palette checks
cover all 206 generated icons; the original credits source SVG is unchanged.

Five focused usage checks and all 347 public-only tests pass, with compilation,
full build, and disposable production packaging in public-only-dd3e4L. Isolated
VS Code 1.143.1 initial, restart, and second-window checks pass in integration-Ys8ibz.
The exact clean-worktree production archive passes all five installation and
reinstallation phases in installed-acceptance-fZLQQ9, verifying 271 installed
files and the manifest per phase. Desktop archive and receipt hashes match dist/.
The normal profile was unchanged. Synthetic checks do not establish authenticated
provider behavior or native visual acceptance across themes and platforms.
Pre-existing test-cleanup and verification-policy edits remain outside the release.

The owner requested matching icon sizes in the extension and website demo.
No extension Git push or Marketplace publication was performed. Local-only
evidence and reproduction details are in .codex-temp/size-release-r3I5IL/RETENTION.txt.
This excluded evidence document preserves the packaged revision and payload.


Verified Desktop package: 2.2.7
-------------------------------

Public build revision: `344382c2d02862c10d6989176738325ae402b785`.
SHA-256: `33e0fc41ed7e33f4ffb439ac95390e53107e942903a64c82c36dc658b11e7076`.
Verified and delivered on 2026-11-11; 533,429 bytes and 274 archive entries.

The dark-theme credits icon now uses muted #a0a0a0. It blends with the requested
toolbar appearance; fixed SVG assets do not dynamically inherit theme tokens.
A comparison of all 206 generated icons confirms only dark-credits.svg changed;
light credits, unknown states, and allowance colours are unchanged.

Five focused usage checks and all 347 public-only tests pass, with compilation,
full build, and disposable production packaging in public-only-lOREbn. Isolated
VS Code 1.143.1 initial, restart, and second-window assertions pass in
integration-oS3gsq. The runner then encountered an EPERM retaining logs; after
confirming host shutdown, log retention and fixture cleanup completed separately.
No behavior check was rerun to resolve that cleanup-only failure.

The exact clean-worktree production archive passes installed, expired-record,
active-record, damaged-record, and reinstall acceptance in
installed-acceptance-N1hfJC, verifying 271 installed files and the manifest in
each phase. Desktop archive and receipt hashes match dist/. The normal profile
was unchanged. Synthetic tests do not prove authenticated provider behavior or
native appearance across themes and platforms. Pre-existing test-cleanup and
verification-policy changes remain outside the release commit.

The owner accepted the 2.2.6 inline layout and requested this colour refinement
and the matching website demo update. No extension Git push or Marketplace
publication was performed. Local-only evidence and reproduction details are in
.codex-temp/credits-release-h3EHIg/RETENTION.txt. This excluded evidence document
preserves the packaged revision and payload.


Verified Desktop package: 2.2.6
-------------------------------

Public build revision: `fb74bc88b444a2e1c29738e0775ba0e7fb4e3829`.
SHA-256: `12419568f26c2bb707c28ebe19cbadcd448df5cea7c46721c85599b9e61ac09d`.
Verified and delivered on 2026-11-11; 533,403 bytes and 274 archive entries.

The usage ring toggles inline five-hour and weekly allowance, with whole-number
credits last. Details start hidden, persist across restarts, and update on the
existing usage refresh. Weekly-only plans omit the five-hour field. Clicking
opens no dialog; the native action label is "Toggle usage details".

All 347 unit tests, compilation, full build, and disposable production packaging
pass in public-only-0NnahO. The 26 focused checks cover formatting, toggle
behavior, persistence, refresh, and existing sidebar behavior. Isolated VS Code
1.143.1 integration passes initial, restart, and second-window checks in
integration-Fd2O0I, including the expanded preference across a full host restart.
Documentation links, whitespace, and version metadata checks pass. Pre-existing
verification-policy and test-cleanup edits remain outside the release commit;
the verification harness used the current local test-cleanup tools.

Production packaging used a clean detached worktree of the build revision. The
exact archive passes installed, expired-record, active-record, damaged-record,
and reinstall acceptance in installed-acceptance-3jCSe5. Each phase verifies
271 installed files and the manifest. Synthetic fixtures do not establish
provider-authenticated usage, native toolbar appearance, or macOS/Linux/ARM64
acceptance. Owner acceptance and the website demo update remain pending.

Desktop archive and receipt hashes match dist/. The isolated installed extension
was removed; the normal profile was unchanged. No Git push or Marketplace
publication was performed. Local-only evidence and reproduction details are in
.codex-temp/usage-toggle-release-EFw1cW/RETENTION.txt. This excluded evidence
document preserves the packaged revision and payload.


Verified Desktop package: 2.2.5
-------------------------------

Public build revision: `8a88d9131b0c39cccc076dec663cfc76af385627`.
SHA-256: `1d87659292107a88248227b6d606f086dc8a9c0953ce223988cd50edff07b808`.
Verified and delivered on 2026-11-11; 533,644 bytes and 274 archive entries.

The native toolbar shows one usage ring after Accounts, with five-hour priority,
weekly-only fallback, and a weekly hard stop. Available credits replace exhausted
quota with a neutral icon. Missing or expired usage stays unknown. The heading
retains profile/filter labels, and clicking the indicator shows current details.
Light/dark icon assets and hidden command contributions cover percentage states.

All 345 unit tests, compilation, full build, and disposable production packaging
pass in public-only-KbNQZI. Focused checks cover fractional remaining quota,
window selection, credits, unknown states, context updates, and toolbar ordering.
Isolated VS Code 1.143.1 integration passes initial, restart, and second-window
checks in integration-HZCgyw. Documentation links and whitespace checks pass.
Pre-existing test-cleanup and verification-policy edits remain outside the release
commit; the verification harness used the current local test-cleanup tools.

Production packaging used a clean detached worktree of the build revision. The
exact archive passes installed, expired-record, active-record, damaged-record,
and reinstall acceptance in installed-acceptance-gylexx. Each phase verifies
271 installed files and the manifest. Synthetic fixtures do not establish
provider-authenticated usage, native toolbar appearance, or macOS/Linux/ARM64
acceptance. Owner acceptance and the website demo update remain pending.

Desktop archive and receipt hashes match dist/. The isolated installed extension
was removed; the normal profile was unchanged. No Git push or Marketplace
publication was performed. Local-only evidence and reproduction details are in
.codex-temp/usage-ring-release-Wuc1Rc/RETENTION.txt. This excluded evidence document
preserves the packaged revision and payload.


Verified Desktop package: 2.2.4
-------------------------------

Public build revision: `be02b48619ffc77e6b8d98a3088d4dc4c20bf9e1`.
SHA-256: `abf6bab973a5fb190f757344bea5612f2a19e14e78f1ea6162b2d81e0f8c05fc`.
Verified and delivered on 2026-11-10; 444,355 bytes and 67 archive entries.

The Navigator heading shows the selected account's remaining quota, switching to
whole-number credits when quota is zero and credits are available. Account credit
balances omit fractions. The selected account refreshes every minute while the
window is focused; other accounts retain their existing refresh schedule.

All 341 unit tests, compilation, full build, and disposable production packaging
pass in public-only-9lBzz8. Isolated VS Code 1.143.1 integration passes initial,
restart, and second-window checks in integration-OBmxKS, including heading changes
and whole-credit tooltips. Documentation links, whitespace, and release metadata
checks pass. Pre-existing test-cleanup changes used by the verification harness
remain outside the release commit and packaged payload.

Production packaging used a clean detached worktree of the public build revision.
The exact archive passes installed, expired-record, active-record, damaged-record,
and reinstall acceptance in installed-acceptance-tTFFRk. Each phase verifies 64
installed files and the manifest. Synthetic fixtures do not establish authenticated
account usage or native macOS/Linux/ARM64 acceptance.

The Desktop VSIX and paired receipt match the originals in dist/. The isolated
installed extension was removed; the normal profile was unchanged. No Git push
or Marketplace publication was performed. Local-only evidence and reproduction
details are retained in .codex-temp/heading-release-fDZ7V2/RETENTION.txt.
This excluded evidence document preserves the packaged revision and payload.


Verified Desktop package: 2.2.3
-------------------------------

Public build revision: `b5df4f366512e668b88e4b3bc775ac7dcc9b4559`.
SHA-256: `779b2c87a9f17ca9aa97899c1fd686ee0c8693c2346e3aed37422f8ea4b1cbf9`.
Verified and delivered on 2026-11-04; 443,313 bytes and 67 archive entries.

Saved usage refreshes every five minutes in focused windows and every minute
while Accounts is visible. Opening Accounts and returning focus request fresh
values once the cache is a minute old. Shared retry reservations prevent duplicate
reads across windows, failures back off, and tooltips show the last update age.
Opening Accounts during a background read preserves the stronger freshness request.

All 336 unit tests, compilation, full build, and disposable production packaging
pass in public-only-SMiDfV. Regression coverage includes polling intervals,
focus pause/resume, concurrent requests, shared cooldown/backoff, cache retention,
and manual recovery. Isolated VS Code 1.143.1 integration passes initial, restart,
and second-window checks in integration-GTpfl9, including visible-page polling
and update-age tooltips. Documentation links, hosted listing images, whitespace,
and release metadata checks pass.

The exact release archive passes installed, expired-record, active-record,
damaged-record, and reinstall acceptance in installed-acceptance-uiDHsk. Each
phase verifies 64 installed files and the manifest. Synthetic fixtures do not
establish authenticated account usage or native macOS/Linux/ARM64 acceptance.

The Desktop VSIX and receipt match the originals. The isolated installed extension
was removed; the normal profile was unchanged. No Git push or Marketplace
publication was performed. Local-only evidence and reproduction details are in
.codex-temp/usage-refresh-d136eea7c6bb43c4ba93ea5a3d977a5a/RETENTION.txt.
Superseded successful task snapshots were removed after retaining their logs.
This excluded evidence document does not change the packaged revision or payload.


Verified Desktop package: 2.2.2
-------------------------------

Public build revision: `f7ad352d47493c4936d99ef8dfce991d910f05d0`.
SHA-256: `797a8cc6d4e0dfc2bfc5dbf6e97fcd46323e513a00ba5e1c1aa67afab2b636e7`.
Verified and delivered on 2026-11-01; 442,255 bytes and 67 archive entries.

The account tooltip shows ordinary Codex credits on one line, separately from
banked resets, and omits the Checked line. Unlimited and unavailable states remain
distinct. The installed Codex 26.1021.22027 schema supplies no ordinary-credit
expiry field, so no expiry is inferred from banked resets.

All 332 unit tests, public-only compilation, full build, and disposable production
packaging pass in public-only-VxVvaH. Focused checks cover validated balance
parsing, bucket isolation, cache persistence, missing values, and decimal display.
Isolated VS Code 1.143.1 integration passes initial, restart, and second-window
checks in integration-fOYlrM, including real account-tooltip assertions for
balance, unlimited, unavailable, and omitted Checked states. Two earlier runs
stopped at the keyboard-focus precondition; the successful run retained that
assertion. Documentation links, whitespace, and release metadata checks pass.

Exact-archive installed acceptance passes installed, expired-record, active-record,
damaged-record, and reinstall phases in installed-acceptance-PLzSyb. Each phase
verifies 64 installed files and the manifest, free row actions, saved synthetic
credentials, and ordinary Navigator data. Synthetic fixtures do not establish
authenticated account balances or native macOS/Linux/ARM64 acceptance.

The Desktop VSIX and adjacent JSON receipt match the originals. The temporary
installed extension was removed; the normal profile was unchanged. No Git push
or Marketplace publication was performed. Local-only logs, reproduction details,
and retained test profiles are recorded in
.codex-temp/credits-release-20261101-154713/RETENTION.txt. Evidence-only updates
to this excluded document preserve the packaged revision and payload hashes.


Verified Desktop package: 2.2.1
-------------------------------

Public build revision: `76e0274b64a4a79b71a9fa7076f4b97aac3f0cff`.
SHA-256: `31a3b34789b7fa238be9cd5f226bd436d24ebe2a242593c2979b147ef31f0b84`.
Verified and delivered on 2026-10-30; 441,541 bytes and 67 archive entries.

Hook-list requests now allow ten seconds while other metadata requests retain
their two-second bound. Setup retains timeout, process, RPC code, and incomplete
response diagnostics without exposing raw RPC error text or granting trust after
a failed check. The original intermittent failure was not captured; the earlier
two-second budget left little margin in observed multi-repository scans.

All 330 unit tests, public-only compilation, full build, and disposable production
packaging pass in public-only-MFN5Q3. Focused tests cover delayed success beyond
two seconds, the ten-second limit, retry backoff, unchanged ordinary timeouts,
safe RPC diagnostics, and readiness recovery. A read-only check with the updated
code verified installed, enabled, trusted hooks across 13 live workspace roots;
its enabled preference was supplied by the probe, not read from VS Code storage.

Isolated VS Code 1.143.1 integration passes initial, restart, and second-window
checks in integration-mhaUnu. Exact-archive installed acceptance passes installed,
expired-record, active-record, damaged-record, and reinstall phases in
installed-acceptance-Uua3Zz. Each phase verifies 64 installed files and the manifest,
free row actions, saved synthetic credentials, and ordinary Navigator data.
These fixtures use synthetic hooks and conversations; native macOS/Linux/ARM64
and authenticated conversation acceptance are not established by them.

The Desktop VSIX and adjacent JSON receipt match the originals. The temporary
installed extension was removed; the normal profile was unchanged. No Git push
or Marketplace publication was performed. Local-only logs, receipts, reproduction
commands, and retention notes are in .codex-temp/hook-check-release-20261030-184043.
Automatic approval review blocked cleanup before execution. About 105 MiB of
successful test profiles and source/package copies remain, classified in the
local-only retained-output.json; the shared dependency junction was not traversed.
Evidence-only updates to this excluded document preserve the packaged revision
and payload hashes.


Verified Desktop package: 2.2.0
-------------------------------

Public build revision: `6ba3b43e494066355feef964b9b759272f32ec33`.
Private retirement documentation: `93ec0a6`; private source/history preserved,
with no private build input or payload.
SHA-256: `9c5a38967c46acbbd2598087fc1b12425ea0e270f7516d17ab193b2f16a98681`.

All features are free. Trial/activation commands, access gates, licensing runtime
and licensing-provider requests are removed. Earlier licence records remain untouched and
cannot block access. Source-available terms, account security, setup requirements,
organisation and existing release history remain intact.

All 327 tests, complete build and normal production packaging pass in a clean
public-only snapshot (`public-only-LzYqeO`), using disposable fixture version
0.0.0 with no private checkout. Real-package sentinels verify private source,
retired commercial modules, obsolete licensing modules and maps are excluded.
Release metadata, whitespace and 35 local documentation-link checks pass.

VS Code 1.143.1 integration passes initial, restart and second-window checks in
`integration-9f9WHs`, including legacy records, account persistence, organisation,
routing and originating-window notification links. Earlier hidden-host attempts
could not satisfy keyboard-focus preconditions; the successful run used
`REPO_COMPANION_VISIBLE_TEST_HOST=1` and verified document focus first. A separate
fixture assertion was corrected to compare saved objects independently of key
insertion order; no production focus behavior changed.

Production packaging verifies all 67 archive entries. The exact immutable VSIX
passes installed, expired-record, active-record, damaged-record and reinstall
acceptance in `installed-acceptance-i3prT0`. Every phase verifies 64 installed
files plus the manifest, free row actions, saved account credentials and Navigator
data. Initial acceptance failed because its synthetic chat used a numeric timestamp
where saved pins require an ISO date; only the excluded fixture was corrected.
Synthetic hook readiness/chat rows are supplied before refresh, and acceptance
waits for readiness. No packaged code changed after reservation.

The Desktop VSIX and adjacent JSON receipt match their source SHA-256 hashes.
The isolated installed extension was removed; the normal profile was unchanged.
These fixtures do not test authenticated conversations, real credentials or native
macOS/Linux/ARM64. At the original local acceptance milestone, no Git push, Marketplace publication, remote private-repository
archival or live commerce changes occurred. Local-only evidence remains under
.codex-temp, including failed diagnostic runs, exact acceptance inputs/results,
logs named free-*, and free-transition-evidence-20261030/delivery.json. Retention
notes describe reproduction and scope. Evidence-only documentation and test
corrections are excluded from the VSIX and preserve its original revision/hash.

Subsequent publication verification on 2026-10-30: the official gallery reports
2.2.0 published at 2026-10-31 00:05:25 UTC (October 30, 17:05 PDT). Its downloaded
440,916-byte VSIX has the same SHA-256 recorded above, matching both local and
Desktop artifacts. No repackaging was needed. Website commit d05a2dc is included
in deployed website release 0.7.6 (2026-10-30 23:11:16 UTC); the live Navigator
demo script hashes match that deployment. These observations supersede the
original milestone's publication limits without changing its test results.


Verified Desktop package: 2.1.3
-------------------------------

Public build revision: `0dacfcbb70afbc0371fd1723107c2c6be10b6f19`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `644324715a948872e5095c05c8f68d74376f6bb994f148bcffc179b3fa68e529`.

Clear Question Indicator appears in the chat menu only for detected async
questions. Separate local dismissal records suppress those requests and queued
alerts across restarts and windows without writing answers to Codex. New requests,
blocking answer requests and approvals remain unaffected. Help and privacy text
describe the manual recovery and retained async expiry.

All 333 public and 24 commercial tests pass, including dismissal persistence,
chat/home isolation, immutable transcript snapshots and transaction rollback.
VS Code 1.139.1 integration passes initial, restart and second-window checks in
`integration-GOMfQX`. It exercises conditional menu context and command dispatch,
queued channel cancellation, transcript replay and later questions. Earlier runs
failed the existing keyboard-focus assertion while the fixture document was
unfocused; no production focus behavior or test assertion was changed.
Whitespace and release metadata checks pass.

Production packaging from clean committed inputs verifies all 77 archive entries.
The exact VSIX passes isolated installation and reinstallation in
`installed-acceptance-cp3IWk`, checking 74 payload hashes, the manifest and retained
trial expiry. The Desktop VSIX and receipt match their source hashes. The normal
profile and private checkout were unchanged. Synthetic fixtures do not exercise
authenticated conversations or paid provider requests. No Git push or Marketplace
publication occurred. Native macOS/Linux and Marketplace acceptance remain
unverified. This evidence is excluded from the immutable VSIX and preserves its
original build revisions and payload.


Verified Desktop package: 2.1.2
-------------------------------

Public build revision: `c0512c35ea427c7666f2d853afaba5a2af06d8dd`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `12b43ded88d022a7c951b77812be2c6c237f4620d9852810fd469a7b58caa5f1`.

The existing Activity hooks section offers Download Node.js and Check Status
when Node is unavailable. The official download opens without a licence check;
normal hook controls return after recovery. Existing diagnostics and theme styles
are preserved. Customer troubleshooting and release notes describe the flow.

All 331 public and 24 commercial tests pass. An existing routing fixture assertion
now allows legitimate ancestor instructions while checking its own ordered rules.
Final setup and release metadata checks pass after the copy review. Isolated
VS Code 1.139.1 integration passes initial, restart and second-window checks in
`integration-NlIxzA`. Browser previews of the actual setup assets verify missing
Node and recovered states, dark/light styling, and no horizontal overflow at
390 pixels. Changed local documentation links and all three README-hosted images
are reachable; whitespace checks pass.

Production packaging from clean committed inputs verifies all 77 archive entries.
The exact VSIX passes isolated installation and reinstallation in
`installed-acceptance-FhzCBf`, checking 74 payload hashes, the manifest and retained
trial expiry. The Desktop VSIX and paired receipt match their source hashes.
The disposable extension was removed; the normal profile and private checkout
were unchanged. Synthetic fixtures do not exercise authenticated conversations
or paid provider requests. No Git push or Marketplace publication occurred.

This evidence is excluded from the immutable VSIX and preserves its build
revisions and payload. Native macOS/Linux and Marketplace acceptance remain
unverified.


Verified Desktop package: 2.1.1
-------------------------------

Public build revision: `f28af71c3e4b78f21503a99c27a4af1082247cb6`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `c7dc76966a3c923884fdc09d46657f433f9618d1923f3685531b96d2abf9beb4`.

The sidebar and Marketplace tile use the updated 300 x 300 compass PNG, copied
exactly from images/icon-small.png. The icon sync script preserves that approved
artwork. Both source PNGs are committed; other working artwork remains untouched.

All five release evidence and metadata tests, ten local documentation links and
scoped whitespace checks pass. Production packaging from a clean detached
checkout validates all 77 archive entries against the allowlist and hashes.
Compared with 2.1.0, the icon, changelog and version metadata changed; eleven
additional text files differ only in CRLF/LF line endings from the clean checkout.
No runtime content changed after normalizing line endings. Prior runtime test
evidence is reused, not reported as newly executed.

The exact VSIX passes installation and reinstallation under VS Code 1.139.1
in `installed-acceptance-wVb5Fe`, verifying 74 installed payload
hashes, the manifest and retained trial expiry. Desktop VSIX and receipt hashes
match the preserved dist artifacts. The disposable extension was removed; the
normal profile and original private checkout were unchanged. Synthetic fixtures
do not exercise authenticated conversations or paid provider requests.

No Git push or Marketplace publication occurred. The README uses GitHub-hosted
artwork; push the committed image updates before Marketplace publication.
Marketplace and native macOS/Linux acceptance remain unverified. This evidence
is excluded from the immutable VSIX and preserves its original build revisions.

Verified Desktop package: 2.1.0
-------------------------------

Public build revision: `aa53b23c537d237877f952ab949506ba9c202035`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `54660a5e71b1728f8beea7d0924ccd482555bdb65f02a965f286e2fd9fb49025`.

The owner reported Marketplace rejecting 2.0.9 because its 1192 x 1192 icon
exceeded the 1024-pixel limit. Local archive and installation checks had not
covered this Marketplace requirement. This release uses the existing 300 x 300
listing artwork and adds a PNG dimension check to release payload validation.
The patch-version rollover has no breaking runtime changes.

All five release evidence and metadata tests pass, including rejection of
oversized, undersized and non-PNG icons. Changed documentation links and
whitespace checks pass. All 77 archive entries match the production allowlist
and recorded hashes. The packaged icon exactly matches the 300-pixel source.
Only the icon, CHANGELOG, package.json and VSIX manifest differ from 2.0.9;
runtime hashes are unchanged. Prior runtime tests are reused, not newly run.

The exact production VSIX passes installation and reinstallation in VS Code
1.139.1 under `installed-acceptance-N9XQ2d`, verifying 74 installed payload
hashes, the manifest and retained trial expiry. Desktop VSIX and receipt hashes
match their source files. The disposable extension was removed; the normal
profile and private checkout were unchanged. These checks use synthetic fixtures,
with no authenticated conversation or paid provider request.

Marketplace acceptance of 2.1.0 remains unverified. No Git push or Marketplace
publication occurred. Native macOS/Linux acceptance remains outstanding.
This evidence is excluded from the immutable VSIX and preserves its original
build revisions and payload.


Verified Desktop package: 2.0.9
-------------------------------

Public build revision: `9d67f441710d5191bf87b94c22ca5897c797be98`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `2e8f7af48fc5f8cd74dddcd75ee8cecd796ae40c1158c0dbedead6b5f4979f94`.

This documentation-only release changes the README invitation to "Try the
interactive demo at keenanselbee.com" and links to the Codex Navigator page.
Both release metadata tests, seven local documentation links and whitespace
checks pass. The demo link and three GitHub-hosted listing images return HTTP
200. All runtime and asset payload hashes match verified 2.0.8; only README,
CHANGELOG, package.json and the VSIX manifest differ. The 2.0.8 public,
commercial and integration results are reused, not reported as newly run.

All 77 archive entries match the production allowlist and recorded hashes.
The exact production VSIX passes installation and reinstallation in VS Code
1.139.1 under `installed-acceptance-AfwOvF`, verifying 74 installed payload
hashes, the manifest and retained trial expiry. Desktop VSIX and receipt hashes
match their source files. The disposable extension was removed; the normal
profile and private checkout were unchanged.

These checks use synthetic fixtures, with no authenticated conversation or paid
provider request. No Git push or Marketplace publication occurred. Native
macOS/Linux acceptance remains outstanding. This evidence is excluded from the
immutable VSIX and preserves its original build revisions and payload.


Verified Desktop package: 2.0.8
-------------------------------

Public build revision: `0cf5b8f1d68927e79d343c300ece1615a695fbc9`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `cb8e0b9091bd19e0969b167a5f063f61419365750d9e7e5e30863477f6547361`.

All 329 public tests and 24 commercial tests pass. New regression coverage checks
Setup and resolver agreement after an invalid scope edit leaves an overlapping
live window, conflicting live policies, unavailable live-selected shared files,
and recovery when the conflicting windows close. Release metadata, unchanged
dependencies, seven local documentation links and whitespace checks pass.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-uu45Qa`. The exact production VSIX passes installation and
reinstallation in `installed-acceptance-MVGtDX`, verifying 74 installed payload
hashes, the manifest and retained trial expiry. All 77 archive entries match the
production allowlist and recorded hashes. Desktop VSIX and receipt hashes match
their source files. The disposable extension was removed; the normal profile
and private checkout were unchanged.

After installing, choose Save Project Instructions to refresh the separately
installed Codex-home helpers. Readiness is a point-in-time check. These checks use
synthetic fixtures, with no authenticated conversation or paid provider request.
No Git push or Marketplace publication occurred. Native macOS/Linux acceptance
remains outstanding. This evidence is excluded from the immutable VSIX and
preserves its original build revisions and payload.


Verified Desktop package: 2.0.7
-------------------------------

Public build revision: `5211e7534b9f9c8443d9a0659095324b8d4dac67`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `a3534d93e97988e0dbabbb1a6a2cb8a368d9a5dd069adbc27cd8472ec1ffdcd6`.

All 327 public tests and 24 commercial tests pass. New routing coverage verifies
isolation of invalid records with provably unrelated scopes, rejection of unknown
or overlapping damage (including applicable live windows), retention of valid
scope evidence in invalidation records, helper/guidance drift detection and repair,
preservation of unrelated global rules, and reporting failed publication before
claiming disablement succeeded. Release metadata, dependency consistency, local
documentation links and whitespace checks pass.

An initial new error-message assertion was corrected for the VM fixture's error
prefix. A later public run encountered an existing reset fixture's changing expiry
timestamp; its 40-test account suite and the complete public suite then passed
without account-code changes. The first isolated integration run failed an
existing resize keyboard-focus assertion; the complete unchanged rerun passed.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-rhp0qj`, including persistence of disabled routing after trial expiry
without chat refresh. The exact production VSIX passes installation and
reinstallation in `installed-acceptance-jNXSWP`, checking 74 installed payload
hashes, the manifest and retained trial expiry. All 77 archive entries match the
production allowlist and recorded hashes. Desktop VSIX and receipt hashes match
their source files. The disposable extension was removed; the normal profile
was unchanged.

After installing this update, Save Project Instructions refreshes the separately
installed Codex-home helpers. Unknown or unscoped damaged routing records still
require attention; they are not silently ignored. Routing remains a discovery aid
and does not prove agent adherence. These checks use synthetic fixtures, with no
authenticated conversation or paid provider request. No Git push or Marketplace
publication occurred. Native macOS/Linux acceptance remains outstanding.
This evidence is excluded from the immutable VSIX and preserves its original
build revisions and payload.


Verified Desktop package: 2.0.6
-------------------------------

Public build revision: `18b60d171f0867ff4556745d4ae69dffabda0f5c`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `31971029d9601b97b9e6750b253c0e56d56f0c1a539f8f17abe8846ec14b6087`.

All 322 public tests pass. All 24 commercial tests pass on the full rerun;
the first run's existing crash/lock concurrency fixture returned one failed
subprocess result. That test then passed in isolation and in the full suite
without licensing changes. Release metadata, dependency consistency, local
documentation links and whitespace checks pass.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-pTWXym`. The layout picker applies Columns, List and Compact at
unchanged dimensions; fixed styles survive resizing while column count adapts
to width. Cancellation preserves the setting, an existing workspace override
is updated, Auto resumes height selection, and forced Columns survives a full
host restart in a tall view. Pure layout tests also cover larger fonts, very
small views, invalid preferences and resetting forced-mode hysteresis.
An initial integration assertion read a stale configuration snapshot; the test
was corrected to read current settings before the passing complete run.

All 77 production archive entries match the allowlist and recorded hashes.
The exact VSIX passes installation and reinstallation in
`installed-acceptance-yoWmyH`, checking 74 installed payload hashes, the manifest
and retained trial expiry. Desktop VSIX and receipt hashes match their source
files. The disposable extension was removed; the normal profile was unchanged.
These checks use fixture data and picker selections, with no authenticated
Codex conversation or paid provider request. No Git push or Marketplace
publication occurred. Native macOS/Linux acceptance remains outstanding.
This evidence is excluded from the immutable VSIX and preserves its original
build revisions and payload.


Verified Desktop package: 2.0.5
-------------------------------

Public build revision: `74c2060df247a84c54795e582d64ad45a5c54e9f`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `9943c1bea63e3aa450041bd89aa01734c72864bba2ed68fd1df8f47936a0ee81`.

This documentation-only release condenses the README features into six bullets.
Release metadata, unchanged dependency versions, documentation links and
whitespace checks pass. All runtime and asset payload hashes match verified
2.0.4; only README, CHANGELOG, package.json and the VSIX manifest differ.
The 2.0.4 public, commercial and sidebar integration results are reused, not
reported as newly run.

All 77 archive entries match the production allowlist and recorded hashes.
The exact VSIX passes isolated VS Code 1.139.1 installation and reinstallation
in `installed-acceptance-Deyy2o`, checking 74 installed payload hashes, the
manifest and retained trial expiry. Desktop VSIX and receipt hashes match their
source files. The disposable extension was removed; the normal profile was
unchanged. No paid provider request, Git push or Marketplace publication occurred.
Native macOS/Linux acceptance remains outstanding. This evidence is excluded
from the immutable VSIX and preserves its original build revisions and payload.


Verified Desktop package: 2.0.4
-------------------------------

Public build revision: `0f4af31b7471f5b5b58fb8a0752e25f1408698c4`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `c205b2904167cc359d43c8b92e460eadcbe8693314853efffa6d544eae8f587a`.

All 319 public tests and 24 commercial tests pass. New coverage checks complete
structured reply fields, immutable snapshot reuse, no repeated answer inserts
for unchanged 1,024-reply snapshots, equal timestamps, late and partial answers,
chat isolation, future reply deferral and the 200-chat cache bound. Injected
insert and pre-commit failures roll back answers and retry identical snapshots
in both refresh and pre-delivery paths. Reset and disposal preserve shared
database answers. Release metadata, dependency consistency, documentation links
and whitespace checks pass.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-JQGpbS`, including question indicators, partial replies and queued
notification cancellation. The exact production VSIX passes installation and
reinstallation in `installed-acceptance-bE7HN9`, checking 74 installed payload
hashes, the manifest and retained trial expiry. All 77 archive entries match the
production allowlist and recorded hashes. Desktop VSIX and receipt hashes match
their source files. The disposable extension was removed; the normal profile
was unchanged. No paid provider request, Git push or Marketplace publication
occurred.

These checks use synthetic question fixtures. The owner separately confirmed
the live A/B question and answer test on 2.0.3 before this hardening change.
Local dismissal remains unobservable and async indicators retain their absolute
15-minute expiry. Native macOS/Linux acceptance remains outstanding.
This evidence is excluded from the immutable VSIX and preserves its original
build revisions and payload.


Verified Desktop package: 2.0.3
-------------------------------

Public build revision: `6f8260b98b84458075c3b917d282a4e6c7835260`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `e2bafbf9f04106ca35dc4590c2ebfe08550f90cdb082dba2652fa9ee0046cd1d`.

All 309 public tests and 24 commercial tests pass. Coverage includes accepted
async acknowledgements, indexed partial replies, multiple requests, malformed
records, duplicate events, absolute expiry, reload reconstruction and unread
history gaps. Serialized transcript reads prevent older reads from overwriting
newer answers. Fresh questions can alert even when an interrupted turn reports
unknown activity. Release metadata, dependency consistency, local documentation
links and whitespace checks pass.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-ujBQkw`. The real sidebar shows a stationary question mark over the
working ring, stops the ring during a blocking question despite an active goal,
retains remaining questions after a partial answer, clears after all answers,
and keeps approval waits distinct. Opening a chat does not answer its questions.
An initial fixture check failed because its expected separator was encoded as
a question mark; correcting the test string produced the passing complete run.

Static inspection of the installed Codex UI confirms indexed async question
identities and structured replies. Local skip/dismiss state has no verified
observer signal. Async evidence therefore expires 15 minutes after the request;
it can remain after dismissal or disappear while still unanswered.
This release does not claim authenticated end-to-end question acceptance or
reliable detection of local dismissal. Native macOS/Linux acceptance remains
outstanding.

All 77 production archive entries match the allowlist and recorded hashes.
The exact VSIX passes installation and reinstallation in
`installed-acceptance-iZp1o0`, checking 74 installed payload hashes, the manifest,
and retained trial expiry. Desktop VSIX and receipt hashes match their source
files. The disposable extension was removed; the normal profile was unchanged.
No paid provider request, Git push or Marketplace publication occurred.
This evidence is excluded from the immutable VSIX and preserves its original
build revisions and payload.


Verified Desktop package: 2.0.1
-------------------------------

Public build revision: `ee7a7860cd94a8e6a23217e89d27a47e4401e078`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `6b2904a819816cef211f1e5d205309d9f4a08d575139a5eb2dad49a50fe74683`.

All 40 account-controller tests and 24 commercial tests pass after production
compilation. The new regression verifies that a successful quota refresh clears
the reset warning for the same account while retaining the confirmed success
message. Failed refreshes, another account's quota and plan-only responses do
not clear it; no additional reset is redeemed. The full public suite was not
rerun for this focused controller change. Whitespace and release metadata pass.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-839fAe`. Exact production archive installation and reinstallation
pass in `installed-acceptance-tWXicE`, checking 73 payload hashes, the manifest
and retained trial expiry. All 76 archive entries match the production allowlist.
Desktop VSIX and receipt hashes match their source files. The disposable extension
was removed; the normal profile was unchanged. These are synthetic fixtures:
no live reset or paid provider request was made. No Git push or Marketplace
publication occurred. Native macOS/Linux acceptance remains outstanding.
This evidence is excluded from the immutable VSIX.


Verified Desktop package: 2.0.0
-------------------------------

Public build revision: `448be0b79232f78e8c2585f031622198c6f45b60`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `fbdd809f2e749c38318c761bc199891fa9203cf0927c2799762dda1943714c20`.

All 299 public tests and 24 commercial tests pass after production compilation.
The strict reset threshold is covered for both core windows, including exactly
10% remaining, fractional usage, missing/invalid metadata, stale observations
and elapsed reset times. Controller checks reject forged eligibility and quota
changes between preview and redemption; a failed fresh read cannot fall back to
cached eligibility. Reset dates remain visible when usage is unavailable.
Recovery tests cover a durable original request across restart, replenished quota,
an absent original credit, expired-credit reconciliation, journal failures before
spending, definitive rejection cleanup and confirmed success despite cache or
journal write failures. Account forgetting removes the recovery record.

Isolated VS Code 1.139.1 initial/restart and second-window integration passes in
`integration-LSPhTP`. The real webview checks disabled actions, refresh, both
eligible windows, unknown usage, fractional labels, cancellation and duplicate
submission, recovery actions, same-email workspace identity and Pro 100/200/500
labels. Dates and actions fit at 704x120, 600x120, 704x182 and 320x240.
The initial layout runs found clipping in short panels; height container queries
and placing the consequence warning beside the confirmation action corrected it.
The complete rerun passed. Release metadata and whitespace
checks pass. These fixtures use synthetic accounts; no live reset was consumed.
All 76 archive entries match the production allowlist. Exact installation and
reinstallation pass in VS Code 1.139.1 in `installed-acceptance-AHtSqh`, checking
73 payload hashes, the production manifest and retained trial expiry. Desktop
VSIX and receipt hashes match their source files. The disposable extension was
removed and the normal profile was unchanged. The fixture makes no paid provider
requests. No Git push or Marketplace publication occurred. Native macOS/Linux
acceptance remains outstanding. This evidence is excluded from the VSIX and
does not change the recorded public build revision or immutable archive.


Verified Desktop package: 1.9.9
-------------------------------

Public build revision: `9ddb1d62ee35882afefeb8be2e39a1f8c4afb9b2`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `4669d22bc5c7373525fb9e0ebbe90df8791468f415189338a27873dd18761843`.

Documentation-only release. Production compilation, release metadata and
whitespace checks pass; all nine README URLs return HTTP 200. All 71 unchanged
payload files match the verified 1.9.8 archive. The only archive differences are
the README, changelog, package version and VSIX manifest. Prior runtime test
evidence is reused; the unit and full integration suites were not rerun.

All 76 archive entries match the production allowlist. Exact installation and
reinstallation pass in VS Code 1.139.1 in `installed-acceptance-LzfWub`, checking
73 payload hashes, the production manifest and retained trial expiry. Desktop
VSIX and receipt hashes match their source files. The disposable extension was
removed and the normal profile was unchanged. The fixture makes no paid provider
requests. No Git push or Marketplace publication occurred. Native macOS/Linux
acceptance remains outstanding. This evidence is excluded from the VSIX.


Verified Desktop package: 1.9.8
-------------------------------

Public build revision: `b959bd74bf11cf0c01b89fb40260f2c173f12f53`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `bb3a68b0e5f69c3898ce3e79bc8302790ec2d88d08531f64cb1bd089b3b5db11`.

All 293 public tests and 24 commercial tests pass. Isolated VS Code 1.139.1
initial/restart and second-window integration passes in `integration-lTznuX`.
The account confirmation checks assert that all three dates and both actions
are fully visible without content scrolling at 704x120, 600x120, 704x182 and
320x240. They also cover cancellation, duplicate submission and success.
The account identity moves into the header and the extra expiry/count labels
are absent. Expiry descriptions remain available to assistive technology.

The first UI run exposed clipping because the narrow-layout media query used
the viewport rather than the panel width. The corrected container query passes
the full rerun. A pre-existing retry test recalculated expiry between reads;
its fixed fixture timestamp now tests a stable credit across second boundaries.
No account-redemption runtime behavior changed in this release.

All 76 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-B3LuDi`, checking 73 payload hashes,
the production manifest and retained trial expiry. Desktop VSIX and receipt
hashes match their source files. The disposable extension was removed and the
normal profile was unchanged. No Git push or Marketplace publication occurred.
These checks use synthetic accounts; no live banked reset was consumed. Native
macOS/Linux acceptance remains outstanding. This evidence is excluded from the VSIX.


Verified Desktop package: 1.9.7
-------------------------------

Public build revision: `bf494515e27164a48c5ab68859b7ad8915226c0e`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `ea2ebbe77358fd556ff9251dc72e93541fb0ffba64387717f32c47bda724d86b`.

All 293 public tests and 24 commercial tests pass. The public-only snapshot
`public-only-pqQTWn` passes and rejects a full build without the private checkout.
Coverage includes REST credit parsing, expiry sorting, bounded responses, pinned
endpoint/account headers, stale and forged confirmations, cancellation, account
leases, duplicate submissions and stable request IDs after uncertain outcomes.
No credentials or credit IDs enter the account panel or persisted usage cache.

Isolated VS Code 1.139.1 integration passes initial/restart and second-window
checks in `integration-8kIeC3`. The real webview exercises reset confirmation,
Cancel, duplicate clicks, success, Windows button order, and 704x182/320x240 panel
sizes. macOS/Linux button ordering is tested with simulated browser platforms;
native acceptance remains outstanding. An earlier run passed the initial UI
checks but timed out on unrelated cross-window licence expiry propagation; the
complete rerun passed without changing licensing code.

All 76 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-DH1ees`, checking 73 payload hashes,
the production manifest and retained trial expiry. Desktop VSIX and receipt
hashes match their source files. The disposable extension was removed and the
normal profile was unchanged. No Git push or Marketplace publication occurred.

The direct reset contract was inspected in installed Codex 26.1002.51308:
GET/POST use `/wham/rate-limit-reset-credits` and its `/consume` endpoint;
REST expiry/count fields are snake case. Authenticated live redemption is not
claimed: all automated requests used synthetic fixtures and no real reset was
consumed. Uncertain-attempt IDs survive only within the current Navigator window.
This evidence is excluded from the VSIX.


Verified Desktop package: 1.9.6
-------------------------------

Public build revision: `0c8ea4c009f0799a6f286f5c71339cb3a2443315`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `9ab4f1445157bd322e555610ff02ee5bca5c015b644f99cc6d9f5f45ef403d8d`.

All 283 public tests and 24 commercial tests pass. Coverage includes structured
reply parsing without retaining answer text, cross-window cancellation, stale
samples, separate question IDs, blocking-input episodes, replies before the first
poll and cancellation between popup and sound delivery. Completion alerts remain
independent. Whitespace checks pass.

Isolated VS Code 1.139.1 integration passes initial/restart and second-window
checks in `integration-ay1TOr`, including reply cancellation through the runtime
status overlay and suppression of prompts answered before refresh. Delivery is
stubbed in that fixture; no authenticated conversation or paid provider request
is exercised.

All 74 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-swrAKl`, checking 71 payload hashes,
the production manifest and retained trial expiry. Desktop VSIX and receipt hashes
match their source files. The disposable extension was removed and the normal
profile was unchanged. No Git push or Marketplace publication was performed.
This evidence is excluded from the VSIX.


Verified Desktop package: 1.9.5
-------------------------------

Public build revision: `e0a8ce7051b70947ec8f7c29dfb683218815030f`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `ad967f83d5bd202e11c0df3b31bad27104b24522d376a04fe8a2d9a22a52c8fe`.

All 279 public tests and 24 commercial tests pass. Two new regressions reproduce
stale filesystem modification times and inconclusive transcript overrides; both
fail before the fix and pass after it. Coverage retains explicit interruption,
different-turn isolation and abandoned-activity expiry.

Isolated VS Code 1.139.1 integration passes initial/restart and second-window
checks in `integration-nxD70U`. All 74 archive entries match the production
allowlist. Exact installation and reinstallation pass in
`installed-acceptance-baZ9me`, verifying 71 payload hashes, the production
manifest and retained trial expiry. Desktop VSIX and receipt hashes match their
source files. The disposable extension was removed; the normal profile was
unchanged. These fixtures do not exercise an authenticated Codex conversation
or paid provider requests. Marketplace publication was not performed.
This evidence is excluded from the VSIX.


Verified Desktop package: 1.9.4
-------------------------------

Public build revision: `e31b8ec769ac1a01ad19f55f57e8f5eb8466aaca`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `4406a20542ea3768c0873965ce176fe166d6191f627df71729565e9df5865474`.

All 74 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-3Sqp1K` under VS Code 1.139.1,
checking 71 payload hashes, the production manifest and retained trial expiry.
The disposable extension was removed; the normal installation was unchanged.
Desktop and chat-output VSIX/receipt hashes match their source files. No Git push
or Marketplace publication was performed. This evidence is excluded from the VSIX.

Notification volume release checks: 1.9.4
------------------------------------------

All 277 public tests and 24 commercial tests pass. Coverage includes the 50%
default, zero-volume desktop delivery, malformed values, sample gain for PCM and
floating WAV formats, unchanged source files, fallback volume and temporary-copy
cleanup on success and failure. Ten local documentation links and whitespace pass.
Public-only export passes in `public-only-2X6S8i`, excludes private source and
rejects the missing-private build. Subsequent packaged edits only correct help text.

Isolated VS Code integration passes initial/restart and second-window checks in
`integration-3bNJaW`. Completion uses the 50% default; changing the setting to 25%
applies to the preview and next input alert without reload. Notification delivery
is stubbed in this fixture. An earlier run hit the existing resize/keyboard-focus
assertion; the unchanged retry and final run pass.

Native Windows playback succeeds at 50% for installed Codex audio, the configured
system sound and the bundled Balafon file. Each temporary copy is removed after
playback. The installed sound's playback bytes match its source attenuated to
half sample amplitude. Windows retains the original SoundPlayer backend; no mixer
volume is changed. Native macOS/Linux volume acceptance remains outstanding;
command arguments and Linux fallback samples are covered by automated tests.


Verified Desktop package: 1.9.3
-------------------------------

Public build revision: `17644fe952f11048c5a083f1f6a3c14641b4406f`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `db775c6a12fe411872f405231ed28df4704d1f68ee7373d1b9e3a296daf92519`.

All 73 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-O92bvT` under VS Code 1.139.1,
checking 70 payload hashes, the production manifest and retained trial expiry.
The disposable extension was removed; the normal installation was unchanged.
Desktop VSIX and paired receipt hashes match their source files. No Git push or
Marketplace publication was performed. This evidence is excluded from the VSIX.


Notification click release checks: 1.9.3
-----------------------------------------

All 271 public tests and 24 commercial tests pass. Added coverage verifies chat
identity on alerts, current-window external-link resolution, invalid/remote chat
rejection, protocol activation XML, environment-only link parameters, link failure
fallback and focus changes during link resolution. Public-only export passes in
`public-only-8oC6Da`, excludes private source and rejects the missing-private build.
Eight local documentation targets and diff whitespace pass.

Isolated VS Code 1.139.1 integration passes initial/restart and second-window checks
in `integration-0xelBG`. The originating window creates the chat link through
`asExternalUri`; the second window activates it through the isolated VS Code CLI.
The exact chat URI reaches the originating window's fixture handler, and the
secondary handler is not invoked. This tests external activation and window routing,
not a physical Windows toast click or an authenticated Codex chat. Notification
delivery is stubbed in the UI fixture. Windows notification XML is covered by unit
tests; owner confirmation of the shell click remains outstanding. macOS/Linux
click actions are not implemented. No background listener or polling was added.


Verified Desktop package: 1.9.2
-------------------------------

Public build revision: `ee08a5a136ec7d3308b79ab96e1302b64f041428`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `d8fdd4a80a5604ae963986f17557dd77f400c2519eb4a10c37aebff444c4dd88`.

All 73 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-p7W72v` under VS Code 1.139.1,
checking 70 payload hashes, the production manifest and retained trial expiry.
The disposable extension was removed; the normal installation was unchanged.
Desktop VSIX and paired receipt hashes match their source files. No Git push or
Marketplace publication was performed. This evidence is excluded from the VSIX.


Notification policy release checks: 1.9.2
------------------------------------------

All 268 public tests and 24 commercial tests pass. Policy coverage includes all
focus modes independently for each event and delivery channel, agreed defaults,
legacy preference combinations, partial migration failures, explicit new choices,
cross-window deduplication, suppressed-channel non-replay and per-channel delivery
rechecks. Public-only export passes in `public-only-52QJ6X`, excludes private source
and rejects a full build without it. Eight local documentation link targets and
diff whitespace pass.

Isolated VS Code 1.139.1 integration passes initial/restart and second-window checks
in `integration-ZqQoCP`. Real user settings migrate from legacy switches, removing
the old values only after replacements; clearing overrides restores the new
defaults. Completion, blocking-input and async-question fixtures reach delivery.
An initial fixture assertion read a stale configuration snapshot after clearing
overrides; rereading the settings fixed the fixture. Native delivery is stubbed;
macOS/Linux native acceptance remains outstanding. No background poll was added.


Verified Desktop package: 1.9.1
-------------------------------

Public build revision: `06e2a3500acf43f0aade3fa025cbd48ce4e96252`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `36d6b9840ca6400066782e441231162196486e2c415202bf9825ad830e8bf105`.

All 72 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-FWFjFV` under VS Code 1.139.1,
checking 69 payload hashes, the production manifest and retained trial expiry.
The disposable extension was removed; the normal installation was unchanged.
Desktop VSIX and paired receipt hashes match their source files. No Git push or
Marketplace publication was performed. This evidence is excluded from the VSIX.


Async question release checks: 1.9.1
-------------------------------------

The owner reported completion alerts working while VS Code was unfocused, but
timed question prompts produced no question alert. Read-only inspection confirmed
`request_user_input_async` followed by `{"accepted":true}` and continued work.
Replaying those lifecycle records with the corrected parser detects both accepted
questions while retaining the working state. No conversation content is in fixtures.

All 260 public tests and 24 commercial tests pass. Added coverage includes rejected
and unmatched acknowledgements, continued work and completion, cross-window claims,
focus suppression and historical prompts. Isolated VS Code 1.139.1 integration
passes initial/restart and second-window checks in `integration-I3Zfd9`; its async
question scenario includes a live working-status fixture, one delivery and no
repeated alert. Native delivery remains stubbed in this fixture; delivery helpers
are unchanged from 1.9.0. No additional background poll was added.


Verified Desktop package: 1.9.0
-------------------------------

Public build revision: `739ef52e92cee87bc777452f5882c8ef45d372fa`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `6de91a3cd40975b6d49945ea6912c87cdb2f5b3219461902a8b8308b0898d5fb`.

All 72 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-n32X1O` under VS Code 1.139.1,
checking 69 payload hashes, the manifest and retained trial expiry. The disposable
extension was removed; the normal installation and live accounts were unchanged.

`codex-navigator-1.9.0.vsix` and its paired JSON receipt were copied to the Desktop
and both destination hashes match their source files. No Git push or Marketplace
publication was performed. This evidence is excluded from the VSIX and preserves
the recorded build revision and immutable payload.


Notification release checks: 1.9.0
---------------------------------

All 256 public tests and 24 commercial tests pass. Coverage includes shared-window
focus suppression, event claims, initial/hidden-view baselines, distinct input
requests, delayed observations, sound preference, platform command arguments,
failed helpers and focus returning during delivery. Public-only source export and
package-content acceptance pass; the Balafon WAV and its licence are allowlisted.
Changed documentation links, WAV format and diff whitespace pass.

Isolated VS Code 1.139.1 integration passes initial and restart phases in
`integration-mZvfYF`, including second-window checks and synthetic completion/input
events reaching delivery exactly once. Native delivery is stubbed in these UI
fixtures. An earlier retry hit the existing resize keyboard-focus assertion.
Live testing exposed webview autoplay rejection; the shipped implementation uses
native playback for all sound choices and adds no webview audio or background poll.

Windows installed-Codex discovery returns the current Store package's WAV. Native
playback helpers return success for that WAV and the bundled Balafon; the Windows
toast helper also returns success. Audible output and toast appearance have not
been owner-confirmed. macOS/Linux command paths have unit coverage only; native
acceptance remains outstanding. Production packaging and exact-archive acceptance
are recorded separately above after the release-input commit.


Hook Review release checks: 1.8.9
--------------------------------

The bundled Codex 0.159.0-alpha.12.1 runtime exits with a missing standalone
package error when starting its default daemon. `--no-daemon` reaches interactive
folder setup; the probe was closed without granting folder or hook trust.
Hook Review now passes that option, with regression coverage for the terminal
arguments, workspace, Codex home and visible launch.

All 234 public tests and 24 commercial tests pass. Eighteen local links and
anchors in the changed documentation and diff whitespace pass.
Isolated VS Code 1.139.1 integration passes initial and restart phases in
`integration-8MH2K7`, including second-window checks. The first run in
`integration-e4OjL9` failed the resize keyboard-focus assertion; the unchanged
retry passed. These fixtures use synthetic hooks and credentials.
Production packaging, exact-archive installation/reinstallation and Desktop
delivery remain pending the reviewed release-input commit.


Verified Desktop package: 1.8.8
-------------------------------

Public build revision: `81f337cc2d4c13e0e84f9916c4770de76b728535`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `6b95d7af282691a4f22478fd34ebbb2caf64b091600f9121c11fbe3c1f12b1bb`.

All 68 archive entries match the production allowlist. Exact installation and
reinstallation pass in `installed-acceptance-bNN1TM` under VS Code 1.137.0,
checking 65 payload hashes, the manifest and retained trial expiry. The disposable
extension was removed; the normal installation and live accounts were unchanged.

Desktop VSIX, receipt, notes and verification JSON match their source hashes.
No Git push or Marketplace publication was performed. This evidence is excluded
from the VSIX and preserves the recorded build revision and immutable payload.


Banked-reset expiry checks: 1.8.8
--------------------------------

All 233 public and 24 commercial tests pass. Coverage includes earliest valid
available-credit expiry, absent/non-expiring details, invalid timestamps,
cache sanitization, local date formatting, the three-day time threshold,
passed dates and year boundaries. The count remains backend-reported.
Fifty local/repository Markdown links and anchors and diff whitespace pass.

Isolated VS Code 1.137.0 integration passes initial/restart/second-window checks
in `integration-SReqdM`. Its actual account webview verifies expiry beside the
banked count and the localized near-term time. These use synthetic metadata;
they do not establish complete credit detail availability for live accounts.
Production packaging and exact-archive checks follow the release-input commit.


Verified Desktop package: 1.8.7
-------------------------------

Public build revision: `078bab354fa8f60a05cf6fac4a5dfa01ab04e7ca`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `28f2db1740bbdc054cb7918516662379875a1a0b73011fd2778c49043d840120`.

All 68 archive entries match the production allowlist. The exact VSIX passes
installation and reinstallation in `installed-acceptance-tklH5y` under VS Code
1.137.0, verifying 65 payload hashes, its manifest and retained trial expiry.
The disposable extension was removed. Normal-profile installation, live account
switching and paid-provider requests were not performed.

Desktop VSIX, receipt, notes and verification JSON match their source hashes.
No Git push or Marketplace publication was performed. Push the public commits
before upload to make the new account-storage help anchor available. This
post-package evidence is excluded from the immutable VSIX.


Compatibility and setup checks: 1.8.7
-------------------------------------

All 231 public tests pass, including the Windows/macOS/Linux WSL-preference
matrix, retained trust/remote/access guards, failed account enable without
credential capture, explicit retry, bounded Node error classification and
host-provided setup guidance. All 24 commercial tests pass with the private
implementation unchanged. Fifty local/repository Markdown paths and anchors,
the setup account-help link and diff whitespace pass.

Isolated VS Code 1.137.0 integration passes initial and restart phases in
`integration-bL5yus`, including setup, retained drafts, account SecretStorage,
chat/profile restoration and second-window coordination. These fixtures use
synthetic credentials and hooks, not native macOS/Linux or live-account evidence.
Production packaging and exact-archive installed acceptance follow the reviewed
release-input commit.


Verified Desktop package: 1.8.6
-------------------------------

Public build revision: `a227c07c08d293c7a1d0234ace11e5950c41b65c`.
Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `54c1a26ddc1144ddc366be8ebb40b701bed03f45ab45f80cce1d0fab0333dc12`.

All 68 archive entries match the allowlisted payload. Four release checks and
48 local/repository documentation paths and anchors pass. All 60 runtime, UI
and collector file hashes match verified 1.8.4; no runtime behavior changed.
The README uses the centred italic account tagline once, and its introduction
starts with Find conversations by project.

Exact production installation and reinstallation pass in
`installed-acceptance-Zfm2hS` under VS Code 1.137.0: 65 payload files and the
manifest match, and expired trial state survives reinstall. These isolated
checks do not exercise live accounts or paid provider endpoints. The disposable
extension was removed; the normal profile was unchanged.

Desktop VSIX, receipt, release notes and verification JSON match their source
hashes. No Git push or Marketplace publication was performed. Push the public
commits before upload to make the new developer guide and updated help available.
This evidence is excluded from the VSIX and preserves its immutable build inputs.


Reserved documentation package: 1.8.5
-------------------------------------

The canonical production package passed all 68 archive-entry checks from public
revision `bdee21e12bcc704a5ccb5538c35bd2308764f266`. Its SHA-256 is
`176a2b6a79cabd049b0f317e132db56d157366cc63081c9b4c2d7a7663f2c10d`. The archive and receipt remain immutable
in dist/. The owner then requested revised tagline placement; version 1.8.6
supersedes this package for Desktop delivery. Exact installed acceptance was
not run for 1.8.5, and it was not delivered or published.


Historical evidence
-------------------

The dated/versioned entries below describe their original release only. Earlier
statements such as pending, prototype or uncommitted do not describe the current
release. Fixture checks do not prove live account adoption or native macOS/Linux
support. Owner acceptance is identified separately from automated checks.


Verified Desktop package: 1.8.4
-------------------------------

Public build revision: `88dc01ec44e3ff6764c876bbf42642d261fa2212`.
SHA-256: `aaeb13aaf9e73712dab895e2bc807ae66ca51bfcdee629634ceecc9f8f1d89fb`.
All 68 archive entries match the release allowlist. The embedded README
contains the absolute GitHub account-support link and no relative Markdown links.
Four release metadata/evidence checks pass. Exact installation and reinstallation
pass in `installed-acceptance-K7gcZT`, checking 65 payload hashes, the manifest
and persistent expired trial state. The disposable installation was removed.

Desktop archive, receipt, notes and verification match their source files.
No normal-profile changes, Git push or Marketplace publication were performed.
The owner requested only a Desktop package for manual upload.

Marketplace documentation link: 1.8.4
-------------------------------------

Use the full GitHub URL for Supported environments and limits. The previous
relative link resolved against marketplace.visualstudio.com because packaging
disables relative-link rewriting. Verify the packaged README keeps the absolute
URL and has no relative Markdown links. Runtime code and styles are unchanged.
The owner requested Desktop delivery only, without Marketplace publication.

Verified production package: 1.8.3
----------------------------------

Production archive and receipt are retained in `dist/` and on the Desktop.
Public build revision: `a8d1c3f67de2a5d83a36ef588470039b5a3a6519`.
SHA-256: `6bad159f8821866b38ca0fa96adc70574f5e07866d5547cd3f39dac13d3592c4`.

Four release metadata/evidence tests pass. All 68 archive entries match the
allowlist. Exact installation and reinstallation pass in
`installed-acceptance-vlBgV5`, including 65 payload hashes, the manifest and
persistent expired trial state. The disposable installation was removed.
Desktop archive, receipt, release notes and verification match their sources.
No normal-profile changes, Git push or Marketplace publication were performed.
Push the public commits before upload to update the GitHub-hosted GIF.

Demonstration refresh: 1.8.3
----------------------------

Update the listing GIF from the latest owner-supplied recording. Runtime code
and styles are unchanged, retaining the verified account descender spacing.
Prior runtime checks remain applicable; release metadata and exact-package
installation/reinstallation are checked for this release.

Verified production package: 1.8.2
----------------------------------

Production archive and receipt are retained in `dist/` and on the Desktop.
Public build revision: `ca8ec7a844dd991cd2a50c2f84a71125629758f3`.
SHA-256: `3d83059603d6c8acbe966c0d4e2b9f5baecda847d8d1760042cf366ed84c0926`.

All four release metadata/evidence tests pass. All 68 archive entries match the
allowlist. Exact installation and reinstallation pass in
`installed-acceptance-ryFzRB`, including 65 payload hashes, the manifest and
persistent expired trial state. The disposable installation was removed.
Desktop VSIX, receipt, release notes and verification copies match their sources.
No normal-profile changes, Git push or Marketplace publication were performed.
Push the public commits before upload to update the GitHub-hosted GIF.

Demonstration refresh: 1.8.2
----------------------------

Replace the listing GIF with the owner-supplied latest recording. Runtime code
and styles are unchanged from 1.8.1, including the verified descender spacing.
Prior runtime verification remains applicable. Verify release metadata and the
exact production VSIX installation/reinstallation before Desktop delivery.

Verified production package: 1.8.1
----------------------------------

The production VSIX and paired receipt are retained under `dist/` and on the
Desktop, with matching hashes. Public build revision: `d7ab2c0f6b89b445047d7f545a7878e0616110cd`.
SHA-256: `fb037486a80932c28090d8399df1b19fc5721ab8c4a540241986643b3717e41e`.
All 68 archive entries match the allowlist; no private source is included.

Exact installation and reinstallation pass in `installed-acceptance-cwcoly`,
including 65 payload hashes, the manifest and persistent expired trial state.
The disposable installation was removed; the normal profile was unchanged.
Desktop release notes and verification include the 48-case typography check.
Push the public commits to update the GitHub-hosted GIF before Marketplace upload.
No Git push or Marketplace publication was performed.

Account text and demonstration: 1.8.1
-------------------------------------

Account labels, their row and usage text have two extra pixels below their
clipping boundary, offset by negative margins. A real VS Code webview comparison
in `descender-smoke-1W5KUf` passes 48 combinations of four font sizes, three
CSS zoom scales and four panel dimensions: tile/text positions and dimensions,
font size and horizontal ellipsis are unchanged, with extra descender clearance.
The supplied replacement GIF matches the committed listing asset byte for byte.

All 228 public tests and the missing-private guard pass in `public-only-s0wbur`.
Full initial, restart and second-window integration passes in `integration-fOaLBC`.
The private checkout and commercial logic are unchanged. Exact-package
installation/reinstallation and Desktop delivery follow the clean release commit.

Verified production package: 1.8.0
----------------------------------

The canonical production package is `dist/codex-navigator-1.8.0.vsix`, with its
paired receipt. Public build revision: `8b90a00a16f72ce6e14956ab0d743090c18b8c8a`.
The private revision remains `279a6513450a108980544c6291bfad7f47343a65`.
SHA-256: `3688ffaec8194cc784c08e8b84067a11b33b7d97c7667d61535f21768b876fd1`.

All 68 archive entries match the allowlist. Exact production installation and
reinstallation pass in `installed-acceptance-KZ1SE1`: 65 payload hashes and the
manifest match, and expired trial state survives reinstall. The disposable
extension was removed; the normal VS Code profile was unchanged.

Desktop copies of the VSIX, receipt, release notes and verification JSON match
their sources. Push the public commits before Marketplace upload so the
GitHub-hosted visuals and updated account documentation anchor are current.
No Git push or Marketplace publication was performed. Temporary presentation
fixtures are excluded; retained local artifacts preserve their release receipts.

Listing and label workflow: 1.8.0
---------------------------------

The listing uses the owner-supplied demonstration GIF and updated adaptive-layout
image. Account switching no longer carries a Preview label. Get started includes
optional account switching, automatic labels and project instruction setup.
Chat tooltips default off and can be enabled in Settings. Choose Repository
preserves custom labels; adding a custom label keeps the assigned primary project.
The separate association command is removed.

All 228 public tests, the missing-private guard and 24 commercial tests pass.
Real isolated VS Code initial, restart and second-window checks pass in
`integration-3figYM`, including tooltip toggling and preserved repository labels.
Local documentation links and anchors pass; the README external URLs respond
with HTTP 200. The GIF copy matches its supplied source hash. The private
checkout is unchanged. Presentation fixtures stay ignored and outside release
payloads. Git push and Marketplace publication remain separate owner actions.

Account audit fixes and listing: 1.7.9
-------------------------------------

All 225 public tests and the missing-private guard pass in public-only-hZjPPG;
all 24 commercial tests pass. Regression coverage checks account opening,
serialized legacy migration, setup status, contextual progress and missing-usage
retry delays of 10, 20 and 40 seconds, stopping after quota becomes available.
The backoff is capped at five minutes and successful quotas retain their cache.

Real isolated account UI checks pass in integration-TGe50P and integration-l1uKfB,
including the ten-second timer, repeated opening, contextual progress, conditional
Copy Email and omitted unavailable quota-window values. Both full integration
runs subsequently stop at the previously intermittent chat-resize keyboard-focus
assertion. Earlier initial/restart/second-window checks passed in
integration-9hg56E before the retry addition; these are not a full pass for the
final code. No real account sign-in was changed. Exact production archive installation and
reinstallation pass in installed-acceptance-ohG3Ti, with all 65 runtime file hashes
and the manifest verified. Desktop archive, receipt, notes and verification
copies match their sources. The normal profile remains unchanged.


Toolbar acceptance: 1.7.8
------------------------

All 220 public tests and the missing-private guard pass in public-only-a55maA;
all 24 commercial tests pass. Real isolated VS Code initial/restart/second-window
checks pass in integration-hbcbyK. The private checkout remains unchanged.

The isolated toolbar-smoke-uPfli3 host verifies the rendered native toolbar order:
Navigator Actions, Search, Accounts. Its new profile has no New Chat button.
Changing showNewChatButton to true immediately adds it between Search and Accounts;
changing it back removes it without reloading. The setting is scoped to that
disposable profile. Synthetic clicks and renderer inspection did not establish
popup appearance; the Computer Use native helper was unavailable, so native
popup appearance remains unverified. The menu uses the supported view/title
submenu contribution and retains the existing command handlers.

Version 1.7.7 was packaged before this toolbar follow-up and remains reserved;
the final Desktop release is 1.7.8. The exact production archive passes installed
and reinstalled acceptance in installed-acceptance-l7YnD8: 65 file hashes and
the manifest match, with expired trial state preserved. All 68 archive entries
match the allowlist. Desktop copies of the archive, receipt, notes and verification
JSON match their sources. The disposable installation was removed, and the normal
profile was unchanged. No Git push or Marketplace upload was performed.

Plan metadata and simplified account page: 1.7.7
----------------------------------------------

All 220 public tests and the missing-private guard pass in public-only-erg4mn.
All 24 commercial tests pass with the private checkout unchanged. Regression
checks cover separate plan persistence, Pro variants and bounded future codes,
stale generations, unchanged credential recapture, and failed quota reads
preserving the last quota snapshot and timestamp. No real authentication service
or owner credential was changed by these checks.

Real isolated VS Code initial/restart/second-window checks pass in
integration-VWqI0n. The actual account webview verifies Pro 5x, Pro 20x, Plus and
direct display of an unfamiliar plan code, removal of Account management,
switch/Add/rename actions and the existing small-panel layouts. An earlier run,
integration-iE1ynt, failed the existing keyboard-focus resize assertion before
the account checks; the unchanged retry integration-OUG1OI passed. The final run
above includes the subsequent direct-code fallback and plan freshness fixes.

The read-only review found no additional release blocker or private-source
packaging leak. Whitespace and changed-document local links pass. Production
packaging and exact-archive installed acceptance follow the reviewed public
commit. Real owner-account adoption and macOS/Linux retain the limits below.

Account grid acceptance: 1.7.6
-----------------------------

All 216 public tests and the missing-private guard pass in public-only-LJ46Yf.
All 24 commercial tests pass with the private checkout unchanged. New checks
cover sanitized persistent quota caches, stale generations, removal, clearing
custom labels, failed metadata reads and cancellation before switching. Usage
helper fixtures prove that no refresh token is passed, that external-token
refresh requests fail safely, and that cleanup follows helper shutdown.

Real isolated VS Code initial/restart and existing second-window checks pass in
integration-beJ1CR. The actual webview is exercised with synthetic account data:
page navigation, direct switch dispatch, final Add tile, right-click label edit,
blank-label reset, literal metadata, quota/reset tooltips, native-second reset
timestamps, cancellation and recovery. CSS sizing fixtures cover 600x120,
600x168 and 320x240, including context bounds and visible recovery at 120px high.
Earlier development runs exposed welcome-page navigation and hidden feedback;
those were corrected before this passing run. Pixel-perfect native menus and
real owner-account adoption are not claimed by synthetic event checks.

The installed Codex binary's generated experimental protocol schema confirms
the external-token login, quota response and optional banked-reset fields used
here. No real credentials or account service were queried for this inspection.
Windows is the verified test host; macOS/Linux remain best effort.

The immutable test archive receives separate exact-package installation and
reinstallation checks before Desktop delivery. The adjacent Desktop verification
receipt records that result and the final archive hash. No commits are required
or performed for this local test delivery.

Automated checks
----------------

- Account switching: 182 public tests pass in public-only-6vQkt5, including
  opt-in capture, stable generations, retired-secret cleanup, identity guards,
  lease contention, cancellation, bounded atomic replacement, write drift,
  locked-file retry, pending confirmation and recovery. All 24 commercial tests
  pass with the private checkout unchanged. The public-only full build rejects
  the missing private implementation.
- Isolated VS Code 1.137.0 initial/restart/second-window integration passes in
  integration-x20l5i. The setup has three optional sections. A synthetic account
  survives actual VS Code SecretStorage and process restart, then Forget All
  removes it. The compaction spinner scenarios still pass. One earlier run
  (integration-5gW3ND) failed the pre-existing resize/focus assertion; the
  unchanged rerun passed. Earlier runs were interrupted by low disk space and
  the user's pause and are not acceptance evidence.
- The native installed Codex binary passed the synthetic-only file/restart probe
  in account-runtime-acceptance-779LpY: the live process retained the first
  synthetic token after replacement; a restarted process read the second.
  This is evidence for requiring reload, not proof of the private IDE runtime's
  live account. The user approved pending manual verification in Codex.
- A disposable package passed 63 archive-entry checks and production-mode
  installation/reinstallation in installed-acceptance-U5wik7, with 60 runtime
  payload hashes and its manifest verified. This 0.0.0 fixture is not a release
  or Desktop install target. Subsequent publication-guard changes pass the
  account tests; the final uncommitted 1.7.3 test archive still requires exact-package
  acceptance before Desktop delivery.
- No real owner credentials were read or replaced by these tests. Native browser
  OAuth completion, real IDE adoption, macOS/Linux and cross-profile coordination
  remain unverified. Account leases coordinate Navigator windows sharing one
  VS Code storage location; unrelated clients can still write their shared auth
  file, so switching requires stopping their work and checking Codex afterward.

- Unreleased compaction recovery recognizes live ContextCompaction, Reasoning
  and CommandExecution item completion events and reads at most 1 MiB per poll.
  A local replay of three real transcript boundaries (12 MB compaction and two
  subsequent large tool results) changed from unknown in installed 1.7.2 to
  working with the correct turn ID. Replay scratch copies were removed.
- All 156 public tests and the missing-private guard passed in
  public-only-bP741N. Isolated VS Code integration passed initial, restart and
  second-window checks in integration-vsScNu, including compaction completion
  before another tool call, large output, and terminal spinner clearing. The
  first attempt, integration-IG7yCS, failed an earlier keyboard-focus assertion;
  the unchanged rerun passed. These improvements are not packaged or installed
  in the normal profile. Missing hooks/live runtime and partially written
  oversized records can still leave temporary gaps in activity evidence.

- Version 1.7.2 fixes the reproduced rotated-transcript lookup failure: the
  installed 1.7.1 reader selected an interrupted original while the current
  suffixed transcript reported working. The updated reader selects the current
  transcript, and follows subsequent rotation after cached reads.
- All 154 public tests and the missing-private guard passed in
  public-only-IqUjuM; all 24 commercial tests passed. Isolated VS Code integration
  passed initial, restart and second-window checks in integration-v8k2Q6.
  A new rotation fixture starts and clears the actual sidebar spinner with no
  live runtime and an older completed transcript. Normal-profile installation
  and repair of the unavailable live connection are not claimed.

- The disposable production package passed all 60 archive-entry checks and
  isolated installation/reinstallation in installed-acceptance-ViNQoe, with
  57 installed file hashes and manifest verification. This fixture uses version
  0.0.0; the final 1.7.2 release archive remains pending the release commit.
- Activity regressions cover an 8 MiB compaction with fresh, missing and expired
  hooks, cold tail reads, resumed tool calls, terminal records, file replacement,
  and partial records after a UTF-8 tail boundary. Newer stop/interruption hooks
  override older working/waiting transcripts without losing same-turn ready dots.
- Activity diagnostics omit content and suppress unchanged snapshots. Runtime
  tests classify a control-socket failure without logging raw stderr and retain
  the existing retry backoff. The original missing-spinner screenshot remains
  unexplained: replay with its fresh hook still selected working. These changes
  fix reproduced weaknesses and provide evidence for any recurrence.
- Version 1.7.1 passed 152 public tests in `public-only-mRM9yK`, the missing-private
  build guard and all 24 commercial tests. Isolated VS Code 1.137 integration
  passed initial, restart and second-window checks in `integration-9cdHmI`.
  The real sidebar recovered after an 8 MiB compaction with an expired hook and
  paused goal, then displayed completion and cleared a later interrupted turn.
  These are synthetic lifecycle fixtures, not a reproduction of the screenshot.
- The exact production 1.7.1 VSIX passed all 60 archive-entry checks and isolated
  installation/reinstallation in `installed-acceptance-nVW0Rs`, including 57
  installed file hashes, manifest verification and trial-expiry persistence.
  The Desktop VSIX and receipt match the verified originals. No normal-profile
  installation, remote push or Marketplace publication was performed.

- Browser inspection confirms that the supplied sandbox portal URL reaches the
  Keenan Selbee customer sign-in page with a sandbox banner. This verifies URL
  reachability only; authenticated purchase access and recovery remain unverified.
- The private split passes 123 public tests in a source snapshot without the
  private checkout and 20 commercial tests in the private repository. Full
  builds reject missing private source even with stale compiled output.
- Isolated VS Code verifies explicit trial start and protected persistence,
  expiry replacing Navigator, host/webview action denial, metadata polling
  shutdown without changing a simulated active Codex goal, and data retention.
  Label and repository pickers opened before expiry cannot apply changes afterward.
  A separate real VS Code process restart preserves the installation ID and
  original trial deadline, refuses another trial and restores chats before live
  metadata. Two simultaneous real windows share the same installation and observe
  expiry and restoration through SecretStorage. The complete run exits cleanly
  after each fixture explicitly closes its own window.
- An actual disposable VSIX installed into an isolated profile passes expiry,
  uninstall, ordinary-settings reset and reinstall checks in Production extension
  mode. The installation ID, original trial start and saved stars survive; another
  trial is refused. Installed file hashes and the manifest (apart from VS Code's
  added installation metadata) match the archive. The fixture removes
  its extension afterward and does not change the normal VS Code installation.
- Private test preparation also verifies a sandbox-configured VSIX through the
  same installed/reset/reinstall workflow. Only the compiled configuration differs
  from normal runtime modules; its receipt records that substitution, source
  revisions/status and archive hashes. Sandbox and production protected records
  remain separate. This check makes no provider requests and does not prove paid
  activation through the licence UI.
- Authenticated Polar sandbox tests pass activation, repeated validation,
  wrong-product denial, second-install refusal, deactivation, rejection of the
  old activation and transfer. The final test activation was released. This tests
  the shipping provider against real customer endpoints, not the complete
  packaged licence UI. Refund/revocation and download delivery remain unverified.
- A follow-up installed sandbox licence-screen test passes real activation,
  paid-state restoration after restarting VS Code, explicit validation and
  deactivation. Deactivation returns to the licence screen with no new trial;
  the test activation was released. The actual webview dispatches the actions,
  while the fixture supplies the masked input value and modal confirmation.
  Native dialog appearance, portal recovery and real Codex activity remain
  outside this check. Owned test files/logs contain no plaintext Navigator key.
- The actual VSIX packager passes a disposable 0.0.0 archive check: all 54 entries
  match expected hashes; private source and source-map sentinels are excluded.
  The installation fixture uses this archive only in its owned profile; it is
  not a release artifact. Production packaging
  requires clean independent Git roots and records both revisions and all hashes.

- Before the private split, layout restoration passed 116 unit tests and the isolated VS Code
  webview reload check. The saved column count and fitted row count survive
  intermediate startup sizes near a layout threshold. This does not test or
  control VS Code's restoration of the outer split-pane divider.

- Unit tests cover scope, routing, colours, history/recency, activity, goal reads
  and controls, helper installation, setup state and license/version packaging.
- The isolated VS Code 1.137 integration covers the owned sidebar, exact chat
  URI dispatch, native-menu context and command dispatch, responsive layouts, colours/stars,
  pointer ordering hold and independence of activity from native recency. Repository-menu checks cover captured-chat picker assignment and colour-page return navigation. Native overlay appearance is not inspected; the fixture supplies picker choices and suppresses the real menu while testing captured context. Pin checks
  cover icon order, persisted list position, old/missing recent entries, and unpinning.
- Long repository labels use a single-line ellipsis. Real webview measurements
  across compact, column and list layouts verify unchanged row height, reserved
  star/pin space and full-label hover text.
- Startup is exercised with native metadata deliberately blocked: local history
  appears before opening a Codex chat. Unit coverage also restores cached titles
  without the index and keeps chat actions usable after failed refreshes.
  Mouse-focus checks verify empty pins hide after star clicks; keyboard focus
  still reveals controls and both hit areas are 18px tall.
- Required hook setup, obsolete dismissal flags, missing-hook diagnosis and
  restoration of saved chats are exercised in the owned sidebar. The current
  123 public unit tests include the readiness matrix, cached versus explicit
  checks, nonblocking delivery diagnostics, local chat renaming, original-title
  lookup/reset and cancellation of an open colour picker.
  Automatic label setup, report enable/disable behavior, independent routing state
  and collapsed setup details are checked in the real webview.
- The actual setup webview is exercised through install, review dispatch,
  untrusted/trusted state transitions, recorded-event verification and removal.
  Unsaved routing fields survive checks and the page has no horizontal overflow.
- The setup fixture installs/removes hooks only in its disposable Codex home.
  Trust responses and lifecycle events are synthetic; no authenticated user
  conversation or hook trust state is changed.

Native metadata evidence
------------------------

A read-only hooks/list request through the installed Codex binary found all four
new definitions in a temporary home, reporting each enabled but untrusted with
no configuration warnings. This confirms that installation does not imply trust.
Existing native recency reads return up to 200 chats across pages. These metadata
requests do not load/resume threads, send prompts, or grant hook trust.

Limits
------

Authenticated end-to-end acceptance of this fresh extension identity is pending,
including the user's trust review, a real chat event after installation and goal
pause/resume against the owning runtime. Runtime API availability may vary with
Codex releases. Do not represent fixture trust or events as native acceptance.

Commands
--------

```powershell
npm test
npm run test:integration
npm run test:installed
npm run package
```

Packaging does not install, commit or publish. Verify the packaged payload and
retain the artifact hash before installation. Existing reserved packages must not
be overwritten with new contents or reinterpreted under the new license.


Profile and frame-fit acceptance: 1.7.0
-------------------------------------

The profile migration and workspace filter pass 146 public unit tests, including
stale snapshot merges, deletions, recovered conflicts, shared browsing admission,
exact-root filtering with unassigned chats and old saved selections. All 24
commercial tests pass; the private implementation is unchanged.

Real isolated VS Code 1.137.0 verifies profile create/copy/switch through the
command and webview, independent labels, persisted workspace selection and
unchanged routing on profile switches. Restart restores organisation. A second
workspace window inherits Default and merges independent simultaneous edits.
Frame fitting keeps the existing layout transitions and complete cells within
the available frame. The original native hook and customer-journey qualifications
remain as recorded above and in the release preparation document.

Uncommitted test packaging
-------------------------

The owner selected testing before committing for 1.7.3. Run
npm run package:test-build for a local test artifact with exact public source
hashes, base revision and dirty status in its receipt. This preserves the same
build, private-source exclusion, licensing and per-payload checks as normal
packaging. The private checkout remains clean. Both modes reserve the canonical
version/output path; later changed payloads require a new version. Normal
npm run package still rejects uncommitted release inputs.

The exact uncommitted 1.7.3 archive passed isolated installation/reinstallation
in installed-acceptance-dP0Xpt (60 installed payload hashes plus manifest; 63
archive entries). The Desktop copies match SHA-256
7ae782ebb0167923f83b4c820e7dbf986a9c4342afc59ddd6746c6553a43f789.
No commits, normal-profile installation or live owner-account changes occurred.


Account recovery acceptance: 1.7.4
---------------------------------

The owner's 1.7.3 Codex log reported 401/refresh_token_invalidated immediately
after a switch; the catalog retained two saved accounts and a pending switch.
Only safe status/shape information was inspected; no live credential was
replaced during diagnosis.

New regression checks cover invalidated sign-ins without reload, pending-switch
recovery, preserving tokens rotated before a later lookup error, rejecting a
different refreshed identity, safe error messages, and browser reauthentication
followed by a checked switch. The installed Codex binary also rejected an
isolated synthetic invalid credential and removed the temporary check home
(native-account-preflight-ZP8Tne). This does not prove real owner-account success.

All 190 public tests and the missing-private guard pass in public-only-nXdiRB.
Real isolated VS Code initial/restart/second-window integration passes in
integration-HB3xm5, including SecretStorage persistence and spinner regressions.
The safe-error/preflight tests use synthetic credentials. Exact-archive
installation acceptance and owner testing remain separate.

The exact uncommitted 1.7.4 recovery archive passed isolated installation and
reinstallation in installed-acceptance-NxRKLF: 64 archive entries, 61 installed
payload hashes and its manifest. The Desktop test VSIX and paired receipt,
recovery notes and verification JSON have matching source hashes. SHA-256:
b086ebd8d63b056003c520d4d7a852fc495e4e918273680ec17a3add03b71910.
No live account changes, normal-profile installation or project commits were
performed. The owner must retry real-account recovery after installing 1.7.4.


Account menu acceptance: 1.7.5
-----------------------------

The dedicated account menu passes real isolated VS Code webview checks for
toolbar opening, hidden-state layout, keyboard navigation, literal metadata,
inline rename, settings persistence, login cancellation controls and error-only
recovery (integration-OtPUeO, initial/restart plus the existing second-window
checks). These use synthetic metadata, not live owner accounts.

204 public tests pass in public-only-ibw4B3, including 23 account-controller
tests and 14 runtime tests. They cover switch/restart reconciliation, automatic
reauthentication continuation, wrong-account/cancel/drift handling, final token
capture after helper exit, secure-storage errors, lease-coordinated removal,
stale Forget confirmation and preserving recovery after a restart mismatch.
The missing-private guard rejects the full build; 24 commercial tests pass with
the private repository unchanged.

The exact uncommitted 1.7.5 VSIX passes isolated installation and reinstallation
in installed-acceptance-abLJTX: 63 payload hashes plus manifest and 66 archive
entries. Desktop copies of the archive, receipt, notes and verification JSON
match their sources. SHA-256:
6e8dd418bb52b22e5566bbbbca38e640c91adf05064efa385da78894cbdc579e.
Normal-profile installation and real owner-account adoption remain manual.
No project commit or push was made. Previous 1.7.3/1.7.4 hashes remain intact.


Additional release history
--------------------------

These distinct records were moved from Release preparation. Identical sections
already recorded above are not repeated. Earlier artifact hashes and acceptance
claims are preserved.

Prepared release inputs: 1.8.0
------------------------------

The listing uses the owner-supplied demonstration GIF and updated adaptive-layout
image. Account switching no longer carries a Preview label. Get started includes
optional account switching, automatic labels and project instruction setup.
Chat tooltips default off and can be enabled in Settings. Choose Repository
preserves custom labels; adding a custom label keeps the assigned primary project.
The separate association command is removed.

All 228 public tests, the missing-private guard and 24 commercial tests pass.
Real isolated VS Code initial, restart and second-window checks pass in
`integration-3figYM`, including tooltip toggling and preserved repository labels.
Local documentation links and anchors pass; the README external URLs respond
with HTTP 200. The GIF copy matches its supplied source hash. The private
checkout is unchanged. Presentation fixtures stay ignored and outside release
payloads. Git push and Marketplace publication remain separate owner actions.


Prepared release inputs: 1.7.9
-----------------------------

The extension listing leads with chats and accounts, places saved accounts first
in the feature list, and retains the Preview and last-known-usage qualifications.
The release also fixes duplicate account-page opening, concurrent account schema
migration and account status being cleared by automatic-label updates.

Missing account usage now retries while Accounts is visible, starting at ten
seconds and backing off to five minutes. Contextual progress describes sign-in,
switching and reload. Copy Email appears only for known sign-in addresses.

All 225 public tests, the missing-private guard and 24 commercial tests pass.
The real account UI checks pass, including the ten-second retry. The full final
integration harness stops later at the known intermittent chat-resize focus
assertion; see [verification](verification.md). The exact production VSIX passes installation and
reinstallation in installed-acceptance-ohG3Ti. Desktop copies match the archive
and receipt. The private checkout is unchanged.

Public revision: 37c82ef8875f5027ccdb37a499bd2520863c24da.
Archive SHA-256: 359ffa2c382a0ae4a6f87822561fcfdb18e29a1859058be1f16be261f488c1ef.
No normal-profile installation, Git push or Marketplace publication was performed.


Verified production package: 1.7.8
---------------------------------

The committed production archive is dist/codex-navigator-1.7.8.vsix, with its
paired revision/hash receipt. It was built from public revision
ea666b60c1ac6cbe10a8f458877c82d0721b13d9 and unchanged private revision
279a6513450a108980544c6291bfad7f47343a65. SHA-256:
91217b5aa507be9056569822b1394a440351e06160bb4e7431577dadf6724457.

All 68 archive entries match the allowlisted payload. Exact-package installation
and reinstallation pass in installed-acceptance-l7YnD8: 65 file hashes and the
manifest match, and expired trial state survives reinstall. The disposable
installation was removed. Desktop copies of the VSIX, receipt, release notes
and verification JSON match their sources. Upload the VSIX only.

No normal-profile installation, Git push or Marketplace publication was performed.
The [verification qualifications](verification.md) remain applicable. This evidence
update is excluded from the packaged payload and preserves its recorded revision.


Prepared release inputs: 1.7.8
-----------------------------

The owner added a toolbar follow-up during packaging: move Navigator's actions
menu ahead of Search/Accounts, and make New Chat opt-in through the default-off
showNewChatButton setting. A contributed native submenu supplies the menu;
no webview popup or VS Code patch is used. The isolated native toolbar checks
confirm order and immediate settings-driven visibility changes.

Version 1.7.7 was already packaged from committed inputs and remains immutable.
The final Desktop delivery is 1.7.8 and includes its plan/account changes. The
release workflow and platform qualifications below continue to apply.


Prepared release inputs: 1.7.7
-----------------------------

The owner approved a committed, publishable Desktop package. The Accounts page
omits Account management and its three actions. Plan metadata recognises Codex
variants such as `prolite` (Pro 5x) and `pro` (Pro 20x), and persists independently
of optional quota data. Remembered sign-ins and successful metadata reads update
the plan without inferring a paid tier from remaining quota.

The release includes the account grid, safe sign-in recovery and compaction
activity changes from local test versions 1.7.3 through 1.7.6. Normal production
packaging requires clean committed inputs and records public/private revisions
and payload hashes. Exact-archive installed acceptance precedes Desktop delivery.
Marketplace publication and Git push remain separate actions. Windows is the
verified host; macOS/Linux and real-account IDE adoption retain the qualifications
in [verification](verification.md).


Prepared test inputs: 1.7.6
--------------------------

The approved account grid replaces the popup. Neutral chat-sized tiles show the
email/custom label and plan, then last known quota. Clicking switches and reloads;
the final tile adds an account. Right-click changes the label, and clearing it
restores the email. Hover exposes full identity, reset and freshness information.

Usage checks use an isolated ephemeral native app-server with access tokens only,
without credential refresh or live-file publication. Cached, validated metadata
is account/workspace scoped and removed on Forget. Unsupported or expired reads
cannot block switching. Existing sign-in, reload and secure-storage restrictions
remain in force. No reset credits are redeemed.

Use the existing uncommitted local test packaging route. Preserve earlier test
archives and receipts; this candidate requires its own exact-package acceptance.
No project commit, normal-profile installation or Marketplace publication is
included in Desktop delivery. See [verification](verification.md) for evidence.


Prepared test inputs: 1.7.3
--------------------------

Optional account setup remembers compatible file-backed Codex credentials in VS
Code SecretStorage and adds an account picker after Search and New Chat. Add
Account uses an isolated native browser login. Switching preserves the outgoing
credential, checks external drift, selects the saved credential, reloads this
window and stays pending until the user verifies Codex. Rename, forget, consent
removal and guarded restore are available. Other credential backends, remote
environments and custom auth endpoints remain unsupported; managed requirements
can block isolated login. The live IDE account cannot be verified automatically.

The candidate also retains the compaction/reasoning/large-output spinner fixes.
All 182 public tests, the missing-private guard, 24 commercial tests, and real
isolated VS Code initial/restart/second-window checks passed. Synthetic saved
credentials survived VS Code SecretStorage across process restart. Native Codex
synthetic testing proved file replacement needs a process restart for adoption.
Owner-account OAuth and actual IDE adoption remain manual acceptance; macOS and
Linux have no native account-switch evidence.

This is a Desktop test delivery, not a Marketplace publication. The owner explicitly selected testing before committing. Use npm run
package:test-build to record the exact uncommitted public source hashes and
base revision in a test-marked receipt. Normal npm run package still requires
clean committed inputs. Both modes reserve the same version/output path and
retain all payload, private-checkout, licensing and immutability checks.
The private checkout remains unchanged at
279a6513450a108980544c6291bfad7f47343a65.


Prepared release inputs: 1.7.2
-----------------------------

Fix the reproduced missing-spinner failure for rotated transcripts. Filename
parsing retains the conversation ID before an optional rollout ID, selects the
newest transcript timestamp, and refreshes cached paths independently of optional
focus detection. Session metadata still verifies conversation identity and source.

All 154 public tests, the missing-private build guard, 24 commercial tests and
isolated VS Code initial/restart/second-window integration passed. The new sidebar
rotation fixture verifies spinner start and completion while hooks are stale and
the live runtime is unavailable. Release packaging requires reviewed committed
inputs; the normal-profile installation remains unchanged.


Prepared release inputs: 1.7.1
-----------------------------

Activity now recovers from fresh reasoning/tool invocations after large
compactions using the current turn context. Context alone does not imply work;
unread gaps and replaced files do not retain uncertain activity. Bounded reads
keep exact byte offsets when a tail begins inside a UTF-8 character. Newer
stop/interruption hooks override older working/waiting records, and matching
completion still supplies the ready dot. Local transition and connection-error
diagnostics omit conversation contents and raw runtime stderr.

All 152 public tests and the missing-private build guard passed in
`public-only-mRM9yK`; all 24 commercial tests passed. Isolated VS Code 1.137
integration passed initial, restart and second-window checks in
`integration-9cdHmI`, including the full reader-to-sidebar compaction recovery,
completion and interruption scenarios. The first integration attempt had a
duplicate fixture variable; it was corrected before the successful run.

The original screenshot is not claimed fixed by reproduction: replay with its
fresh hook still selected working. This release addresses reproduced activity
weaknesses and adds diagnostics for any recurrence. Production packaging and
exact-archive installed acceptance follow the clean public release commit.
The private source remains at `279a6513450a108980544c6291bfad7f47343a65`.
Marketplace publication remains with the owner.


Verified production package: 1.7.1
----------------------------------

The canonical packager produced `dist/codex-navigator-1.7.1.vsix` and its paired
receipt from public revision `497f32a0f439362e4a7d3170b00cf55d872b395e` and
private revision `279a6513450a108980544c6291bfad7f47343a65`. All 60 archive entries
matched the allowlisted payload; private source and source maps were excluded.
SHA-256: `12ddc23b7fc6e00c0f294c2e2436db5ceeb1d9abee47d98de5d11069cca6ac82`.

The exact release archive passed isolated production-mode installation and
reinstallation in `installed-acceptance-nVW0Rs`: 57 file hashes and the manifest
matched, and expired trial state survived reinstall. The disposable extension
was removed; the normal installation was unchanged.

The VSIX and paired receipt are on `C:\Users\Keenan\Desktop`; both Desktop
copies match their source hashes. No Git remote push or Marketplace publication
was performed. This evidence update is excluded from the VSIX and preserves its
recorded build revision and immutable archive.


Owner acceptance (2026-09-13)
-----------------------------

The owner confirms completing the production customer journey checks: checkout,
licence recovery, refund/revocation and customer download delivery. The owner
also confirms the final packaged-extension real-use checks: fresh setup,
authenticated Codex activity hooks, chat switching, automatic labels and goal
pause/resume. These checks are recorded as owner-verified, not agent-executed.
They are no longer outstanding acceptance gates for Codex Navigator.

Version 1.6.4 lets the animated demo and automatic-layout comparison fill the
content column using 100% width and automatic height. It retains 1.6.2's
comparison and Reset Chat Name command for renamed chats. Publication remains
with the owner.
Before Marketplace upload, push the public source and confirm that
`https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/adaptive-layouts.png`
loads; the new image is hosted from that repository.

Prepare this candidate from clean, committed public and private checkouts. A
separate worktree may be used to exclude unrelated local working files without
changing them. Keep the resulting VSIX and paired revision/hash receipt immutable.
If further fixes change the packaged payload, reserve the next patch version.


Prepared release inputs: 1.6.5
-----------------------------

Completed setup now persists per workspace. Later hook problems keep chats and
colour pickers available, with quiet transient retries and a nonblocking notice.
Warnings remain in setup diagnostics without invalidating exact enabled/trusted
Navigator entries. Missing collector files cannot count as installed hooks.
Matching custom labels share workspace colours; legacy colours migrate without
discarding conflicting chat overrides. Explicit chat-only colours remain available.

All 137 public tests passed in `public-only-lz3H9G`, including the missing-private
build guard. All 24 commercial tests passed. Isolated VS Code integration passed
initial, restart and second-window phases (`integration-NuxT9K`), including shared
colour edits, rename inheritance, explicit overrides and persisted completion
during a restart outage. The earlier restart assertion failure came from setup's
test deliberately switching the target to Auto; the fixture now restores its
custom label before checking persistence. An unrelated activity test encountered
a transient Windows EPERM on rename; the full public-only rerun passed.

The disposable package verified all 59 archive entries with private source
excluded (`package-acceptance-a2bDe1`). Isolated production-mode installation and
reinstallation verified 56 files plus the manifest, preserved expired trial
state, and removed the disposable extension afterward. No normal-profile
installation or authenticated provider action was performed. Markdown whitespace
and local links passed. Final production packaging and Desktop staging require
the reviewed public commit; the private checkout remains unchanged at
`279a6513450a108980544c6291bfad7f47343a65`.


Prepared release inputs: 1.6.4
-----------------------------

Both README images use 100% width with no fixed height. The existing GIF and PNG
files are unchanged. The manifest, lockfile and release notes identify version
1.6.4. Production packaging and Desktop staging are pending the reviewed public
release commit; the private checkout remains unchanged.

All 132 public tests passed. Isolated VS Code integration passed initial and
restart checks (`integration-dhd1Em`). The disposable package-boundary check
verified all 57 entries and excluded private source (`package-acceptance-Zm3PrI`).
Both image URLs returned HTTP 200; responsive image attributes, Markdown
whitespace and local documentation links passed verification.


Verified production package: 1.6.3
----------------------------------

The README now renders the layout comparison at 700 pixels wide, matching the
animated demo, with automatic aspect-ratio height (about 167 pixels). The
1192-by-285 source PNG is retained, including the owner's existing local update.
The manifest, lockfile and release notes identify the next release as 1.6.3.

All 132 public tests passed. The disposable package-boundary test verified all
57 entries and excluded private source (`package-acceptance-aLFSYZ`). Isolated
VS Code integration passed its initial and restart phases (`integration-jm64Jf`).
Comparison with the verified 1.6.2 package found only the expected README,
manifest and changelog content changes; other byte differences were line endings.
Markdown whitespace, local links and the two 700-pixel image attributes passed.

The canonical production packager produced `dist/codex-navigator-1.6.3.vsix` and
its paired receipt from public revision
`b7774cbd583aa848ad9e708d387737e37477c2b5` and unchanged private revision
`279a6513450a108980544c6291bfad7f47343a65`. SHA-256:
`9346df4d89de37fc5f5eb572afe36e0c39ca8a381d38f31ba8de9703e1f1305f`.
All 57 production entries and the packaged 700-pixel image attributes were
verified. The VSIX and receipt were copied to the Desktop and their hashes
matched. The public commit was pushed, and the hosted layout PNG matched the
local image. Marketplace upload was left to the owner.


Verified production package: 1.6.2
----------------------------------

- Upload artifact: `dist/codex-navigator-1.6.2.vsix`.
- Keep the paired receipt: `dist/codex-navigator-1.6.2.vsix.json`.
- SHA-256: `eb09f2f00520efe7f4d3e9189cc30892cfd6fa0c31a87ae27b12fd2005cd4123`.
- Public build revision: `69bd9bcb9a3062387603e1fb7fbeed2319b38718`.
- Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.

The canonical packager built this universal production VSIX from clean detached
worktrees under `.codex-temp/release-1.6.2`, preserving the owner's untracked
`images/2.png` in the working checkout. All 57 archive entries passed inspection.
Public-only verification passed 132 tests and the missing-private build guard
(`public-only-0pBcS8`); all 24 commercial tests passed. The contextual rename/reset
integration passed in `integration-aqeoVv` before release metadata was finalised.

The exact VSIX passed isolated installed and reinstalled acceptance in
`installed-acceptance-MQZan0`: 54 file hashes plus the manifest matched, and trial
expiry survived uninstall, settings reset and reinstall. The disposable extension
was removed; the normal VS Code installation was unchanged. Native platform and
owner acceptance qualifications above still apply.

The verified VSIX and receipt are also on the owner's Desktop. The remaining
publication prerequisite is to push the public repository and verify the hosted
`images/adaptive-layouts.png`: its URL returned HTTP 404 during preparation.
No GitHub push or Marketplace publication was performed. This evidence update
is excluded from the packaged payload and preserves its recorded build revision.


Earlier production package: 1.6.1
----------------------------------

- Upload artifact: `dist/codex-navigator-1.6.1.vsix`.
- Keep the paired receipt: `dist/codex-navigator-1.6.1.vsix.json`.
- SHA-256: `452c064b12c6d81ddd34406c58b02ca9088c1abb45f16a9f973cd26c56bf4de6`.
- Public build revision: `5f660577e01d87b3ed85835bb418b41b42e312a4`.
- Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.

The production package passed all 57 archive-entry checks from clean independent
Git roots. Public-only verification passed 132 tests and the missing-private
build guard (`public-only-8ZwOQ2`); all 24 commercial tests passed. All 53 runtime
and content files outside the manifest and changelog match the tested 1.6.0
package. Its single-line title integration checks passed in `integration-EJEuzF`.

The exact 1.6.1 VSIX passed isolated installed and reinstalled acceptance in
`installed-acceptance-uAaZ6U`, including 54 file hashes plus manifest verification
and preserved trial expiry after uninstall, settings reset and reinstall. The
disposable extension was removed. Native platform and owner-verified acceptance
qualifications above still apply. Publication is left to the owner.

The VSIX and paired receipt are also provided on the owner's Desktop. Upload the
VSIX only. This evidence update is excluded from the packaged payload and does
not change its recorded build revision or hash.


Earlier production package: 1.5.9
--------------------------------

- Upload artifact: `dist/codex-navigator-1.5.9.vsix`.
- Keep the paired receipt: `dist/codex-navigator-1.5.9.vsix.json`.
- SHA-256: `2c8ce043a191b76dce5663c29aa804eeefe8cb1a7202fa03b8d1f0e3b9817340`.
- Public build revision: `1b4c3deac7268129ab11cc7688f752605443ad42`.
- Private build revision: `279a6513450a108980544c6291bfad7f47343a65`.

The canonical production packager built the universal VSIX from clean independent
Git roots and verified all 57 archive entries against its allowlisted payload.
The package contains compiled commercial modules and no private source, source
maps or tests. Windows x64 is the tested platform; other platform qualifications
in the README still apply.

Release verification passed 132 public tests in `public-only-dBIkRM`, including
the missing-private build guard, and 24 commercial tests. Isolated VS Code
integration passed initial, restart and second-window acceptance in
`integration-Pp68Jo`. The exact release VSIX passed installed and reinstalled
acceptance in `installed-acceptance-iV0pVg`: 54 installed file hashes plus the
manifest match the receipt, and fixture-expired trial state survives uninstall,
settings reset and reinstall without granting a second trial. The disposable
extension was removed; the normal VS Code profile was unchanged. These automated
checks use synthetic hook events and trial expiry; real customer and authenticated
Codex acceptance is recorded separately above.

The GitHub-hosted small icon and demo GIF returned successfully and matched the
local asset hashes. This evidence update changes only release documentation
excluded from the VSIX; the recorded build revisions and artifact remain intact.


Prepared release inputs: 1.7.0
-----------------------------

Shared Default organisation, optional named chat profiles, workspace relevance
filtering and bounded row expansion are implemented. Migration imports each
workspace when opened and keeps original snapshots for conflict recovery. Profile
switching preserves the separately published routing scope and active Codex work.
The README adds one feature bullet and short layout/menu updates.

Public-only verification passed 146 tests and the missing-private guard in
`public-only-z5djLj`; all 24 commercial tests passed. Real isolated VS Code
integration passed initial, restart and second-window phases in
`integration-K6DKYr`, including profile commands, independent labels, unchanged
routing, persisted workspace selection, shared browsing admission and independent
concurrent edits. An earlier two-window failure exposed a stale-snapshot overwrite;
object-bound edit snapshots fix it, with regression coverage.

The disposable package check verified all 60 entries and excluded private source
in `package-acceptance-d4ipsC`. Installed/reinstalled acceptance passed in
`installed-acceptance-r9rrJR`, including persisted profile stars and trial expiry.
The normal VS Code installation and live provider were unchanged. Final production
packaging will record the clean reviewed public revision and unchanged private
revision `279a6513450a108980544c6291bfad7f47343a65`, followed by verification of the
exact release archive and Desktop copy. Marketplace publication remains with the
owner.


Verified production package: 1.7.0
----------------------------------

The canonical packager produced `dist/codex-navigator-1.7.0.vsix` and its paired
receipt from public revision `8585f3823bd7ff5cd82b8eb6eb54af09ed012588` and
private revision `279a6513450a108980544c6291bfad7f47343a65`. All 60 archive entries
matched the allowlisted payload; private source and source maps were excluded.
SHA-256: `8124850757694e34257d18ac1cfc67525f7799d071464182537b9378bc15171a`.

The exact release archive passed isolated production-mode installation and
reinstallation in `installed-acceptance-nrMkSl`: 57 file hashes and the manifest
matched, profile stars persisted and expired trial state survived reinstall.
The disposable extension was removed. The normal installation was unchanged.

The VSIX and paired receipt are on `C:\Users\Keenan\Desktop`; both Desktop
copies match their source hashes. Marketplace upload remains with the owner.
This evidence update is excluded from the VSIX and preserves the recorded build
revision and immutable archive. No Git remote push was performed.


Verified local test delivery: 1.7.3
---------------------------------

The owner explicitly requested testing before commits. The exact uncommitted
VSIX and source/payload receipt are retained under dist and copied to the Desktop
as codex-navigator-1.7.3-test.vsix and its paired JSON receipt. SHA-256:
7ae782ebb0167923f83b4c820e7dbf986a9c4342afc59ddd6746c6553a43f789.

All 63 archive entries passed allowlist/hash checks; the exact 1.7.3 archive
passed isolated installation and reinstallation in installed-acceptance-dP0Xpt
with 60 installed payload files and its manifest verified. The disposable
installation was removed. Normal-profile installation, real-account acceptance,
Git commits/pushes and Marketplace publication were not performed. Test notes
and verification JSON accompany the Desktop archive. Version 1.7.3 is reserved
for this exact payload; changed payloads require a new version.


Prepared recovery test: 1.7.4
----------------------------

Check and refresh selected credentials through native Codex before replacing
the active auth file or reloading. Offer reauthentication for invalidated saved
sign-ins, retain refreshed tokens and allow explicit recovery from an unconfirmed
switch. Display only authored account errors, never private native diagnostics.
The owner requested testing before commits; package with package:test-build.
The immutable 1.7.3 archive and receipt remain intact.

The recovery candidate passes 190 public checks and the missing-private guard
(public-only-nXdiRB), plus real initial/restart/second-window integration
(integration-HB3xm5). A native Codex probe rejects synthetic invalid credentials
without replacing a live login. Real owner-account recovery still needs testing.

The exact uncommitted 1.7.4 recovery archive passed isolated installation and
reinstallation in installed-acceptance-NxRKLF: 64 archive entries, 61 installed
payload hashes and its manifest. The Desktop test VSIX and paired receipt,
recovery notes and verification JSON have matching source hashes. SHA-256:
b086ebd8d63b056003c520d4d7a852fc495e4e918273680ec17a3add03b71910.
No live account changes, normal-profile installation or project commits were
performed. The owner must retry real-account recovery after installing 1.7.4.


Verified account-menu test delivery: 1.7.5
-----------------------------------------

The owner requested the streamlined account menu implementation and a Desktop
test artifact without commits. The canonical 1.7.5 VSIX and source/payload
receipt remain under dist; Desktop copies use the -test filename and include
test notes and verification JSON. SHA-256:
6e8dd418bb52b22e5566bbbbca38e640c91adf05064efa385da78894cbdc579e.

204 public tests, the missing-private guard and 24 commercial tests pass.
Real initial/restart/second-window VS Code integration includes the account
webview with synthetic metadata. The exact 66-entry archive passes isolated
installation and reinstallation with 63 payload hashes plus manifest checked.
The isolated installation was removed; the normal profile was not changed.
Real-account acceptance remains pending. Nothing was committed, pushed or
published. Version 1.7.5 is reserved for this exact payload.
