Privacy
-------

Codex Navigator processes chats locally without telemetry, advertising or a
Navigator account. It does not send chats, repository contents or instruction
files to a Navigator service. Navigator is free and makes no trial, activation,
or licence-validation requests. Optional Codex account actions can contact OpenAI
as described below.

The sidebar reads local Codex chat IDs, titles and recency metadata. Ordered IDs
are cached in extension storage. Goal objectives, status and usage are read for
visible chats and remain in memory. Merely displaying these details submits no
prompts or additional AI calls. Explicitly resuming a goal can continue Codex work
and normal model usage.

Optional Detect Chat Focus reads bounded local user messages to recognize clear
repository switches. It is off by default. Raw message contents are not persisted
by the detector or sent to a classifier.

Optional activity hooks receive input that can contain prompt/response text. The
collector discards text and saves only identifiers, lifecycle status and times.
Bounded diagnostics contain event names, chat IDs, outcomes and timestamps.
The local output channel also records activity transitions for up to 200 chats
per refresh, including turn IDs, source statuses and observation times. Runtime
connection diagnostics contain short classifications and error codes, not raw
stderr or conversation contents.
Activity detection can also read bounded local transcript lifecycle/tool records
and query an existing local runtime. It does not answer approvals or store messages.

Keep Awake While Working is off by default. When enabled on Windows, Navigator
checks local activity in the background even with its view hidden. A local
PowerShell process receives only the power mode and target, checks external power
when required, and temporarily requests that Windows keep the computer awake.
The Computer and Screen target also requests that the display stay on.

Sound and desktop alerts use the visible Navigator view's existing refresh.
A local SQLite file in extension storage shares window process IDs, focus flags,
event identifiers and timestamps
to apply your focus preferences and suppress duplicate alerts. To cancel answered
question alerts, it also stores question call IDs and reply timestamps for up to
seven days, without storing question or answer text. Structured reply records are
read during refresh and checked again before queued async-question delivery.
Automatic and manual indicator cleanup stores request IDs and timestamps
separately for up to seven days, scoped to the chat and Codex home. These local
records suppress replayed indicators and queued alerts without storing question
text or sending an answer to Codex.
Event records expire after seven days.
Desktop notifications pass the chat name and a generic completion/input message
to your operating system, which may display them on the lock screen or keep them
in notification history. Windows notifications also carry a local activation link
containing the chat ID and VS Code window routing so a click can open the chat.
No conversation messages are included. Navigator reads
known local Codex installation directories to find its notification sound without
changing the app. Windows playback and the Linux ALSA fallback may create a
volume-adjusted temporary WAV copy, removed after playback. If the Codex sound is
unavailable, Navigator tries a system sound and its bundled Balafon fallback.
Native playback and notifications launch short-lived local helpers.

Hook setup copies the collector, merges its entries into hooks.json and backs up
changed JSON. It preserves unrelated hooks. Verification reads exact hook metadata,
Codex's trust state and recent collector diagnostics. Actions labelled to open
the review terminal start or reuse the bundled Codex CLI when approval is
pending. Desktop review leaves the terminal closed. You grant trust in Codex.
Navigator never submits a test prompt.

Custom chat names, labels, stars, chat colours, modes, readiness acknowledgements and setup choices
are stored locally in VS Code extension storage. Chat profiles, original workspace
migration snapshots and removed-profile recovery snapshots use a transactional
SQLite database separated by Codex home. The selected profile remains in workspace
state. A shared startup cache retains up to 200 chat IDs,
titles, ordering and recency timestamps; it contains no messages
or live activity/goal status. Automatic repository colours retain
normalized Git paths in the local profile. Custom repository colours are stored
in user settings and may sync through VS Code Settings Sync if enabled.

The dashboard stores TODO text and pasted images in the local chat profile
database, shared across profiles and worktrees for the same Git directory.
Images stay outside the repository. Navigator uses the images you paste into
a note and writes to the clipboard when you select a copy button. Keep secrets
out of notes and screenshots. Repository pins, the selected tab, dashboard panel sizes, and
optional disk summaries use local workspace storage. A disk scan reads names and sizes, including
ignored files. It caches totals grouped by top-level folder and extension,
including a category for recognised extensionless files. The dashboard
also keeps a limited list of the largest file paths and sizes in memory
for the selected checkout. It does not save that list in workspace storage.
With live activity enabled, Navigator matches active chat directories from the
local runtime to known Git work folders in memory. It does not store a history
of those matches. Parallel work suggestions use the same data.
The dashboard reads local Git history and worktree status. It sends no project
data to an AI service. Creating a worktree writes a local branch and folder
only after confirmation. Choosing Current working state also reads saved
changes and non-ignored untracked files into memory and copies them to the
new folder. Check for sensitive untracked files first. VS Code worktree copy
and link settings may apply.

Optional folder reservations add separate guidance to global Codex instructions.
The helper verifies local VS Code session metadata and the requested Git root.
It stores hashes of the Git directory, checkout, chat ID, and turn token with
a start time in `<CODEX_HOME>/codex-navigator/work-reservations.sqlite`.
The dashboard matches these records to available chat titles in memory.
Reservations remain until released by the chat or cleared after review.
Removing the guidance leaves existing reservations in place.

