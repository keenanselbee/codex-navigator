Release Notes
=============

2.3.7
-----

- Ask for confirmation before an account switch reloads VS Code if the
  last chat activity refresh failed.
- Cancel disk scans when the dashboard switches between linked work
  folders in the same repository.
- Sort recent files and folder dates correctly across time zones.

2.3.6
-----

- Open the dashboard beside Search to review active tasks, commits,
  work folders, and TODO notes with screenshots.
- Explore 11 tracked file views and six disk views. Compare the last
  commit with local files, including ignored dependencies and builds.
- Switch repositories during a scan without leaving the new tab showing
  a scan that was cancelled in the previous tab.

2.3.5
-----

- Select Tracked or On disk to explore that source in Files. Choose a
  layout from the view gallery or switch with the quick tabs.
- Use Size or Count for both storage bars and charts. On tracked charts,
  choose Activity to see which paths changed most often.
- Refresh the disk scan beside On disk. Hover over the icon for the scan
  time. Large scans group smaller files to keep the dashboard responsive.

2.3.4
-----

- Explore repository files in 11 views. Navigator remembers your choice
  for each repository, and you can expand Files to fill the editor tab.
- Play through commit activity on the current file tree. Filter for
  pending changes or paths shared by multiple work folders.
- Inspect folder sizes on disk, open files, compare local edits with HEAD,
  and add a path to a TODO from the file details.

2.3.3
-----

- Open the **Repository Dashboard** beside Search to see active chats,
  recent commits, and file sizes. Keep local TODO notes for each repository.
- Spot overlapping work and create a separate work folder after confirming
  the branch and location. Existing chats and edits stay where they are.
- Browse saved chats without enabling live activity. Quick setup now guides
  you through hook approval and shows when Codex has granted access.
- Ask before reloading for an account switch when activity is unknown.
- Retry saving activity updates when Windows briefly locks a file.

2.3.2
-----

- Add **Keep Awake Target** on Windows. Choose **Computer Only** to let the
  screen turn off while Codex works. **Computer and Screen** keeps the existing
  behavior. Keep Awake While Working remains off by default.

2.3.1
-----

- Add **Keep Awake While Working** for local Windows sessions. Choose **Plugged
  In Only** or **Always** to prevent display timeout and automatic sleep while
  Codex works, even with the sidebar hidden. The setting defaults to **Off**.

2.3.0
-----

- Add Usage Icon Colours in Settings. Turn it off for a neutral grey allowance
  ring without changing its fill or click-to-toggle details. The preference
  applies immediately and defaults to the existing coloured display.

2.2.9
-----

- Enlarge the usage ring centre diamond while preserving the outer ring, colours,
  and toolbar spacing.

2.2.8
-----

- Enlarge usage rings and credits to match the neighboring Accounts icon.

2.2.7
-----

- Dim the dark-theme credits icon to blend with the neighboring toolbar icons.

2.2.6
-----

- Make the usage ring toggle inline allowance and credit text before the title
  toolbar, replacing the click popup. Details start hidden and remember the
  choice across restarts.
- Show five-hour allowance when present, then weekly allowance, with whole-number
  credits last. Refresh visible text with the existing usage checks.

2.2.5
-----

- Replace heading usage text with a single coloured ring immediately after
  Accounts, using native toolbar spacing and theme-specific icons.
- Show five-hour allowance when available, otherwise weekly allowance. Respect
  a weekly hard stop, and switch to neutral credits only at actual exhaustion.
- Show green above 25%, amber at 11-25%, red at 1-10%, and a neutral unknown state
  for unavailable or expired quota. Click for quota, whole credits, and check time.

2.2.4
-----

- Show the selected account's remaining usage beside the Navigator heading,
  switching to available credits when the displayed remaining quota reaches 0%.
- Display credit balances as whole numbers, omitting the fractional part.
- Refresh the selected account every minute while VS Code is focused. Other
  saved accounts retain five-minute background checks and one-minute checks
  while Accounts is visible.

2.2.3
-----

- Refresh saved account usage every five minutes while VS Code is focused and
  every minute while Accounts is visible. Show cached values immediately and
  refresh stale usage when opening Accounts or returning to VS Code.
- Share retry delays across windows, back off after failed checks, and show
  "Updated ... ago" in each account tooltip. Preserve last known usage on failure.

2.2.2
-----

- Show available Codex credits on one account-tooltip line, separately from banked
  resets. Preserve unlimited and unavailable states; omit ordinary-credit expiry
  because the native protocol does not supply it.
