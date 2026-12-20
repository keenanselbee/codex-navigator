Architecture
============

Codex Navigator is a local desktop VS Code extension. Windows x64 is tested;
macOS/Linux and ARM64 support are best effort pending native verification.
Its own webview renders
chat cards, a colour picker, stars, lifecycle indicators and goal controls.
VS Code owns the view container, native context menus, keyboard focus and theme
tokens. Chat and repository elements carry validated context data; contributed
menu commands receive the clicked identity. Dynamic repository choices use a
searchable picker. Accounts replace Navigator's main content with a compact
neutral grid, using the chat layout sizing rules. An account-only context menu
offers label and management actions. Messages contain metadata and validated
action IDs, never credentials. Chat context menus remain native.
No code is injected into Codex, and no Codex or VS Code bundle is modified.

The focused extension host checks selected-account usage every minute and other
saved usage every five minutes, even when Accounts is closed. The native view
title action shows a single usage ring after Accounts. The five-hour window takes
priority over a weekly-only fallback; an exhausted weekly window overrides it.
Only actual exhaustion switches to the neutral credits icon. Missing or expired
windows remain unknown. Native title actions have fixed labels and asset paths:
one of 101 coloured or 101 neutral percentage actions, a credits action, or an unknown action is selected
by context. They share one toolbar position and stay out of the command palette.
Theme-specific SVGs are generated during build; the credits shape matches the
installed Codex credits-light-16 symbol. Clicking any state toggles inline details
from the selected account, never from the action's older state. The preference is
off by default and saved in extension global state as usageDetails.visible.v1.
The native view description places profile/filter labels first, then five-hour
and weekly allowance when present, with whole credits last. Account refreshes
update visible text; expired windows and missing credits remain unavailable.
All indicator states use the fixed action label "Toggle usage details" and open
no dialog. The application-scoped usageIconColours setting defaults to true;
configuration refresh selects the matching neutral action when disabled, without
changing quota selection, ring fill, or summary text. Existing usage scheduling is unchanged.
The visible page requests one-minute freshness for all saved accounts, including
on open; returning window focus also requests one-minute freshness. The host's
ten-second scheduler and page requests share sequential checks under the account
lease. Freshness and retry reservations are checked atomically in the shared
catalog after acquiring that lease, preventing duplicate reads across windows.
Failures with cached quota back off from one minute up to fifteen minutes;
missing quota backs off from ten seconds to five minutes. Background retries
for other accounts wait at least five minutes. Success clears backoff, and manual
refresh bypasses it with a shared fifteen-second cooldown. Unfocused hosts do not poll.
Closing Accounts cancels unfinished reads and returns to the background schedule.
Usage tooltips show the age of the last successful snapshot.
An isolated ephemeral helper receives only the access token and workspace ID;
it cannot rotate a refresh token or replace the active auth file. Switching or
closing the page cancels optional reads. The home-scoped catalog retains only
validated plan, quota windows, reset count and observation time. Unknown fields
stay unavailable, and a past reset timestamp is not proof of replenished quota.

Banked-reset confirmation reads the complete available-credit list from the
fixed ChatGPT backend endpoint. account-resets.ts bounds and validates this
response, sorts unexpired credits by expiry, and redeems only the host-owned
selected ID. accounts.ts binds the preview to account generation and a random
confirmation/request ID, rechecks eligibility under the shared account lease,
and refreshes usage after success. The preview and every new redemption read fresh
core usage through the isolated helper. A five-hour or weekly window must have
strictly less than 10% remaining. The host rejects missing usage, snapshots at
least five minutes old and windows whose reset time has passed; the webview
receives eligibility and sanitized usage along with dates. A refresh action
reopens the preview without spending a credit. Before POST, the host persists the
exact credit, expiry, request ID and pending status in a separate reset_attempts
table. Restart recovery reuses that record for an explicit retry, even when fresh
quota is no longer eligible or the available list omits the original credit.
It never substitutes a new credit and is not retried automatically. Confirmed
success is preserved across local cache, journal or follow-up read failures.
Used records can reconcile without another POST; confirmed outcomes remove the
journal, while uncertain records remain until resolved or the account is forgotten.
Credit IDs and server descriptions never enter the webview or usage cache.
The active sign-in stays unchanged.