Routing helpers save repository paths and scoped rules under
`<CODEX_HOME>/codex-navigator`. Routing setup adds its marked section to global
Codex instructions and backs up the original. Automatic labels independently add
a separate reporting section; turning them off removes only that section and
stops applying agent reports. Shared/project rules are read, not changed. Diagnostic output may contain paths and identifiers, never chat text.

The extension does not modify Codex or VS Code application files and does not
import data from Repo Companion. Optional setup changes Codex hook and instruction
configuration; optional account switching replaces its local credential file
as described below. Codex operates under OpenAI's terms and privacy practices. VS Code
handles downloads and update checks; opening external project links visits the
hosting service under its own policies.

Before uninstalling, finish editing, review outstanding reservations, remove
reservation guidance, turn off Automatic labels, remove Navigator hooks in
setup, and reload Codex. To remove
routing, turn it off, then remove Navigator's marked global instruction section
and local helper directory when no sessions rely on them. Uninstalling does not
erase these files, backups, saved settings or diagnostics automatically. Do not
remove another tool's instruction section or hooks. See [advanced help](docs/advanced.md).


Earlier licensing data
----------------------

Earlier paid releases stored trial and licence records locally and contacted
Polar for activation and validation. The free release does not read, migrate,
refresh, or delete those records and makes no Polar requests. Existing local
records may remain in VS Code storage after upgrading or uninstalling; settings
resets and uninstallation are not secure-storage erasure requests. Earlier
transactions remain subject to the provider's privacy practices. Saved Codex
accounts continue to use SecretStorage independently, as described below.


Account data
------------

Optional account switching is off by default. Enabling it reads the local Codex
credential file and stores reusable access, refresh and identity tokens in VS
Code SecretStorage, including a temporary recovery copy during a pending switch.
Passwords are not collected. A home-scoped SQLite catalog stores user/workspace
identifiers, display email/name, known plan, consent, exclusions, generations and pending
switch fingerprints; it contains no tokens. These records are separate from
chat profiles and earlier licensing records.

The plan can also come from the remembered sign-in's identity metadata. It is
retained independently of quota availability and is a last known label, not
verification of the account's current billing subscription.

While account switching is enabled and VS Code is focused, Navigator requests
quota metadata from OpenAI every five minutes in the background, or every minute
while Accounts is visible. Opening Accounts or returning focus to VS Code also
refreshes usage at least a minute old. These checks use a
temporary native Codex helper. It uses the saved access token in ephemeral
storage, without passing a refresh token or altering the live sign-in. Only
validated plan, quota percentages/windows, reset timestamps, ordinary-credit
balance and availability/unlimited flags, banked-reset count,
the earliest reported banked-reset expiry and last-checked time are cached
locally alongside the matching account. Credit IDs and descriptions are not cached. Reads
are sequential and bounded. Retry timestamps and failure counts are stored in
the same local catalog to coordinate windows. Failed reads back off up to fifteen
minutes for cached usage. Missing usage retries after ten seconds, increasing to
five minutes while Accounts is visible; background retries wait five minutes.
Closing the page cancels unfinished reads and returns to background checks.
Leaving VS Code or starting a switch cancels unfinished reads; unfocused windows
do not poll. Forgetting an account removes its cache and retry state.
Unavailable responses keep the last known snapshot and timestamp, shown as
"Updated ... ago" in the account tooltip.

Choosing Use banked reset requests the selected account's available credits from
OpenAI's ChatGPT service using its saved access token and workspace identifier.
Confirming sends the selected credit ID and a random redemption request ID to
that service, then refreshes usage. Before sending, Navigator records the credit
ID, expiry, request ID and pending/used status in the local account database.
This host-only recovery record survives restarts so an explicit retry reuses the
same credit and request ID. It is removed after a confirmed outcome or when the
account is forgotten; turning off remembering retains it with the saved account.
The panel receives expiration dates, an opaque confirmation token and retry state,
never credit IDs. No refresh tokens, chat messages or repository content
are sent by reset requests. No automatic redemption or token refresh is performed.

Account capability checks start a private native Codex helper. Add Account
starts Codex's browser login in a temporary isolated Codex home; authentication
uses OpenAI's services and privacy practices. Navigator deletes that temporary
home after completion or cancellation once its helper has stopped. If shutdown
cannot be confirmed, that temporary home is retained rather than deleted while
the helper might still be writing credentials.
Switching replaces the supported local
Codex credential file and reloads this window. Other clients sharing that home
may need reloading. Navigator cannot verify their live account automatically.

Turn Off stops capture but keeps saved accounts. Forget removes the saved
credential and matching recovery copy and excludes the identity from automatic
capture. Forget All also turns capture off. Neither signs Codex out or removes
its own credential file. Uninstalling is not a secure-storage erasure request;
use Forget All first. No account secrets are put in webview messages, settings,
logs, exports or source backups by Navigator.

Before selecting a previously saved sign-in, Navigator asks the native Codex helper to
check and refresh the selected saved sign-in in a temporary isolated home.
This contacts OpenAI's authentication/account services and can rotate tokens.
Refreshed credentials are saved back to SecretStorage before the active login
changes, including when a later account lookup fails. Temporary check homes are
removed after the helper stops. A freshly completed native login can continue
the requested switch without another refresh. Navigator does not expose raw
native errors or token values. Copy Email writes only the displayed email to
the clipboard, and only when requested.