- Remove the tooltip's Checked line while retaining cache freshness internally.

2.2.1
-----

- Allow up to ten seconds for hook status scans across multiple repositories,
  reducing activity warnings caused by the previous two-second limit.
- Show hook-check failure details in Setup while keeping unverified trust closed.
  Other metadata requests retain their existing timeout.

2.2.0
-----

- Make all Navigator features free, with no trial, purchase or activation. Existing
  organisation and saved accounts remain available, including after an old trial
  expires. Remove licensing commands and network requests.
- Build and package the complete extension from the public checkout alone. The
  former private licensing repository is retained only as historical material.

2.1.3
-----

- Add Clear Question Indicator to the chat menu when async questions are shown.
  Cleared requests stay hidden across restarts and windows, including queued
  alerts; new questions and blocking answer/approval requests are unaffected.

2.1.2
-----

- Guide missing Node.js setup with an official download button, restart
  instructions and a status check before installing activity hooks.

2.1.1
-----

- Refresh the Navigator and Marketplace icons with the new compass artwork.

2.1.0
-----

- Use the existing 300-pixel icon to meet Marketplace upload limits and reject
  oversized icons during packaging. This patch rollover has no breaking changes.

2.0.9
-----

- Link directly to the interactive Codex Navigator demo from the README.

2.0.8
-----

- Check live workspace routing in Setup so conflicting windows and invalid edits
  report Needs attention instead of a misleading Ready status.
- Choose Save Project Instructions after updating to refresh installed helpers.

2.0.7
-----

- Persist disabled project instruction routing even after licence expiry.
- Keep clearly unrelated invalid routing profiles from blocking healthy projects;
  unknown or overlapping invalid records still report errors.
- Detect outdated or changed instruction helpers in setup. Choose Save Project
  Instructions after updating to refresh installed helpers.

2.0.6
-----

- Choose Auto, Columns, List or Compact from Navigator's Layout menu. Fixed
  styles keep their presentation as the panel height changes while fitting
  columns to the available width. The choice persists across restarts.

2.0.5
-----

- Shorten the feature list into six clear summaries of accounts, chats,
  organisation, profiles, activity and notifications.

2.0.4
-----

- Require complete structured replies before clearing unanswered questions.
- Avoid repeated database writes for unchanged answers while preserving retries
  after failed transactions and cancellation across windows.

2.0.3
-----

- Overlay a stationary question mark on the activity ring for detected unanswered
  questions. Keep the ring moving during work and stop it while waiting for an
  answer, including chats with active goals.
- Track multiple async requests and individual replies so partial answers leave
  remaining questions visible and eligible for alerts. Opening a chat does not
  clear its questions.
- Bound async indicators to 15 minutes from the request. Codex's local dismissal
  is not observable; missing history or expiry can hide unresolved questions.
  Blocking waits use fresh runtime status when available.

2.0.2
-----

- Reorganise customer help around setup, chats, activity, accounts, instructions
  and licensing. Remove obsolete migration notes and repeated explanations,
  retain existing help links, and move implementation detail to the architecture guide.

2.0.1
-----

- Clear the post-reset usage warning once that account's quota refresh succeeds,
  while keeping the reset success message. Refreshes for other accounts or plan
  metadata alone do not dismiss the warning.

2.0.0
-----

- Keep banked resets and expiry dates visible while requiring less than 10%
  remaining in either the five-hour or weekly window to use one. Refresh usage
  in the confirmation and recheck it before redemption; unavailable usage cannot
  authorize a reset. Show a disabled Reset unavailable action until eligible.
- Clarify when OpenAI declines a reset because no usage window is eligible.
- Explain that a reset affects both limits and moves the weekly reset date;
  distinguish accounts sharing an email in the confirmation.
- Retain uncertain reset attempts across restarts and retry only the same credit.
  Preserve confirmed success when local storage or the usage refresh fails.
- Update Pro labels to Pro 100, Pro 200 and Pro 500 using reported plan codes.
- Version rollover from 1.9.9; no configuration migration is required.

1.9.9
-----

- Clarify that banked resets and expiry dates can be tracked, and resets used,
  directly from the accounts UI.

1.9.8
-----

- Keep banked-reset dates readable in short panels: move the account into the
  header, use compact two-line reset cards, and remove the extra expiry/count
  labels. Keep confirmation buttons visible and preserve platform button order.