Custom action/Cancel groups share action-order.js, using the webview's client
platform for matching DOM and tab order. This remains correct for remote hosts:
Windows places the action first; macOS/Linux place Cancel first. Native VS Code
dialogs retain VS Code's own ordering.

Identity and state
------------------

The extension identity is `keenanselbee.codex-navigator`; commands/settings use
`codexNavigator`. Global helper data uses `<CODEX_HOME>/codex-navigator` and its
own global instruction marker. There is no old identity or patch migration.
Existing project URLs may retain their repository slug until the hosting project
is renamed; a display-name change does not silently change a remote repository.

Custom-label colours use trimmed, case-insensitive text keys in the selected chat profile.
Legacy explicit colours seed the shared palette deterministically; conflicting
chat overrides remain explicit. Label edits inherit the destination colour, and
colour edits offer shared-label or chat-only scope. Label colour sharing never
changes repository associations or routing.

Saved chat IDs are validated UUIDs from local metadata. Sidebar actions carry
that exact ID, independent of native Codex selection. Existing editor chat URIs
can identify saved tabs through VS Code's API; generic launchers are never used
as persistent chat identities. Labels never mutate titles, cwd or permissions.

Repository scope uses exact Git roots, including nested repositories. Explicit
user task focus wins; unrelated editor files and SCM selection do not infer scope.
Saved modes are Auto, Pinned and None. An in-flight automatic read cannot overwrite
a newer manual choice. Agent reports are scoped to verified local main-agent
identity. Each explicit report refreshes the timestamp, even for the same
roots. A newer inferred switch can have changed the label since that report.
Reports contain roots, IDs, and timestamps. Message text stays out of reports.

Metadata reader
---------------

`platform.ts` selects Codex's bundled runtime for the host OS and architecture:
`windows`, `macos` or `linux`, with `x86_64` or `aarch64`. Unsupported hosts do
not fall back to another architecture or a global CLI. Hook setup checks that
the runtime exists and, on Unix, is executable. POSIX helper commands quote
literal paths; Windows retains its existing command format. Hook installation
and trust verification share the same command builder. Path identity folds case
only on Windows, so distinct case-sensitive Unix repositories stay distinct.

`ChatGoals` owns a bounded local `codex app-server --stdio` metadata connection.
It initializes the protocol and reads thread recency, visible goals and setup's
hook definitions/trust. It does not load/resume threads or perform goal writes.
Requests time out; failed reads return unavailable and use bounded retry delays.
`ChatRecency` preserves server order, ties and last known order across outages.
Its bounded shared snapshot also saves titles and recency times for up to 200
chats. Startup publishes this cache merged with the local index before querying
live metadata, scope reports or activity. The cache stores no messages, goals or
activity indicators. A successful native response replaces it, including an empty
list, so known archived chats are not revived. Failed refreshes keep visible chats
actionable. Setup choices remain responsive while metadata is pending.

`RuntimeActivity` can attach to the existing runtime for status and user-triggered
goal changes. Writes require a loaded thread owned by that runtime and a matching
fresh goal snapshot. Only status changes; objective and budget remain unchanged.
Failure opens the chat rather than starting an independent execution runtime.

Activity setup
--------------

`configureActivityHooks` installs a standalone collector and merges only its four
command definitions. It uses an absolute helper/home path, preserves other entries,
backs up changed hooks.json and rejects malformed configuration or concurrent drift.
It never writes hook trust. Codex owns trust for exact definitions.

`hookSetupStatus` distinguishes installed bytes/configuration, Node availability,
Codex enabled/trusted status in each workspace folder, and actual collector events
since installation. Unknown schemas, errors and missing data do not become
trusted. Warnings remain visible in setup diagnostics; exact enabled/trusted
Navigator definitions determine trust independently of unrelated warnings. A local lifecycle event proves delivery, not successful task execution.
Actions labelled to open the review terminal start or reuse it when needed.
The desktop alternative only shows directions. The user runs
`/hooks`. Polling stays local and never submits prompts or continues a turn.

The collector writes per-chat records under an exclusive short lock, atomically
replacing bounded JSON. On Windows, a busy destination gets up to three retries
within the hook timeout. It ignores invalid/stale IDs and delayed other-turn events.
Diagnostics rotate at a bounded size and exclude message contents. Status collection
fails open and must never interrupt the user's turn.

