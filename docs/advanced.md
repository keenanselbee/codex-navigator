Setup and troubleshooting
=========================

<a id="advanced-use-and-development"></a>
<a id="replacing-repo-companion"></a>

Use Navigator's **...** menu for setup, chat organisation, and
**Extension Settings**. The optional **Show New Chat Button** setting adds **+**
between Search and Accounts. Navigator provides its own sidebar; Codex continues
to manage the conversations.

Find help
---------

- [Setup and troubleshooting](#setup)
- [Organising chats](#organising-chats)
- [Repository dashboard](#repository-dashboard)
- [Activity, notifications and goals](#activity-indicators)
- [Accounts, usage and banked resets](#account-switching)
- [Project instructions](#project-instruction-routing)
- [Free access, platform support, and local data](#free-access)


Setup
-----

Navigator can show saved chats and the repository dashboard as soon as you open it.
Run **Codex Navigator: Set Up Codex Navigator** to choose optional features.
**Quick setup** enables live activity and automatic repository labels together.
It installs the local hooks and adds reporting guidance to your global Codex
instructions. Start a new chat to load that guidance.

### Live activity

1. Choose **Enable and open review terminal**. Navigator installs its local
   collector and four entries in `<CODEX_HOME>/hooks.json`. It backs up changes
   and keeps unrelated hooks. Existing approved hooks can be reused.
2. In the bundled Codex terminal, type `/hooks`. Review the four Navigator
   entries and approve them if you trust them. Changed definitions need review
   again. You can close the terminal after review.
3. Leave setup visible. It checks for approval for up to two minutes.
   **Check Status** restarts the check. **Ready** means Codex reported approval.
   **Event received** means the local collector also recorded a real event.

If setup reports **Update needed**, choose **Update collector and check
approval**. Navigator replaces its local collector and checks whether
Codex needs your approval again.

Prefer the desktop app? Choose **Enable for desktop review**, then look in
**Settings > Hooks** in Codex desktop. Both apps must use the same Codex home.
If the entries are missing, choose **Open review terminal** in Navigator.
Navigator never grants trust, sends a test prompt or requires a chat just to
finish setup.

Choose **Arrange Navigator** for instructions on dragging its heading above
Codex and resizing the divider. VS Code remembers the arrangement.

### Troubleshooting hooks

**Check Status** shows the result and next action. Expand **Diagnostics and
removal** for the last check time and delivery details. Activity checks
preserve unsaved project instruction options.
Hook scans can take up to ten seconds across a multi-repository workspace. If a
check fails, Check Status shows timeout, process, RPC error code, or incomplete
response details. A failed check does not change hook trust; retry Check Status
after a temporary slowdown. Navigator does not include raw RPC error text in
these diagnostics.

| Problem | What to do |
|---|---|
| Node.js unavailable | If Node is not installed, choose Download Node.js in setup and install the LTS version. Otherwise, follow the PATH, permission or timeout guidance. Fully quit and reopen VS Code, then choose Check Status. Node must be available to the extension host, not just another terminal. |
| Hooks missing or changed | Install Navigator hooks, then review their current definitions. |
| Disabled or unverified trust | Choose **Open review terminal** and inspect `/hooks`. Codex policy or configuration may disable hooks. |
| Trusted but no event | Reload, start a new chat turn and inspect the diagnostics path shown in setup. A quiet chat does not invalidate earlier delivery evidence. |
| Activity disagrees with the chat | Check the Codex Navigator output channel for activity and runtime diagnostics. |

Choose **Remove Navigator Hooks** and reload to stop collection. Only Navigator's
definitions are removed; its collector, diagnostics and backups remain local.
Do not delete another tool's hooks to repair Navigator. See
[Codex hook review](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks).


Organising chats
----------------

### Sidebar layout and ordering

Choose **Layout...** from Navigator's **...** menu, or change **Chat Layout** in
Settings. **Auto** (the default) adapts between a compact grid, two-line columns
and a list as you resize the view. **Columns**, **List** and **Compact** keep their
presentation regardless of height; the number of columns still fits the available
width. The choice persists across restarts. The menu saves it in user settings,
or updates an existing workspace override. The accounts panel remains automatic.

Larger fonts affect how much fits. Names stay on one line; enable
**Show Chat Tooltips** for full text on hover. Very small views may need enlarging
before an entry fits. VS Code controls the outer divider and minimum view height.

Chats follow Codex's recent-chat order. Stars, colours and activity do not change
that order; pins preserve selected positions. Moving the pointer over Navigator's
content, or focusing its list with the keyboard, holds the order while indicators
continue to update. Leaving releases the latest order.

Search covers up to 200 cached local, saved VS Code chats, not an exhaustive
archive. Unsaved and remote chats are excluded. Cached entries remain available
when live reads fail. Selecting a chat opens it through Codex; VS Code may ask for
confirmation. Navigator does not reliably track selections made inside Codex.

### Chat visibility and selection

**Recent Chats Only** defaults on and hides chats last used more than 24 hours
ago, except pins, stars and chats explicitly saved in the profile. Unknown dates
remain visible. Turn it off to browse older entries in the cached history.

**Hide Chat** hides an entry in the current profile without deleting its Codex
conversation. **Restore Hidden Chats** in the title menu restores selected entries;
the recency filter still applies.

**Highlight Mode** offers Off, Recently viewed chats (default), or Last viewed chat
only. **Highlight Duration Seconds** sets the fade from 1 to 3600 seconds, with a
three-minute default. Each chat keeps its own timer; revisiting it restarts that
timer. Changes apply without reloading. Highlights mean recently opened through
Navigator, not necessarily the chat currently visible in Codex.

### Chat and repository menus

Right-click a chat, or use Shift+F10/Menu, for its context menu. Actions target that
chat even when a different conversation is visible in Codex.

- **Rename Chat** sets a name only in the current Navigator profile. Search matches
  both names; the Codex title remains in the rename dialog and optional tooltip.
  **Reset Chat Name**, or a blank rename, restores the Codex title.
- **Choose Repository** opens a searchable picker of local Git repositories in
  the workspace, including nested repositories. It preserves custom label text.
- **No repository association** removes a custom label's repository link without
  clearing the label. Label text and repository choice are separate.
- **Chat Colour** changes the shared label colour or only this chat. A chat-specific
  colour wins until reset to **Use label colour**.

Open **Repository Colours** from the **...** menu and select a repository to open
its picker. Click a swatch to preview, then click it again or choose **Apply** to
save. **Cancel** returns without applying; **Back** returns to chats. Repository
Aliases and Repository Colours are also linked from Extension Settings.

### Scope and colours

Enable **Automatic labels** in setup, then start a new Codex chat. Setup installs
reporting guidance in global Codex instructions. It does not enable hooks or
Project instructions. Turning it off retains current labels but stops accepting
new agent reports. Existing chats may retain old guidance, so start a new chat
after changing setup. Hooks report activity, not repository scope.

If removing reporting guidance leaves `AGENTS.override.md` empty, Codex can
start using the underlying `AGENTS.md` again. **Off - guidance remains** means
that Navigator has stopped accepting reports, but the effective file still
asks agents to report. Check the displayed path and choose **Remove Reporting
Guidance** to remove that block separately.

**Turn Off** also works when the global file is damaged. **Off - check
guidance** means reports are off and setup could not verify the file. Check
the marked sections, refresh setup, and remove any remaining reporting guidance.

Auto follows agent reports and explicit user corrections. The agent should check
applicable write restrictions before reporting. **Detect Chat Focus** is a
separate option, off by default. It reads local user messages for short,
unambiguous requests such as "Switch to Sample" or "Focus on Sample and Tools".
Commas and ampersands separate repositories. Use double quotes around an
exact name containing a separator or punctuation, as in
`Switch to "Acme Inc. Research" and Tools`.
A fresh agent report can return the label to a previously reported repository.
Detection skips messages that include other instructions, even a request such as
"Focus on Sample. Review the changes." These rely on agent reports or a manual
label. Leave detection off if you want only those sources to choose a label.

If the reporting instructions or helper files become outdated, choose **Repair
Automatic Labels** in setup, then start a new chat. Keep personal instructions
outside both Navigator sections so they survive repair.

**Keep current labels fixed** holds a chat's scope. **Clear** selects None and
suppresses automatic labels. **Keep Manual Labels Fixed** controls future manual
choices; it does not pin a chat's list position. Multi-repository selections
default to Auto unless this preference was explicitly configured.

Matching custom labels share a colour within the profile, ignoring case and outer
spaces. Renaming a label inherits its existing shared colour. Choosing a shared
colour clears the selected chat's override but preserves other deliberate chat
overrides. Colour sharing does not copy repository associations or routing.

Automatic colours keep repositories distinct and adjust for theme contrast. User
hex colours remain exact; **No colour** disables automatic colour for that item.
New repositories keep existing assignments. Resetting Navigator regenerates
defaults, which can differ after workspace or repository-history changes.

### Pinned chats

Pins preserve a chat's list position, not a screen coordinate; resizing can change
its row and column. Other chats keep their normal order around pinned positions.
Pins stay visible, while hover or keyboard focus reveals available star/pin actions.

Up to 200 pins can retain saved chat names beyond recent history and bypass
**Recent Chats Only**. Search and other filters still apply, and **Hide Chat**
still hides a pin. Unpinning restores ordinary ordering and age filtering.
Pinning cannot restore a conversation deleted in Codex.

### Chat profiles and workspace filtering

Each workspace initially uses Default. Open **Chat Profile** in the **...** menu
to create, copy, select, rename or remove a profile. Each workspace remembers its
selection; a custom profile name appears beside Navigator's title. Windows using
the same profile share organisation changes on refresh.

Profiles organise existing conversations without copying messages or changing
running goals, permissions or instruction routing merely by switching profiles.
New profiles can copy current organisation or start with an empty selection.

**Choose Chats for This Profile** saves an explicit selection. Those chats, stars
and pins remain available beyond the 24-hour filter. **Include All Recent Chats**
restores automatic discovery. Hiding still applies. Removing a profile leaves
Codex conversations intact and returns its other windows to Default on refresh.

**Show Chats Relevant to This Workspace** filters by associated Git repositories,
including nested roots. Unassigned chats remain visible. Custom label text alone
does not establish a repository association. The profile remembers this filter;
use its **Clear** button to remove it.

If older workspace organisation is missing from Default, **Restore Workspace
Organisation** creates a separate profile from its retained snapshot.
Profiles are local to the VS Code user profile and Codex home, not cloud-synced.


Repository dashboard
--------------------

Use the dial beside Search or run **Codex Navigator: Open Dashboard** in a trusted local window. Choose an open Git
repository from the tabs or pin one in **All repos**. Tabs favour recent
chats and keep the selected repository visible. Taking a break does not
expire a pin or delete notes.

Drag a divider to resize **TODO**, adjust the split between **Activity
history** and **Active tasks**, or give **Files** more room. Tab to a
divider and use the arrow keys for fine adjustments. Double-click it or
press Enter to reset that split. Navigator remembers the proportions in
this workspace. Small tabs stack panels and hide dividers where space is
limited. Widen the tab to restore your layout.

- **Activity history** combines recent commits with available chats in the
  active profile. **Active tasks** shows working and waiting chats. Hidden
  chats stay hidden. Activity depends on Navigator's normal activity sources.
- **TODO** saves notes and pasted images locally across profiles and linked
  folders. Click in a note and paste a screenshot, with or without text.
  Select a thumbnail to enlarge it. The copy button beside the text copies
  the text. Each image has its own copy and remove buttons. Use **+** to
  add a note. Removing a note also removes its images.
  Navigator saves pasted images as static PNGs. Each repository can hold
  32 images totalling up to 32 MiB. Each image can be up to 8 MiB, 8192
  pixels per side, and 16,777,216 pixels in total.
  Wait for **Saved** before closing. If another window saves first, copy
  your draft before reloading. Shorten oversized text to resume saving.
- Select **Tracked** for the last commit or **On disk** for the working
  folder, including ignored files. The outline marks the active source.
  Select a segment or legend entry to filter. Select a total to compare
  both sources for the selected category or the whole repository.
- Choose **Calculate on disk** to scan. The refresh icon turns from green
  to red over a week. Hover for the last scan time. Select the icon to
  refresh or cancel. Scans exclude Git metadata and links.
- **Files** starts on **Recent**. Select **All views** or the current view
  name to open the gallery. Use the arrow keys to browse, Enter to select,
  and Escape to close. **Expand Files** fills the editor tab.
- Navigator remembers the tracked view per repository in the workspace.
  On disk offers Folders, Largest, Structure, Treemap, Skyline, and Sunburst.
  Switching sources keeps a compatible view. Returning from On disk restores
  a previously selected Git-only view.

### Exploring files

| View | Use it to |
| --- | --- |
| Recent, Pending, Largest | Find recent commits, work across folders, or the largest files in the selected source. |
| Folders | Open a directory tree. Search expands matching paths. Clearing the search restores your previous branches. |
| Flow | Preview up to three active files under each closed folder. Shared paths and pending changes come first. |
| Compact | Compare the mix of older, recent, and pending files in each folder. |
| Matrix | Compare folders across commits. Select a column heading to see the commits and paths in it. |
| Treemap | See which files and folders account for the most space. |
| Structure | Follow connections between a directory, its folders, and their children. |
| Skyline | Compare bars within each folder. Size uses a logarithmic scale so smaller files stay visible. |
| Sunburst | Explore two levels at a time. Select a segment or a name beside the chart. |

**Size** and **Count** control the bars and the weight of Treemap, Skyline,
and Sunburst. Select **Activity** to weight a tracked chart by commits.
Activity counts commits touching a path in the selected range. A commit
counts once per folder even if several files changed. Choose a folder to
look inside, use the path above the chart to go back, or open a group of
small items to see the rest. **Overlaps** shows paths changed in more
than one work folder. Check the changes before assuming a conflict.

Disk scans keep up to 10,000 of the largest paths in memory, with a total
limit of 1,048,576 path characters. **Largest** lists individual files.
Other disk views group remaining files by top-level folder and extension.
After switching repositories or reopening the panel, refresh saved totals
to search individual paths. Select the disk total, then **Explore on disk**
to browse a folder directly. This lists up to 300 entries and marks partial
scans after 25,000 entries or six seconds.

Select a tracked file to see its history, copy its relative path, or add a TODO.
You can open an available file in the selected checkout. **Compare with
HEAD** compares a locally edited tracked file with its last committed
version. If Git cannot load an overview, chats and notes stay available.
Use **Refresh dashboard** to retry.

The clock opens **Activity timeline**. Start with the latest 12 commits
or request 30 commits or 7, 30, or 90 days. Day ranges show at most 120
commits. Matrix groups longer ranges into 12 columns with the newest on
the right. Play or step through activity on the current file tree.
Pending changes disappear during playback. **Now** restores them.
The timeline leaves your checkout untouched.

### Working in parallel

Use **Parallel work** in setup to show **Start separate work** when another
chat is active. This optional suggestion needs live activity. Turning it off
keeps file overlap checks and work folder warnings available.

**Enable reservations** is a separate opt-in under **Parallel work**. It
adds guidance to your global Codex instructions and installs a helper that
requires Node.js with built-in SQLite. Start new local VS Code chats after
setup. You can leave labels, live activity, and project routing off.

- Before editing, a participating chat reserves the Git checkout for that
  turn. Read-only tasks skip the check. A second chat should pause at a
  busy folder. You can wait for the first chat to finish or use the dashboard.
- **Prepare separate folder** proposes a local branch and sibling folder
  from the last commit. Review and confirm, then start a new chat there.
  VS Code's worktree copy and link settings may still apply. To name the
  branch or include pending edits yourself, use **Start separate work**.
- If a linked worktree moves, its reservation stays with it. Stop the original
  chat and its tools, review the reservation at the new location, and start
  a fresh turn there. Navigator does not move chats automatically.
- After an interruption, open **Work folders** and choose **Review reservation**.
  If a reserved folder was removed, open the same repository from a remaining
  checkout and look for **Missing work folder**. If another checkout has taken
  its place, look for **Work folder path reused**. Clearing that entry releases
  only the previous checkout's reservation. Confirm the original chat and its
  tools have stopped first. Files and branches stay untouched. Reservations
  have no timeout. **Remove guidance** leaves existing reservations available
  for review.
- If an older reservation blocks new work after an upgrade, let the original
  chat release it or review it in **Work folders** once its tools have stopped.

This relies on chats following instructions and sharing the same local Codex
home. Editors, scripts, older chats, and other machines can still change files.
Check pending work and the branch again before committing. A reservation
cannot move a chat, change permissions, or approve a Git action.

**Active tasks** shows a branch only when the runtime reports an active chat
at a known work folder root. **Folder unverified** means Navigator cannot
confirm that match. A repository label alone cannot establish where edits
are happening. Two chats reporting the same folder trigger a warning even
when another folder is unused. Chats can still edit outside their reported
folders, so check pending paths before combining changes.

**Work folders** lists Git worktrees. **Pending** includes local changes
and each linked branch's changes since it diverged from the original
checkout. Navigator also flags paths committed in the original checkout
since that point if the linked folder changed them too. Review those files
before combining work. A shared path alone cannot tell you who edited it or whether
the edits conflict. Navigator inspects up to 12 folders and flags incomplete
checks. Unsaved editor changes are outside Git.

For a second independent task, choose **Work folders** and **Start separate
work** when available. Review the proposed sibling folder, local branch, and
starting commit. When you have edits, **Last commit** starts clean.
**Current working state** also copies saved edits, staging, deletions, and
new files that Git reports as untracked. Both options leave the original
folder and chat in place. The copies are independent. Later changes stay
in the folder where you make them.

Save open editors first and check that untracked files are safe to copy.
Navigator limits copies to 64 MiB of changed file contents and supports
regular files only. Resolve conflicts or use the last commit for unsupported
changes. VS Code's separate worktree copy and symlink settings can include
ignored files or share directories. If copying stops after folder creation,
inspect the new folder before using it.

Start a new chat in the new folder. Verify its working directory, branch,
instructions, and permissions before editing. **Add to workspace**, when
offered, changes the saved workspace only after confirmation. It can extend
workspace-based instruction routing. Folder creation leaves existing chats
in place. Review and integrate one branch at a time. Navigator leaves merges,
pushes, and folder removal to you.

<a id="activity-indicator-prototype"></a>
<a id="activity-indicators"></a>

Activity, notifications and goals
--------------------------------

Activity indicators distinguish working, waiting for input and unknown states.
Navigator combines hooks with available local runtime and transcript evidence.
Stale or unfamiliar evidence becomes unknown. Tool exit codes and response text
alone do not establish a completed task. A blue ready dot marks a completed turn
since the chat was opened through Navigator; native Codex navigation is not
tracked reliably.

On a local Windows computer, open **Extension Settings** and search for
**Keep Awake While Working** (`codexNavigator.keepAwakeWhileWorking`). Choose
**Plugged In Only** for external power or **Always** to include battery power.
The setting defaults to **Off** on each machine. Set up activity hooks first.

**Keep Awake Target** (`codexNavigator.keepAwakeTarget`) controls what stays
awake. **Computer and Screen** preserves the original behavior. Choose
**Computer Only** to let the display turn off on its normal schedule while
Codex continues working. For example, with **Plugged In Only** and **Computer
Only**, the screen can turn off after five minutes and a plugged-in laptop can
continue working past its one-hour idle sleep timeout. Locking Windows keeps
the session open. Signing out closes the session.

With either option enabled, Navigator monitors local VS Code chats even when
the sidebar is hidden or VS Code is minimized. Normal idle timeouts resume
when no monitored chat is working, including when all are waiting for input.
A pending question can coexist with ongoing work. Detection depends on fresh
activity signals and can take a few seconds. Windows PowerShell must be available.
Your power plan, manual sleep, lid settings, and screen lock stay unchanged.

A question mark identifies a detected unanswered question. Its ring spins while
Codex continues working and stops when Codex is waiting for your answer. Answering
one question leaves the others visible; opening the chat does not clear them.
Approval waits retain their separate yellow dot. The indicator works independently
of sound and desktop-notification settings.

Async question tracking is best effort: Navigator matches accepted structured
requests to individual replies. Codex's local skip/dismiss action is not available
to Navigator. If a question disappears from Codex after reopening VS Code, or its
indicator remains after dismissal, right-click the chat and choose **Clear Question
Indicator**. This action appears only for detected async questions. It clears the
chat's currently tracked async requests and their queued alerts, remembering those
requests across restarts and windows in the same local VS Code profile and Codex
home. It does not answer or cancel questions in Codex. New questions still appear;
blocking answer requests and approval indicators are unaffected.

Finishing a response leaves optional questions visible. Starting another task
in the chat or interrupting the current task retires its optional indicators
and queued alerts. Other windows share those retirements and individual
answers. Hiding a badge never grants approval or answers a question.

Async indicators expire after 15 minutes. Ordinary progress does not
extend this limit. Missing transcript
history can also hide an unresolved question. Fresh live blocking-input status
does not have this async expiry. Questions written only in chat text are not
detected.

An active goal shows a spinner even between turns. Pausing the goal removes that
spinner only when the chat is not otherwise working. Goal controls use the runtime
owning the chat; if unavailable, Navigator opens the chat for native control.
Viewing goal status makes no AI calls. Resuming a goal can continue work and model
usage. Activity collection discards prompt and response text.

### Sounds and desktop notifications

Extension Settings provides four independent rules:

| Setting | Default |
|---|---|
| Response Finished Sound | Always |
| Question Sound | Always |
| Response Finished Notification | Only when VS Code is unfocused |
| Question Notification | Always |

Each rule offers Off, Always, Only when VS Code is focused, or Only when VS Code
is unfocused. Focus means any local Navigator window in the same VS Code profile,
not an individual chat. Desktop notifications include the chat name.

Question alerts cover blocking input, approvals and accepted async prompts.
Async prompts may alert while work continues. Detected answers cancel pending
question alerts across windows; notifications already shown remain in OS history.
Questions written only in response text produce a completion alert, not a separate
question alert. Very short requests between refreshes can be missed. Hidden views
do not add background polling, and reopening does not replay historical alerts.

Use **Codex Navigator: Test Notification** to preview sound and desktop delivery
regardless of the rules. **Notification Volume** controls sounds and previews
from 0 to 100%, defaulting to 50%. Zero mutes sound without disabling desktop
messages. Changes apply to subsequent alerts; system volume stays unchanged.

On Windows, clicking a chat notification targets the VS Code window that sent it.
Keep that window open: old notifications may fail or open elsewhere after it closes.
VS Code may ask for confirmation. Preview notifications have no chat action, and
click-to-chat is Windows-only.

Sound uses the locally installed Codex sound when available, then a system sound
or the bundled Balafon sound. Its [licence](notification-sound-license.txt) ships
with Navigator. OS notification permissions, quiet modes and output volume still
apply. Linux needs a notification service and `notify-send`; sound needs the
appropriate `paplay`/`aplay` or `canberra-gtk-play` helper. Windows needs VS Code's
Start menu app identity. Failures appear in the Codex Navigator output channel
and do not interrupt chats. See [platform support](#platform-support) for testing limits.


<a id="account-switching"></a>

Accounts, usage and banked resets
--------------------------------

### Switching accounts

Enable **Account Switching** in setup. The account icon opens saved sign-ins,
showing email or custom label, plan and last known usage. Compatible credentials
are remembered in VS Code SecretStorage; there is no password or token-import form.

Click an account to switch and reload this window. **Add Account** opens Codex's
browser sign-in and switches after completion. You can also sign in normally in
Codex and let Navigator remember the credentials. Right-click a saved account to
change its label, use a banked reset, sign in again or forget it. Clear a custom
label to show the email; **Back** returns to chats.

Switching affects other Codex windows and terminals sharing the same Codex home.
Finish work in those windows first. They may need reloading. The first
switch explains this. Later switches ask for confirmation when work is
active or Navigator lacks a fresh activity report, including when live
activity is off.
Navigator cannot observe all shared clients or independently verify the IDE's
active account. Check Codex settings if its displayed account differs.

Usable saved sign-ins switch without a browser. **Sign In Again** reconnects an
expired sign-in; **Copy Email** supplies the expected address for the browser.
A matching login completes the switch automatically. Cancelling or choosing the
wrong account keeps the current sign-in. A failed reload offers **Retry Reload**
and recovery when the previous account is available. Navigator never automatically
restores credentials after a sign-out.

Turning off account switching keeps saved accounts. **Forget All** deletes them
and turns remembering off without signing Codex out. Adding and switching accounts
require a trusted native local workspace.

### Usage and plans

The account's second line shows last known quota. Hover for full identity, usage
windows, reset times, banked-reset count and a single `Credits: 1,250` line.
Credit balances display whole numbers, with the fractional part omitted.
A single usage ring sits immediately to the right of Accounts, with normal
toolbar spacing. It shows the selected account's five-hour allowance, or weekly
allowance for a weekly-only plan. An exhausted weekly allowance overrides a
healthy five-hour reading. Green means above 25% remaining, amber means 11-25%,
and red means 1-10%. Click the ring to toggle inline details before the toolbar:
`5h 75% · Week 60% · 1,250 credits`. Weekly-only plans omit the five-hour field;
credits stay last. Details are hidden by default, remember the choice across
restarts, and update with each usage refresh. Clicking again hides them without
opening a dialog. The native action tooltip reads "Toggle usage details".
Turn off **Usage Icon Colours** (`codexNavigator.usageIconColours`) in Settings
to use a neutral grey ring at every allowance level. Colours are enabled by
default. The change applies immediately and preserves the ring fill and details toggle.
Positive fractions show
at least 1%. At exhaustion, available credits replace the ring with a neutral
credits icon; without credits, an empty ring remains (red when colours are enabled). A neutral dotted ring
means usage is unavailable or its reset time has passed. These are cached values,
not a guarantee of the next request's admission. Profile and filter labels remain
before any expanded usage text. Accounts and its usage indicator are hidden when disabled.
The tooltip shows "Updated ... ago" for cached usage. Credit balances are last known values from
the same usage refresh; unlimited, unavailable balances and no credits are
distinguished. Ordinary-credit expiry is omitted because the current Codex
protocol does not supply it. Available banked-reset expiry
details use local time and may be incomplete. A passed cached date does not prove
that quota replenished or automatically reduce the banked-reset count.

**Refresh usage** retries account checks. While VS Code is focused, the selected
account refreshes every minute. Other saved accounts refresh every five minutes
in the background and every minute while Accounts is visible.
Opening Accounts shows cached values immediately and refreshes values
at least a minute old. Returning focus to VS Code also checks for stale usage.
Closing Accounts cancels unfinished reads and returns to the background schedule;
leaving VS Code pauses checks. Failed reads back off across windows, up to fifteen
minutes for cached usage. Missing usage retries from ten seconds up to five
minutes for the selected account or while Accounts is visible. Other accounts
wait at least five minutes between background retries.
Missing data means unavailable, not zero. Expired sign-ins, older
Codex runtimes or managed policies can prevent usage reads while switching remains
usable. These checks do not refresh credentials or change the active sign-in.

Plans use Codex's reported tier names, including Pro 100, Pro 200 and Pro 500.
These are not usage multipliers or localized price quotes. Unknown plan codes
display directly, and cached details can lag subscription changes. Check Codex or
ChatGPT billing for the current subscription.

### Banked resets

Choose **Use banked reset** from an account's menu to review available resets and
local expiry dates. Check the account email and workspace before confirming.
The earliest-expiring valid reset is marked **Will be used** when eligible, or
**Next to expire** otherwise.

Navigator requires **less than 10% remaining in either the five-hour or weekly
window**. Exactly 10% is unavailable. Dates remain visible while the action reads
**Reset unavailable**; **Refresh usage** checks again. Missing, failed or stale
usage cannot authorize a new reset. Eligibility is checked again before spending,
and OpenAI may still decline the request under its own rules.

A full reset refreshes both limits and moves the weekly reset date. Confirming
uses that exact credit without switching accounts or reloading. A changed credit
list requires another review. **Back** or **Cancel** returns without spending.
No resets are consumed automatically.

If the outcome is uncertain, refresh the confirmation and choose **Retry previous
reset**. This reuses the original credit and request, including after restarting
VS Code. It can resolve the attempt after quota replenishes or the credit
disappears from the available list; it never selects another credit.

A confirmed success stays visible if the usage refresh fails. Refresh usage to
update the limits and clear that warning. If sign-in or service errors persist,
reconnect the account or check Codex.

### Account credential storage

Account switching requires file-backed ChatGPT credentials in a trusted native
local workspace. Enable failures remain visible in setup; resolve the reported
reason, then try again. Disabling switching stops background credential capture.

Codex's file backend stores its active sign-in in `auth.json`; Navigator's saved
copies use SecretStorage. An existing file alone does not establish the active
backend. Keyring, auto, ephemeral and custom authentication endpoints are unsupported;
managed policies may also prevent adding accounts. Remote environments are outside
the [supported platform scope](#platform-support).

If you choose file-backed credentials, configure them through Codex and sign in
there before retrying setup. This is optional for Navigator's chat features.
Navigator never changes the backend automatically. Do not copy tokens manually
or bypass managed authentication policies.


Project instruction routing
---------------------------

Enable **Project instructions** in setup using project files alone or an optional
shared file. Workspace folders are followed automatically; Advanced options allow
custom scopes and extra instruction filenames. Conflicting scopes report an error.

**Save Project Instructions** installs helpers under `<CODEX_HOME>/codex-navigator`
and updates only its marked block in global `AGENTS.md`, with a backup. It does
not edit shared or project instruction files. Automatic labels have their own
setup; enable them separately if wanted.

After an extension update, setup reports **Needs repair** if its installed
routing helpers or managed guidance are outdated. Choose **Save Project
Instructions** to refresh them, then start a new chat if the guidance changed.
Disabling routing saves the disabled state.

Explicit task focus takes precedence over chat labels. Routing discovers shared,
project and nested instructions in order, but does not change working directories
or permissions or prove the agent read them. Disabled routing leaves ordinary
Codex instruction discovery in place. If an enabled helper fails, its generated
`fallback.md` describes the saved rules.

For **Configuration conflict**, reconcile the overlapping workspace settings
before retrying. A disabled or unmatched scope uses ordinary project instructions.
Navigator never uses recovery to override an explicit decision. If setup reports
ambiguous markers, check both labelled sections in the global file for missing,
duplicate, or overlapping start and end comments. Setup also refuses
unrecognised sections. Check the heading, scope, and helper command before
saving again.
Keep each marker on its own line at the left margin. Put examples in fenced
code blocks or blockquotes. Setup refuses copied sections inside HTML examples
and multiline code spans. Close open examples before adding guidance.

### Organising instructions

- Keep personal preferences outside Navigator's marked sections in your
  global instructions. Put conventions shared by selected projects in the
  optional shared file.
- Keep build commands, test requirements, and local exceptions in the
  repository's `AGENTS.md`. Add more specific guidance near the affected files.
  Within a directory, the first nonempty match wins in this order -
  `AGENTS.override.md`, `AGENTS.md`, then your extra filenames.
- Name the intended repositories when switching projects. The agent checks each
  Git root separately and supplies target paths for nested guidance. Reading
  shared instructions does not add the shared file's repository to the task.

Routing adds local discovery and relevant instruction text without extra AI calls.
It complements Codex's built-in discovery and cannot guarantee agent adherence.


Free access, platform support, and local data
--------------------------------------------

<a id="licence-and-transfer"></a>

### Free access

All Navigator features are free, with no trial, purchase, licence key, activation,
or installation transfer. Navigator makes no licensing network requests. Earlier
licensing records are left untouched and cannot block the free release. Codex
accounts and subscriptions remain subject to OpenAI's terms. Context Suite is a
separate product whose terms are unchanged.

<a id="verification-and-release"></a>

### Platform support

Windows x64 is natively tested. macOS/Linux on x64 and ARM64 are best effort;
Windows ARM64 is also unverified. Use local desktop VS Code 1.137 or newer, the
matching Codex extension and Node.js on PATH. Remote SSH, WSL, containers and
browser VS Code are unsupported.

Navigator uses Codex's bundled runtime for the current OS and architecture.
If setup reports it missing or non-executable, update or reinstall Codex.
On macOS/Linux, Node must be visible when VS Code starts from the desktop; fully
quit and reopen VS Code after fixing PATH. Review hooks again if their command changes.

Saved accounts depend on VS Code SecretStorage. For keychain/keyring errors,
see [VS Code's troubleshooting](https://code.visualstudio.com/docs/configure/settings-sync#_troubleshooting-keychain-issues).
Secure storage is required for saved accounts, not for ordinary Navigator access.

The universal VSIX is installable across desktop platforms, but native runtime
and saved-account secure-storage acceptance remain pending on macOS/Linux.

### Settings and storage

Open **Extension Settings** for the Chat list, Notifications, Labels and colours,
Project instructions, and Advanced groups. Enable Automatic labels and Project
instructions through setup so their required guidance is installed.

Chat names, labels, stars, pins, colours and profile selections are saved locally
under VS Code's extension storage, separated by Codex home. Helper reports,
routing configuration, diagnostics and backups live under
`<CODEX_HOME>/codex-navigator`. Custom repository colours use VS Code settings.
For stored data and network behavior, see [Privacy](../PRIVACY.md).

<a id="build-and-checks"></a>

For implementation and testing, see the
[developer guide](https://github.com/keenanselbee/codex-navigator/blob/main/docs/development.md)
and [architecture](https://github.com/keenanselbee/codex-navigator/blob/main/docs/architecture.md).
Packaging and publication are covered in
[Release preparation](https://github.com/keenanselbee/codex-navigator/blob/main/docs/marketplace-release.md).