1.9.7
-----

- Add Use banked reset to the account menu. Review available expiry dates in a
  compact confirmation, then use the earliest-expiring valid reset and refresh
  usage. Guard stale confirmations, duplicate requests and uncertain outcomes.
- Follow VS Code's action/Cancel order throughout account and colour editors:
  action first on Windows, Cancel first on macOS/Linux, including keyboard order.

1.9.6
-----

- Suppress pending question notifications and sounds once Navigator detects your
  answer, including replies observed in another window or before the next refresh.
  Keep completion alerts separate and leave already displayed notifications alone.

1.9.5
-----

- Keep the working indicator visible when Codex appends fresh activity to a chat
  file whose modification time has not caught up. Preserve a valid working hook
  when the transcript status is inconclusive, while still respecting explicit
  interruptions and expiring abandoned activity.

1.9.4
-----

- Add Notification Volume (0 to 100%, default 50%) for completion, question and
  approval sounds, including Test Notification. Zero mutes sounds while keeping
  desktop messages enabled, without changing system volume.

1.9.3
-----

- Open the relevant saved Codex chat when a Windows notification is clicked,
  using VS Code's external-link routing to return to its originating open window.
- Preserve sound and focus rules without extra background polling. macOS/Linux
  notifications and chat-free previews retain their existing behaviour.

1.9.2
-----

- Add independent sound and desktop notification rules for finished responses
  and questions/approvals, each supporting Off, Always, focused or unfocused.
- Default sounds and question notifications to Always; show completion desktop
  notifications only while VS Code is unfocused. Migrate explicit old preferences
  without changing their behaviour.
- Preserve cross-window deduplication and skip suppressed events without adding
  background polling. Refresh notification help and the extension listing.

1.9.1
-----

- Notify when Codex opens an asynchronous question prompt, including prompts
  that remain open while Codex continues working. Keep the working indicator
  accurate and prevent repeated alerts for the same question across windows.

1.9.0
-----

- Add sounds and desktop notifications for new completed responses and requests
  for input or approval, using Navigator's existing visible-view refresh.
- Keep alerts quiet while a Navigator-enabled VS Code window has focus, prevent
  duplicates across windows and skip historical events when opening the view.
- Prefer locally installed Codex notification audio, then a native platform
  sound, with Scoba Sounds' Balafon notification as the bundled fallback.
- Add separate sound and desktop notification settings and a Test Notification
  command. Native macOS/Linux delivery remains unverified.

1.8.9
-----

- Fix Open Hook Review exiting immediately with the bundled Codex runtime by
  starting it without the standalone CLI background server.

1.8.8
-----

- Show the earliest reported banked-reset expiry beside its count in account
  tooltips. Show local time within three days, omit missing expiry details and
  mark passed cached dates without changing the reported count.

1.8.7
-----

- Apply the Windows WSL preference only on Windows when checking account access.
- Keep account setup failures visible with storage guidance and an explicit retry.
- Explain Node.js PATH, permission and timeout failures consistently in setup.
- Remove obsolete account test-build and confirmation wording. macOS/Linux
  support remains best effort pending native verification.

1.8.6
-----

- Use the chats-and-accounts tagline in the original italic style and remove
  its repetition from the opening paragraph. Includes the documentation cleanup from 1.8.5.

1.8.5
-----

- Clarify account credential storage and usage retries in privacy and help.
- Add help navigation, separate development instructions and consolidate release
  evidence. Update the listing tagline to include accounts.

1.8.4
-----

- Fix the Marketplace account-support link to open the GitHub documentation.

1.8.3
-----

- Update the extension demonstration GIF to the latest supplied recording.

1.8.2
-----

- Refresh the extension demonstration GIF with the latest recording.

1.8.1
-----

- Give account text descenders extra clipping space without moving the text
  or changing tile sizes.
- Replace the extension demonstration GIF with the updated recording.

1.8.0
-----

- Make chat hover details optional with Show Chat Tooltips, off by default.
- Preserve custom labels when choosing a repository and keep the primary
  repository when adding a custom label. Remove the separate association action.
- Refresh the demonstration GIF, layout image and account setup instructions.
- Present account switching as a release feature without the Preview label.

1.7.9
-----

- Retry missing usage after ten seconds while Accounts is visible, with increasing
  delays up to five minutes after repeated failures. Keep successful usage cached.