The collector maps UserPromptSubmit to working, matching Stop/Interrupt to idle,
and SessionEnd to unknown, returning empty JSON without model context or a
continuation. Codex gives each invocation a one-second timeout. Transcript reads
are bounded to 1 MiB; larger updates reset uncertain activity rather than carrying
work across unread records. Explicit reasoning, tool and compaction item events
can recover working status without an earlier turn-context record. Completed or
interrupted turns and pending input are not revived by later same-turn items.

Rotated transcripts retain the conversation ID before the optional rollout ID
suffix. The reader chooses the newest filename timestamp, verifies session identity,
and refreshes cached paths on file creation or removal, or after 30 seconds.
Concurrent readers share the scan. One-shot helpers retain only the requested
chat's newest path. A search beyond 200,000 entries reports an error because
an incomplete search could select an obsolete transcript. The shared index
waits 30 seconds before retrying, even if a file watcher reports a change.
During that wait the dashboard keeps the current profile's last visible chats
and marks their activity as unknown. One-shot helpers still verify each
request independently. Activity refresh is independent of optional
repository-focus detection.

Keep Awake While Working is machine-scoped and opt-in for local Windows hosts.
The monitor seeds up to 200 recent IDs, then samples changed, working, and
waiting chats every five seconds using the existing watchers, VS Code session
metadata, runtime status, and cached transcript reader. It runs independently of
view visibility and alert delivery. Only working chats renew a hidden Windows
PowerShell child's execution state request. Both targets use ES_SYSTEM_REQUIRED.
The default Computer and Screen target also requests ES_DISPLAY_REQUIRED.
Changing the target updates the same thread's flags without restarting the
monitor or losing tracked chats. That thread checks AC power every
two seconds in plugged-in mode. Closing stdin or missing renewals for 20 seconds
releases the request. No power plan settings are written.


Chat layout and notifications
-----------------------------

The recency reader uses persisted VS Code threads from `thread/list` with
`sortKey: recency_at`, descending, across bounded pages. Opening a saved chat uses
`vscode://openai.chatgpt/local/<chat-id>`, an existing handler rather than a stable
public API guarantee. Pin snapshots are stored under `pinnedChats.v1`.

The `chatLayout` setting defaults to Auto; the Layout picker also exposes fixed
Columns, List and Compact presentations. Fixed modes bypass height selection but
retain width, font scaling and row fitting. Returning to Auto discards forced-mode
hysteresis and saved threshold state. Settings changes update the webview even
when its rows and dimensions are unchanged. Account layouts remain automatic.

In Auto at default text size, heights below 180px use compact layout, 180-339px use columns,
and 340px or more use a list. A 12px boundary buffer prevents resize flicker; larger
fonts scale the thresholds. Complete rows fit the rendered frame and share spare
height up to 1.5 times their natural height. Sparse lists can retain blank space.

Notifications use the existing approximately five-second visible-view refresh.
Startup establishes a quiet baseline; shared-profile windows coordinate delivery
and cancel pending questions after structured replies. Output diagnostics record
changed activity for up to 200 chats, with thread/turn IDs, statuses and observation
times. Runtime failures use short classifications and numeric codes, excluding
raw stderr, paths and conversation contents.

Async questions use the originating turn ID when available. The transcript
reducer retains up to 32 requests of 32 questions each, plus 1,024 indexed reply
identities. A matching accepted acknowledgement exposes a request; individual
structured replies resolve only their own indices. Notification answer keys
include that index; old request-only keys do not count as full answers. Sidebar
and alert logic share the same pending-question calculation. An absolute
15-minute lifetime starts at the call timestamp and is never renewed by polling
or ordinary work. Completion keeps questions visible. A new task start or
matching abort retires the old requests. The shared dismissal table suppresses
replays across windows without manufacturing replies. Sidebar counts also
check stored answers by request and item. Codex's skip action is unavailable to the
observer; this is bounded best-effort detection, not a pending-question API.
Reload replays only the bounded transcript tail, and unread gaps discard state.
Per-file reads are serialized so notification checks cannot overwrite a newer
sidebar cache with older evidence. Queued delivery rechecks question evidence
and shared indexed answers before showing each channel. Diagnostics retain only
counts, identities, status and times.

