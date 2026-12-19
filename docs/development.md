Development
===========

This guide covers source inspection and local checks. For customer setup, account
switching and troubleshooting, use [Navigator help](advanced.md).
For packaging and delivery, follow [Release preparation](marketplace-release.md).


Build and checks
----------------

`npm test` compiles and runs the unit tests. `npm run test:public-only`
exports an explicit public source snapshot without private or backup material,
then builds and tests the complete free extension. `npm run build` requires only the public
checkout and the pinned development dependencies.

The independent `codex-navigator-private` repository at local-only
`Z:\Archive\Software\Codex Navigator\proprietary` is retired
historical material outside the public checkout. Preserve its source, history,
and separate Git boundary; do not stage it in the parent. It is not a build or
packaging dependency. Credentials belong in neither repository.

`npm run test:integration` builds the public extension and uses an isolated
VS Code profile, real Git repositories and fixture chat URIs. Hook events are
synthetic within that fixture; no authenticated chat or user installation is
modified. Current native metadata API checks are read-only. Runtime compatibility
and complete authenticated UI acceptance must be reported separately.

The isolated launchers detect common VS Code locations on each OS. For a custom
location, set `VSCODE_EXECUTABLE` to the absolute Electron executable, not the
`code` shell script. Installed-package tests also accept `VSCODE_CLI` for that
installation's `resources/app/out/cli.js`. Tests use isolated profiles under
`.codex-temp`. After successful acceptance runs, these directories retain logs
and result receipts, and the temporary profiles, extension copies, and fixtures
are removed. Failed runs retain their full working directories for diagnosis.
A desktop session is required. On Windows, set
`REPO_COMPANION_VISIBLE_TEST_HOST=1` for the
isolated integration host when exercising keyboard focus; the fixture verifies
document focus before its focus-ring assertion. Hidden launch remains the default.
Run `tools/render-icon.ps1` to copy the approved
`images/icon-small.png` artwork into `media/icon.png`. The checked-in PNG is
used by builds and packaging on every OS.

`package.json` owns the release version; root lockfile metadata must match.
`npm run package` requires clean, committed public release inputs. It builds
the public extension, inspects every VSIX entry against the expected runtime files
and hashes, and rejects changed inputs. It emits an immutable VSIX and adjacent
JSON receipt containing the public Git revision, archive SHA-256, and every
payload hash. It refuses to overwrite a reserved version. Private source, retired
commercial modules, tests, and source maps are excluded. Synthetic archive checks
run with the unit tests; a passing fixture is not an approved production release.
`npm run test:package` additionally exercises the real VSIX packager in a disposable
0.0.0 fixture, including private-source and source-map exclusion sentinels. It
does not install or reserve a release version.
For publishable VSIX requests, follow the [local release commit rules](marketplace-release.md#local-release-commits).
Development and redistribution permissions are governed by [the license](../LICENSE.md).


Verification scope
------------------

Before running checks, name the changed behavior, affected consumers, and what
the selected checks prove. Use the smallest relevant checks during development;
the release requirements below remain separate.

| Change | Development checks |
| --- | --- |
| Non-runtime documentation or agent policy | Local links, whitespace, and instruction consistency; no compilation, browser, or package run |
| Account credit formatting or heading state | Compile TypeScript when changed; focused account-usage, account-menu, or chat-sidebar unit tests; isolated UI integration for changed rendered behavior |
| Usage refresh scheduling | Focused accounts tests for intervals, focus, cache freshness, concurrent reads, and failure backoff; isolated integration for visible-page behavior |
| Shared runtime, persistence, or activation | Unit tests for affected consumers and isolated integration; explain any broader coverage |
| Packaging or installation tools | Relevant package-contract tests and disposable package/install checks for the changed boundary |

For example, `node tools/compile.cjs` followed by
`node --test tests/account-usage.test.cjs tests/chat-sidebar.test.cjs` checks
TypeScript and account-heading behavior without launching a full release run.
Choose test files from the actual diff; this example is not a universal checklist.

Runtime releases still require the unit, public-only, and isolated integration
checks in [Release preparation](marketplace-release.md). A successful
`test:public-only` already includes the complete unit suite, full build, and
disposable production packaging; do not then repeat `npm test`, `npm run build`,
or `test:package` for unchanged inputs. Production packaging and acceptance of
the exact delivery archive remain distinct requirements. Reuse evidence only
when relevant inputs and the execution environment are unchanged, and record
which checks were reused. Stop when required checks pass. Diagnose an unrelated
failure separately; repair it in this task only if it blocks required verification
and the repair is within scope.


See [Architecture](architecture.md) for component responsibilities and
[Verification](verification.md) for current evidence and historical results.