- Keep Accounts open when its view becomes ready during a toolbar request.
- Serialize account database initialization and migrations across windows.
- Preserve account-switching status when automatic label settings change.
- Highlight saved accounts and last known usage in the extension listing.
- Show account-specific progress during switching and browser sign-in. Show Copy
  Email only for a known sign-in address and omit unavailable quota-window hover values.

1.7.8
-----

- Place Navigator's native actions menu before the other toolbar icons.
- Hide the New Chat (+) toolbar button by default. Enable Show New Chat Button
  in Navigator settings to restore it.

1.7.7
-----

- Remove the Account management section and its actions from the Accounts page.
- Distinguish Pro 5x (`prolite`), Pro 20x (`pro`) and Plus. Preserve new plan codes
  and display them directly. Retain plan metadata when usage is unavailable and update it
  from remembered sign-ins and successful metadata reads.
- Include the optional account grid, saved sign-in recovery, usage tooltips and
  compaction activity fixes validated in local test versions 1.7.3 through 1.7.6.

1.7.6 (local test candidate)
---------------------------

- Open an Accounts page in Navigator with neutral tiles sized like chats. Click
  an account to switch and reload; the last tile starts Add Account.
- Show email and plan by default, with usage beneath. Right-click to change the
  label; clearing it restores the email. Hover for identity, reset and freshness
  details. Back returns to the chat list.
- Cache best-effort account limits, plan and banked resets. Metadata checks use
  access tokens in an isolated ephemeral helper; they never refresh credentials
  or replace Codex's sign-in. Missing or expired information remains unavailable.

1.7.5 (local test candidate)
---------------------------

- Replace the account selector with a dedicated Navigator menu, inline rename,
  per-account actions, keyboard navigation and account-specific progress/errors.
- Switch and reload without a routine confirmation task. Reconcile selected
  credentials after restart and show recovery only when something fails.
- Continue the requested switch after matching browser reauthentication, with
  the expected email, Copy Email and cancellation available in the menu.
- Capture changed credentials promptly and preserve tokens written during helper
  shutdown. Coordinate removal with switching and retain recovery on unexpected
  sign-in changes. Never restore a signed-out account automatically.
- Explain shared-home reload effects once; prompt again for known active work.
  Private IDE account verification and real-account acceptance remain limited.

1.7.4 (local test candidate)
---------------------------

- Check and refresh saved credentials through Codex in an isolated home before
  replacing the active login or reloading. Invalidated sign-ins offer recovery.
- Preserve rotated tokens even when a later account lookup fails; do not replace
  refreshed credentials with an older live copy of the same account.
- Allow an explicit checked switch to recover from an unconfirmed prior switch,
  and add Sign In Again to saved-account management.
- Show safe, specific account errors instead of hiding every failure behind the
  same generic message. Native diagnostics and credentials remain private.

1.7.3 (local test candidate)
---------------------------

- Add optional account remembering in VS Code SecretStorage and an account
  picker after Search and New Chat, with isolated Add Account, rename and forget.
- Support file-backed native ChatGPT account switching with reload, pending
  manual verification and guarded recovery. Other backends remain unavailable;
  macOS/Linux and real-account IDE adoption still need native acceptance.
- Recover working indicators from explicit compaction, reasoning and command
  lifecycle events, including before the next post-compaction tool call.
- Keep activity across tool output larger than 64 KiB with bounded 1 MiB reads;
  preserve terminal, waiting, replacement and stale-signal safeguards.

1.7.2
-----

- Restore activity indicators for resumed chats whose transcripts have rotated
  into filenames containing an additional rollout ID.
- Follow the newest transcript after rotation and refresh cached paths even when
  optional repository-focus detection is disabled.

1.7.1
-----

- Recover activity from fresh reasoning and tool calls after large context
  compactions, including when older hook signals have expired.
- Let newer stop and interruption hooks clear stale working indicators while
  retaining completed-turn ready dots.
- Keep transcript offsets accurate across partial UTF-8 records and reset
  activity when the transcript file is replaced.
- Add concise activity-transition and runtime-connection diagnostics without
  recording conversation contents.

1.7.0
-----

- Keep chat organisation across workspaces with a shared Default profile and
  optional named profiles. Remember each workspace's choice and retain original
  workspace customisations for recovery when migration finds conflicts.
- Add a workspace relevance filter, explicit saved selections and profile search
  preferences. Favourites and saved selections now survive the recency cutoff.
- Let complete chat rows share spare frame height without changing text sizes
  or the three automatic layouts. Limit expansion for sparse lists.