Reply records require string question, answer and indexed identity fields;
question and answer contents are discarded. Notification persistence reuses one
prepared insert and remembers immutable reply snapshots for at most 200 chats
per window. Snapshots are remembered only after their transaction commits;
failures and deferred future replies remain retryable. Refresh writes join the
observation transaction, while pre-delivery writes own a short transaction.
Reset and disposal clear this cache. Delivery always checks the shared database,
so an answer committed by another window still cancels a queued alert.

Native delivery uses Windows notification APIs through PowerShell, macOS
`osascript`, or Linux `notify-send`. Audio prefers the installed Codex
`codex-notification.wav`, then the system sound, then bundled Balafon. Playback
uses Windows SoundPlayer, macOS `afplay`, or Linux `paplay`/`aplay`; Linux theme
sounds use `canberra-gtk-play`. Windows and the ALSA fallback may create an
attenuated temporary WAV, removed after playback. Native macOS/Linux acceptance
remains outstanding.

Setup webview
-------------

The setup page offers optional live activity, automatic labels, parallel work
suggestions, folder reservations, account switching, and project instructions. Quick setup combines
only the first two. Saved chats and the dashboard are available independently
of hook setup. The sidebar skips hook checks when activity is off. Otherwise it
uses the last available status without waiting for a new check. Successful checks
are cached for up to 60 seconds and other results for 15 seconds. A transient
failure must last 30 seconds before the sidebar displays a notice. Navigator checks
all local workspace folders in batches of up to 100. An incomplete batch
prevents a workspace-wide confirmation.

Visible setup watches for pending approval every five seconds for up to two
minutes. An explicit status check restarts the window. Only Codex grants trust.
Activation does not show an invitation toast.
Automatic labels have a separate managed global instruction block and an
application-level preference. Turning reports off saves the preference before
attempting to remove guidance. A file error cannot block that setting change.
Existing assignments, explicit corrections, and focus detection remain independent.

Optional message detection accepts only short requests made up entirely of
focus statements. It checks all text parts together and skips mixed requests.
An exact alias takes priority over a shortened name or typo match. Ties are
unresolved. Personal commands belong in user instructions.

The setup page uses a restrictive
CSP, nonce-protected bundled scripts, VS Code theme variables and text rendering.
Message actions are allowlisted; mutations require a trusted local workspace.
Routing saves check revision, configuration drift and global instruction drift.
Activity status refreshes preserve unsaved routing drafts. Installation and removal
require explicit setup actions. A short SQLite transaction in
`codex-navigator/setup.sqlite` serializes Navigator installers sharing a Codex
home. Each installer checks the preview again after taking the lock. It
installs and verifies dependencies before the helpers that use them, then
checks all files again before releasing the lock. External editors do not
share this lock.

Folder reservations use a third managed block. The helper verifies a local
VS Code session, the working directory, and the exact Git root. Within a shared
Git directory, SQLite enforces one reservation per chat, original folder path,
and Git administrative directory. A linked worktree keeps its administrative
directory across moves. The dashboard can locate the reservation at the new
path, but the chat must stop when either identity changes. Older path-only
reservations block new claims in that repository until released or reviewed.
Verification and release also require the token issued for that turn.
The dashboard uses the token hash to match the reviewed reservation after
confirmation. If a checkout is missing from the 12 inspected folders, the
dashboard checks identities in the remaining registered worktrees without
running Git status in each one. It distinguishes a move from a missing
checkout or a path reused by a different checkout. Clearing a missing
checkout's reservation requires a surviving checkout of the same repository.
After confirmation Navigator checks again that the original is still absent
and that any replacement is the same one the user reviewed.
No timer or activity signal can take over a reservation.
Worktree preparation uses the existing confirmed
Git action. Existing conversations keep their working directories.

Setup and readiness use the same standalone markers for all three features.
They ignore inline text, quoted markers, and examples inside backtick or tilde
fences. A marked section must also match a known heading, scope, structure,
and helper invocation. Setup refuses markers inside multiline code spans,
HTML comments, or raw examples such as `<pre>` and `<textarea>`. Unknown or
ambiguous sections block edits. Reporting
guidance occupies complete lines so removal needs no record of earlier spacing.
If the file lacks a final newline, setup inserts reporting guidance before the
first line, after any byte order mark. Removal leaves surrounding whitespace
intact for legacy blocks.

When a cleared override exposes another reporting block, setup identifies
the effective file and requires a separate removal action. Readiness checks
compare each feature's own guidance and helper files. Setup
keeps the first backup, preserves surrounding text, and checks the effective
file and resolved link target again before publishing. Each changed file is
replaced from a sibling temporary file, with global instructions last. An
interruption can leave a mix of helper versions. Refresh setup and explicitly
repair the affected features.

