Free access transition
======================

Decision accepted: 2026-10-30. Target milestone: 2.2.0.
Status: free extension implemented, verified, delivered locally, and published as 2.2.0.

Codex Navigator becomes fully free, including all features and future updates,
without a trial, purchase, activation, licence key, installation limit, or licence
network requests. This supersedes Navigator's earlier commercial policy in
[the historical commercial goal](commercial-access-goal.md). Context Suite's
commercial policy, source boundaries, and acceptance status remain independent.


Scope and preservation
----------------------

- Remove the licensing composition, access gates, UI, timers, and provider code
  from the public application and release payload. Preserve ordinary setup,
  accounts, usage, notifications, hooks, labels, profiles, and project routing.
- Leave earlier local licence records untouched. They cannot block free access;
  do not read or migrate them into new settings or account storage.
- Build, test, and package from the public checkout alone. Retire the independent
  private repository locally while preserving its history, source, notices, and
  evidence. Remote archival and provider changes are separate actions.
- Keep source-available terms. Free use does not grant source reuse, modification,
  or redistribution rights. Preserve earlier licence grants and third-party notices.
- Preserve earlier releases, reserved artifacts, version history, and receipts.
  The free milestone does not rewrite past purchases or historical test results.


Verification and delivery plan
------------------------------

The following acceptance requirements are complete for the local extension release;
actual results and fixture limitations are recorded in [Verification](verification.md):

1. Verify the diff and search active source, commands, setup, docs, and payload
   rules for remaining licensing dependencies or misleading paid/trial wording.
2. Run unit, complete public-only build/test, isolated integration, and disposable
   real-package checks. Confirm old licence records do not block free access and
   no licensing requests occur; preserve regression coverage for account security.
3. Review and commit the public release inputs under the approved commit workflow.
   Record any private retirement commit separately. Package immutable 2.2.0 inputs
   and inspect every archive entry and receipt; exclude retired commercial code.
4. Run exact-archive installed acceptance in an isolated VS Code profile and
   retain fixture limitations. Deliver the verified VSIX and receipt to the
   requested Desktop location and compare hashes.
5. Record actual outcomes, source revision, archive hash, delivery, and limitations
   in [Verification](verification.md). Local delivery does not imply Marketplace
   publication, a Git push, a normal-profile installation, or website deployment.
   The separately authorized website demo update is tracked
   in the website repository.

Native macOS/Linux and Windows ARM64 acceptance remains unverified. Historical
paid tests are evidence about their original releases, not free-release passes.

Publication and retirement follow-through
-----------------------------------------

Marketplace publication was independently verified on 2026-10-30; the downloaded
2.2.0 VSIX exactly matches the verified Desktop artifact. The free website demo
is included in deployed website release 0.7.6. See [Verification](verification.md)
for identities and timing.

The independent private checkout is preserved at local-only
Z:\Archive\Software\Codex Navigator\proprietary, outside the public checkout and its source
and package boundaries. All 166 file hashes matched across the move before Git
pointer repair; both linked worktrees remain usable. The owner chose to leave
existing workspace and shared-instruction path references unchanged, and authorized
reviewed pushes but will archive the private remote later. Browser interaction was stopped
before Polar account inspection, so storefront retirement remains open and no
customer benefits or records were changed.