- Preserve established browsing across workspace hook-check problems, and merge
  independent organisation edits safely between open windows.

1.6.5
-----

- Keep established chats available when hook checks fail. Retry short outages
  quietly and show persistent problems without reopening setup.
- Share custom-label colours across matching labels in a workspace, including
  renamed labels. Keep an explicit option to colour only one chat.

1.6.4
-----

- Let the animated demo and layout comparison fill the extension page's content
  width while preserving their proportions.

1.6.3
-----

- Match the layout comparison image to the animated demo's 700-pixel display width.

1.6.2
-----

- Add a comparison of the automatic column and list layouts to the extension page.
- Replace Original Chat Name in the chat context menu with Reset Chat Name,
  shown only for renamed chats. Reset restores the current Codex title.

1.6.1
-----

- Release the single-line chat names introduced in the 1.6.0 local preview.
  Long names end with an ellipsis in every sidebar layout; hover for the full
  text. Goal and activity controls remain visible alongside the name.

1.6.0 (local preview)
---------------------

- Keep chat names on one line with an ellipsis in every sidebar layout. Hover
  to read the full text.

1.5.9
-----

- Bring together the commercial release and extension-page refinements from the
  local previews below: automatic repository labels and colours, custom chat
  names, favourites, visit highlights, activity indicators and supported goal
  controls in a compact sidebar.
- Include a seven-day local trial and a $5 CAD one-time licence with future
  updates, one transferable active installation and bounded offline access.
- Require installed, enabled and trusted activity hooks. The old patch
  integration is removed; old Repo Companion installations and data are not
  migrated. Existing highlight settings migrate without resetting visit timers.
- Present the updated compass icon, animated demo and multi-repository workflow
  description. Selected source is available for inspection; commercial licensing
  components remain private.
- Keep Windows x64 as the tested platform, with best-effort macOS/Linux support
  and a storage persistence check before trial or activation on those platforms.

1.5.8 (local preview)
---------------------

- Refine the introduction to describe Codex conversations and automatic repository
  labels and colours.

1.5.7 (local preview)
---------------------

- Use the GitHub-hosted small icon on the installed extension page.
- Explain the goal of making development in multi-repository workspaces more
  enjoyable in the introduction.

1.5.6 (local preview)
---------------------

- Refine the extension page with a dedicated small icon, equal-sized header
  text, a shorter highlight caption and no divider beneath the title.
- Clarify that selected source is available for inspection while commercial
  licensing components remain private.

1.5.5 (local preview)
---------------------

- Restyle the extension page with centred branding, a prominent animated demo,
  clearer feature and setup sections, and an OpenAI independence disclaimer.
- Explain automatic organisation and optional customisation, show the recent-chat
  highlight caption, and link to keenanselbee.com.
- Show the demo from its public HTTPS image URL on the extension page.
- Describe trial and purchase terms in present tense.

1.5.4 (local preview)
---------------------

- Move the independent-product disclaimer from setup to below the licence buttons.

1.5.3 (local preview)
---------------------

- Centre the licence screen, shorten the trial button to Try for free, and put
  the future-updates promise on its own line in licence and setup text.

1.5.2 (local preview)
---------------------

- Use the owner-selected compass icon.

- Group settings by task, add links to colour/name pickers and setup, and replace
  the two highlight switches with Highlight Mode. Existing choices migrate at
  their original scope; duration and visit timers are preserved.
- Simplify the extension page around browsing, organisation and activity, with
  clearer setup, trial and platform information. Correct highlight settings and
  label layout descriptions.
- Verify licence storage across editor sessions before macOS/Linux trial or
  activation; explain keyring failures without consuming trial or paid access.
- Retry pending storage verification from the current editor when an old process
  ID is still occupied, avoiding repeated restarts tied to that stale ID.
- Preserve backticks in Unix helper paths inside generated Markdown guidance.

- Add best-effort macOS/Linux x64 and ARM64 runtime discovery, safe Unix helper
  command quoting and case-sensitive path matching. Windows x64 remains the
  natively tested platform; other platforms still need real-device acceptance.
- Package one universal VSIX and allow isolated test hosts on each desktop OS.
- Explain missing or non-executable Codex runtimes in setup.
- Show the independent-product disclaimer below the setup tip.

1.5.1 (release candidate)
------------------------

- Keep repository labels on one line with an ellipsis and full-label hover text,
  so long labels do not increase chat row height.
