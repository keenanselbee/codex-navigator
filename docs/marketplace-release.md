Release preparation
===================

Product: Codex Navigator 2.3.3 (Repository Dashboard and Optional Live Activity)
Extension identity: keenanselbee.codex-navigator
License: proprietary, with selected source available for inspection; see [licence terms](../LICENSE.md).

This page describes the current release procedure. Package hashes, build revisions,
owner acceptance and earlier test results belong in [Verification](verification.md).
Build commands and the retired private boundary are in [Development](development.md).


Local release commits
---------------------

When the user requests a publishable Navigator VSIX, review the diff, show
the proposed files and commit messages, and run the required checks.
Proceed with these local commits on the current branch without asking again.

1. Before packaging, commit only the reviewed release inputs. Include the
   version, lockfile, changelog, release documentation, and any changes the
   user specifically requested for this release.
2. After verifying delivery, commit the result in `docs/verification.md`
   separately. Record the build commit that produced the VSIX.

Skip empty commits. Preserve unrelated work and stop if it prevents a clean
build, a check fails, or the reviewed inputs change unexpectedly. Respect
explicit limits on commits.

Treat a plain Desktop build request as a local test build. For test builds
and copies of existing packages, skip commits, pushes, and the push question.


Prepare and verify
------------------

1. Finish the intended changes and review the diff. Keep unrelated working files
   out of the release and preserve the independent private repository boundary.
2. Set the next unused version in package.json and both lockfile root fields.
   Update the changelog and current release documentation. A changed packaged
   file requires a new version, including documentation or demonstration assets.
3. Check documentation links, setup wording, support limits, privacy and licensing.
   README links must use full URLs because packaging disables relative-link
   rewriting. Confirm GitHub-hosted listing images are available before upload.
   The packaged PNG icon must be between 128 and 1024 pixels per side; packaging
   checks these dimensions before creating the archive.
4. Run checks appropriate to the changes. Runtime changes require the relevant
   unit, public-only, and isolated VS Code integration checks. For documentation-only
   releases, validate links, whitespace and release metadata, then compare runtime
   payload hashes with the last verified archive. Reuse prior runtime evidence
   only when those files are unchanged.
   Use [Development verification scope](development.md#verification-scope) to
   select focused checks while iterating. A successful public-only run includes
   the unit suite, full build, and disposable production packaging; count that
   evidence once rather than rerunning its component checks for unchanged inputs.
   Explain any broader run by the affected contract or release requirement.
5. Follow [Local release commits](#local-release-commits) and verify the
   public checkout is clean before packaging. Keep private source and any
   private retirement commits separate.

Windows x64 is natively tested. macOS/Linux and Windows ARM64 limitations remain
as documented in [customer help](advanced.md#platform-support). Synthetic hooks
and credentials do not prove authenticated account adoption or native platform
acceptance. Record owner-confirmed acceptance separately; do not describe old pending checks as newly executed.


Package and deliver
-------------------

Run `npm run package` from clean release inputs. It builds the production extension,
requires no private checkout or licensing configuration and checks every archive
entry against its allowlisted payload. Private source, tests, source maps, retired
commercial modules, and obsolete modules must not ship. The universal VSIX and paired JSON receipt are written to dist/.

Keep the archive immutable. The receipt records the public repository revision, the
archive SHA-256 and payload hashes. Never overwrite a reserved version or remove
receipts to bypass the version guard. Local test packaging is separate from this
production workflow and is not a publishable release substitute.

When preparing a verified delivery, run isolated installation/reinstallation
acceptance against the exact archive, using the existing installed-package helper.
Record its result in [Verification](verification.md), including fixture limitations.
Do not install into the normal VS Code profile without a separate request.
Copy the VSIX and receipt to the requested delivery location and compare hashes.
Evidence-only documentation updates excluded from the VSIX may follow packaging;
they must preserve the original build revision and payload.


Owner publication
-----------------

After verifying a publishable Desktop delivery and completing the local
release commits, ask once whether to push them to GitHub. Include the
branch, upstream and outgoing commit count. Flag any unrelated commits.
Skip the question if there is nothing to push or the user already
requested a push (including `then DCP`) or declined one.

Keep commits local until the user approves the push. Follow the shared
push checks and verify the outgoing commits match the approved scope.
Normal-profile installation and Marketplace upload each require a separate
request. Before upload, confirm that required public documentation and
hosted assets are available at their public URLs.

Upload the exact verified VSIX through the Visual Studio Marketplace publisher
management page for keenanselbee. Keep its receipt locally; it is not an upload
artifact. After publication, verify Marketplace installation and inspect the
listing, free onboarding, and support links before announcing the release.
See the [official publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).

Earlier releases, artifact hashes and original licence grants remain unchanged.
Navigator is now free, with all features available without a trial, purchase,
activation, or licence validation. Existing purchase history is not rewritten.
Context Suite remains independent. See [Free access transition](free-access-goal.md).