Routing
-------

The publisher records bounded local workspace profiles and current known scopes.
Helpers resolve explicit roots before labels, merge applicable shared/project and
nested instructions in order, and reject conflicts. Overrides and fallback filenames
retain their precedence. Disabling routing is explicit and durable. The generated
fallback is for a missing or inoperable helper. A configuration error,
a conflict, a disabled scope, or an unmatched target cannot trigger recovery.
Route each known Git root separately. Repeat `--file` for newly relevant
directories and reuse unchanged reads within the same task.

Instruction settings publish separately from chat refresh. Setup waits for that
publication before reporting success, including disablement.
Readiness compares installed helper bytes and managed guidance with the current
extension. Setup and the resolver share bounded live-window discovery and use the
same live profiles for saved-record filtering and policy selection. Readiness
reports live conflicts and unavailable selected shared files; it is a point-in-time
check, not a guarantee against subsequent window changes.
Saved invalid records retain a complete valid scope list when available;
targeted reads skip them only when their workspace identity and scopes establish
non-overlap, including any applicable live-window scope. Unknown identity, invalid
JSON, unknown scopes and overlapping damage remain errors.

Routing is a consistency aid over native Codex discovery, not enforcement or proof
that an agent read instructions. Explicit discussion-only focus reports are allowed;
explicit no-write restrictions remain authoritative.

Packaging and free access
-------------------------

The public checkout builds the complete free extension. There is no licensing
service, access gate, trial, activation screen, licence timer, or Polar transport
in the free application. Existing licensing records are left untouched. Account
SecretStorage, Codex authentication, and optional account network actions remain
independent of Navigator access.

The independent private repository at `proprietary/` is retired historical
material. It is neither a build input nor runtime payload. Public-only checks
must build and test the complete application without it. See the
[free access goal](free-access-goal.md) for transition scope and verification.

The VSIX includes compiled extension modules, owned media, the standalone collector
and current docs. Patch installers, injected bridge assets and compatibility code
are removed. Tests and scratch artifacts are excluded. Reserved release packages
are immutable. Source availability grants inspection; other rights follow the
[license](../LICENSE.md). Earlier MIT grants are not revoked.


Chat profile persistence
------------------------

`ChatProfiles` stores bounded JSON records in SQLite under globalStorageUri,
partitioned by normalized Codex home. BEGIN IMMEDIATE transactions serialize
writers. Map updates apply only differences from the caller's last snapshot,
preserving unrelated edits/deletions in another window. Host refresh reconciles
live maps while retaining pending local edits. Workspace state stores only the
selected profile ID for this feature; profiles may be shared across windows.

Migration retains each original workspace snapshot, imports disjoint entries to
Default and leaves conflicts recoverable as a separate profile. Old global
organisation is imported only once. Original VS Code records remain untouched.
Custom profiles can store explicit chat selections with identity/title snapshots;
no transcript bodies or live goal state are stored. Default includes bounded
recent history unless the user explicitly chooses a selection.

Profile switching invalidates in-flight scope/row reads and rejects stale webview
profile actions. Switching is deferred while an interactive Navigator action is
open. Routing uses a separate shared scope snapshot: merely hydrating another
profile establishes a comparison baseline, not a new routing instruction.
Explicit scope changes and later automatic reports can still update routing.
The workspace filter uses associated exact roots and includes unassigned chats.

Account storage and runtime boundary
------------------------------------

accounts.ts owns opt-in capture, account-page actions, admission, reload and
selected-credential reconciliation. account-store.ts stores home-scoped metadata in SQLite
and versioned credential bundles in VS Code SecretStorage. Transactions protect
consent epochs, generations, exclusions and a bounded shared switch lease.
account-runtime.ts uses a private Codex stdio helper for effective config and
isolated login, plus bounded file reads and atomic replacement with drift checks.
It does not attach to or claim to verify the IDE's private chat runtime.
The setup webview receives only status and saved-account count, never credentials.
The Accounts page receives bounded non-secret identity, plan and usage metadata.
Plan codes survive independently of quota availability; display labels live in
the account page and unknown codes receive an explicit fallback. Optional native
usage reads never refresh credentials or replace the live sign-in.