- Add Navigator-only chat names with original-title lookup, search and reset.
- Keep event delivery verification diagnostic so new or idle chats never block Navigator.
- Require installed, enabled and trusted activity hooks before showing chats. Remove setup bypasses,
  put hooks first in setup, and explain missing or broken setup on return.

- Add explicit seven-day trial admission and a licence screen for the planned $5 CAD one-time release. Gate Navigator actions on access while preserving data, Codex tasks and setup removal.
- Keep commercial policy, Polar validation and protected storage in an independent private checkout. Public contracts, interface code and component tests remain available for inspection.
- Add cross-window storage coordination, daily paid validation, bounded offline grace and explicit recovery without another trial.
- Verify release archives against runtime file hashes and record both repository revisions. Production configuration is supplied; authenticated commerce acceptance remains pending. This candidate is not published or approved for customer distribution.
- Remember the responsive layout across reloads, including near height thresholds. Ignore hidden startup measurements and refit columns to the restored panel width.

1.5.0
-----

- Shorten Clear Labels to Clear in the chat context menu and label behaviour picker.
- Remove the Use Automatic Labels shortcut from the chat context menu; Auto remains under Label Behaviour.


1.4.9
-----

- Wait for Git's initial repository discovery before assigning automatic colours. Use a stable light/dark baseline so startup timing does not change regenerated defaults; saved colours and custom overrides are preserved.


1.4.8
-----

- Open the colour picker directly when clicking a repository in Repository Colours.


1.4.7
-----

- Place the pin directly after the label for pinned, unstarred chats. Reveal the star after it on hover or keyboard focus; starred chats keep the star before the pin.


1.4.6
-----

- Display cached chat titles and ordering, or the local index, before live metadata and activity checks finish. Keep cached chats usable if refresh fails.
- Hide empty star/pin controls after mouse interaction while preserving keyboard access. Match the star hit area to the pin without moving the star glyph.
- Add the welcome-screen tip for moving Navigator above Codex, and stop using obsolete setup flags to hide the welcome.


1.4.5
-----

- Add Highlight Duration Seconds (1–3600, default 180). Changes apply immediately to both highlight modes and keep each chat's original visit time.


1.4.4
-----

- Replace the panel-confined HTML context menu with VS Code's native menu. Choose Repository opens a searchable workspace repository picker; Hide Chat remains last.
- Use native context menus for repository colour actions and remove the Repository Colours instruction line.
- Make a second click on the same swatch apply and close the colour picker. Keep controls next to a consistently spaced palette, and show the chat title in its heading.
- Keep titles on one line with an ellipsis when goal and activity indicators appear together, preserving full text in tooltips.
- Move stars up another pixel. Offer Clear with a neutral preview when a chat has no repository colour to inherit, instead of suggesting an unsaved blue colour.


1.4.3
-----

- Show the activity spinner immediately after an active goal icon, even between chat turns or without activity hooks. A working turn and active goal share one spinner. Paused goals do not animate unless the chat is working.


1.4.2
-----

- Separate Automatic labels from Project instructions with independent setup, managed guidance and an agent-report preference. Turning reports off keeps existing labels.
- Add a first-use setup screen with Continue Without Setup and a dismissible activity reminder. Remove the separate startup invitation.
- Simplify setup into three compact sections with details collapsed and actions matched to activity readiness. Show arrangement instructions only after Arrange Navigator is clicked.


1.4.1
-----

- Add a themed chat context menu listing current workspace repositories directly, with Custom Label and conditional custom-label association.
- Add Repository Colours to the top menu, opening an in-panel repository list with right-click colour editing and return navigation.
- Clarify how setup enables agent repository reporting for automatic labels, independently of activity hooks. Remove the duplicate Set Up Activity Indicators entry from the top menu.


1.4.0
-----

- Add a pin control after the star. Pinned chats retain their list position, bypass the 24-hour filter, and remain available beyond the recent-history window.
- Rename Pin Manual Labels to Keep Manual Labels Fixed and clarify that fixed labels do not pin chat position. Existing fixed labels remain; the renamed preference applies to future choices.


1.3.9
-----

- Add Highlight Recently Viewed Chats (on by default) and Highlight Only Last Viewed Chat (off by default). Apply changes without reloading, preserving fade timers and the hover outline.


1.3.8
-----

- Draw the complete themed hover border above chat contents so bottom separators cannot obscure its lower edge. Keep spacing and fading backgrounds unchanged.


1.3.7
-----

- Tint visited-chat backgrounds with the label colour, preserving independent three-minute fades and a neutral fallback for uncoloured chats.


1.3.6
-----

- Replace the unreliable Move View to Top action with Arrange Navigator and drag instructions.
- Give Check Status a timestamped result and next step; preserve a stable event cutoff when the installation timestamp is missing.
- Simplify hook review instructions to trust all Navigator hooks.


1.3.5
-----

- Brighten visited-chat backgrounds and retain an independent three-minute fade per chat. Revisiting refreshes only that chat; opening another leaves earlier timers running.

1.3.4
-----

- Add Hide Chat and Restore Hidden Chats without modifying Codex conversations.
- Default to chats with interaction recency within 24 hours; keep unknown recency visible and allow the filter to be disabled.
- Fade the last Navigator selection background over three minutes and outline hovered chats.

1.3.3
-----

- Keep compact layouts longer: raise height thresholds to 180px and 340px, retaining font scaling and the 12px transition buffer.
- Add Move View to Top in setup using native Move View Up; custom layouts may need repeated clicks.

1.3.2
-----

- Move label stars up one pixel and add Extension Settings at the end of Navigator's overflow actions.
- Shorten the extension page around the main features and setup, with detailed hook review and troubleshooting linked.
- Update repository, homepage and issue links to keenanselbee/codex-navigator.

1.3.1
-----

- Complete Navigator branding in the fallback colour picker and remaining internal identifiers. Preserve the already packaged 1.3.0 artifact.


1.3.0 - Codex Navigator
----------------------

- Rename the product and extension identity to Codex Navigator (`keenanselbee.codex-navigator`), with new `codexNavigator` commands/settings and `codex-navigator` helper paths.
- Remove Codex patch application, automatic reapplication, injected bridge assets, patch setup and compatibility code. No backward compatibility or data migration is provided.
- Replace patch setup with hook installation, Codex-owned trust review and verification from real lifecycle events. Keep the Navigator sidebar, optional focus detection and project routing.
- Preserve routing drafts during activity checks; explain Node.js, trust and delivery separately. Setup never grants hook trust or submits a test prompt.
- Adopt a source-available license: official releases may be installed and used, and source inspected; reuse, modification and redistribution require Keenan Selbee's written permission. Earlier MIT grants remain unchanged.
- Existing Repo Companion installations are separate and are not uninstalled, restored or upgraded by this release.


1.2.7
-----

- Follow Codex's native recency order, independently of activity, completion and display metadata. Retain the cached order during unavailable reads and across reloads.
- Preserve the whole-content pointer hold while continuing live indicator updates.
- Clarify that agents report explicit repository switches during discussion-only or acknowledgement-only requests, respecting explicit no-write restrictions. Refresh installed guidance through Save Project Instructions.
- Link optional Detect Chat Focus from setup; accept small known cue typos and reject quoted examples, ambiguity and explicit no-write requests. Existing opt-in, Auto, Pin and None choices remain unchanged.


1.2.6
-----

- Keep chat order fixed while the pointer is anywhere inside Companion's content, including blank space and controls. Leaving the chat grid alone no longer releases the hold.
- Continue updating indicators while held; apply the latest order after leaving, respecting keyboard focus.


1.2.5
-----

- Default new repository selections to Auto in multi-repository workspaces when no explicit pinning preference is configured; preserve existing pins and custom labels.
- Assign stable, visually separated automatic repository colours, with theme contrast adjustment and no reshuffling when repositories are added.
- Add Automatic, Custom and No colour repository choices; preserve custom hex values and existing chat overrides/blends.


1.2.4
-----

- Move stars beside the chat/repository label; reveal unstarred outlines on hover or keyboard focus and toggle them inline.
- Remove Companion's star context-menu action; keep filled stars visible and expose outlines for touch input.
- Thin the 10px activity spinner to a 1.5px stroke.


1.2.3
-----

- Align stars, goal controls and activity indicators; reduce the spinner to 10px.
- Add thin theme-aware separators between chat cells without changing their fit.
- Show visible chats' goals with circle pause/play controls, objective tooltips and separate turn activity.
- Route explicit pause/resume through the owning runtime, with native Codex fallback when unavailable. Goal display is verified; authenticated control acceptance remains pending.


1.2.2
-----

- Let all sidebar formats add readable columns as width grows.
- Hide unstarred stars and remove the separate title hover background; use an 11px spinner with a thicker stroke.
- Choose colours inside Companion with presets, extra shades, recent/repository colours, a spectrum, hex input and a preview.
- Add ready dots backed by local completion events; acknowledge them when opening chats through Companion.
- Add bounded transcript fallback for older sessions and experimental read-only runtime status for waiting/error indicators when the owning server is reachable.
- Add bounded hook diagnostics. Runtime connection coverage and native Codex selection tracking remain limited.


1.2.1
--------

- Fit as many complete chats as available space permits, preserving A/B/C layouts and minimum spacing, wrapping titles, and removing the scrollbar and Show more control.
- Order chats left to right by recent recorded activity, with Codex index timestamps as the fallback; defer reordering during pointer/keyboard interaction.
- Move Companion chat actions into VS Code's native right-click menu, also available through Shift+F10/Menu key.
- Keep actions bound to the clicked chat and remove the custom menu confined to the sidebar.
- Remove row ellipsis buttons; append a larger coloured star to each chat name and place the optional spinner after it.
- Add an opt-in activity prototype using Codex hooks, with local status files, stale-signal handling and setup/removal that preserves other hooks. Live authenticated IDE acceptance remains pending.


1.2.0
--------

- Rename the sidebar heading to Companion; retain Codex Repo Companion as the extension name and identity.
- Let view height drive list, two-line and compact layouts, with width-dependent columns and more chats when room permits.
- Move search and New Chat into the native heading, with secondary actions in its menu.
- Preserve keyboard targets across resize, retain search/filter state, and keep row menus within the view.
- Keep chat selection on the existing Codex URI handler; live working status remains pending.


1.1.9
--------

- Add a Companion-owned sidebar showing eight recent local chats, with search, starred filtering and more results on demand.
- Colour label text and stars without colour dots; reuse existing label, scope and colour controls.
- Open saved chats through Codex's existing URI handler, without adding a Codex patch.
- Keep the existing optional display integration and its restoration controls separate from the sidebar prototype.


1.1.8
--------

- Clarify that instruction routing complements Codex's built-in discovery for work across repositories.
- Describe lightweight local helpers without additional AI calls, while retaining instruction-context and agent-compliance limits.


1.1.7
--------

- Starred chats show one coloured star instead of a colour dot and a separate star.
- Unstarred chats retain colour dots; stars without an assigned colour follow the theme.


1.1.6
--------

- Choose chat and repository colours using eight presets, a colour picker or hex input.
- Inherit repository colours automatically, blending multiple repositories equally; manual chat colours take precedence.
- Show colour dots in chat history and headers without changing text colours or native editor tab titles.
- Upgrade the optional display patch while retaining verified originals and restoration.


1.1.5
--------

- Adopt the MIT license and welcome contributions and upstream integration.
- Highlight the optional Codex modification in setup, with restore-before-reporting guidance.
- Clarify that displaying labels and stars uses no AI tokens; instruction routing can add context.


1.1.4
--------

- Resume eligible automatic chat integration repairs when setup closes.
- Report routing readiness accurately after saving project instructions, with details when attention is needed.


1.1.3
--------

- Keep automatic patching off after restoring Codex, including when its files are already original.
- Show the explanation when an automatic patch needs attention.
- Check shared instructions selected by more specific project scopes before reporting Ready.
- Correct the privacy heading so Git's conflict-marker check accepts it.


1.1.2
-----

- Prepare the Marketplace identity `keenanselbee.codex-repo-companion` and add an icon.
- Make update searches follow the installed extension's identity.
- Require VS Code 1.137 or later on Windows x64, matching the verified integration.
- Protect existing release packages from accidental overwriting.

The earlier `local-tools` builds have a separate identity and saved chat state.
See [switching from a local build](docs/advanced.md#replacing-repo-companion)
before installing this build alongside one.


1.1.1
-----

- Shorten the extension page and move technical help to a separate guide.
- Add free-use licensing, privacy details and support links.
- Repair development dependency metadata and prepare Windows x64 packaging.


1.1.0
-----

- Reapply supported Codex integrations automatically after updates for existing users.
- Add quiet, version-specific failure reminders and an update check.
- Check project instruction routing separately from the chat integration.


1.0.9
-----

- Improve interrupted patch recovery and show Codex compatibility changes.
- Preserve setup choices when settings change elsewhere.

Earlier local versions and their verification records are retained in
[development history](docs/verification.md).
