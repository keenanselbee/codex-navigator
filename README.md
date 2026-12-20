<p align="center"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/icon-small.png" alt="Codex Navigator icon" width="104"></p>

<h2 align="center">Codex Navigator</h2>

<p align="center"><em>Your Codex chats and accounts, in one place.</em></p>

<p align="center">An independent extension. Not affiliated with or endorsed by OpenAI.</p>

<p align="center">Try the interactive demo at <a href="https://keenanselbee.com/codex-navigator/">keenanselbee.com</a>.</p>

---

Find conversations by project, switch between saved accounts, and see their last known usage, all from a compact sidebar. Make it yours with custom names, labels, colours and favourites.

It was built to make development in a multi-repository workspace more enjoyable, with less time spent hunting for conversations and more time focused on your work.

<p align="center"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/navigator-demo.gif" alt="Animated demonstration of Codex Navigator chats, colours, goals and saved accounts" width="100%"></p>

<p align="center">Organise your chats, personalise project colours and switch saved accounts.<br>
Recent chat highlights fade over time, showing which conversations you visited most recently.</p>

<h3 align="center">A layout that fits your workspace</h3>

<p align="center">Columns (left) &middot; List (right)</p>

<p align="center"><a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/adaptive-layouts.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/adaptive-layouts.png" alt="Codex Navigator in columns on the left and a list on the right, showing the same conversations with repository labels, colours and activity indicators" width="100%"></a></p>

<p align="center">Navigator automatically adapts to the available panel space, switching between compact grids, columns and a list. Rows gently expand to use spare height while keeping text readable.</p>

---

Features
--------

- **Switch accounts:** Securely save and name your Codex sign-ins. Check last known usage, plan and reset details, manage banked resets, and switch accounts with a click and window reload.
- **Find chats faster:** Browse and search conversations in a sidebar that adapts to your space. Recognise projects through automatic repository labels, custom labels and colours.
- **Keep chats organised:** Rename conversations, star favourites and pin important chats. Hide and restore chats without deleting them, and highlight recent visits.
- **Separate your work:** Keep your chat organisation across workspaces with the shared Default profile, or create separate profiles for work, school and personal projects. Optionally filter chats to the current workspace.
- **[Open the repository dashboard](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#repository-dashboard)** to review chats, recent commits, and file sizes, keep local TODO notes, and start a separate work folder for a second task.
- **Follow activity and goals:** See working, ready, waiting and error states, plus a question mark for detected unanswered questions. Pause or resume goals where supported.
- **Get notified:** Choose separate sound and desktop alerts for finished responses, questions and approvals. On Windows, click a notification to open its chat. Keep Navigator visible for monitoring.

---

Get started
-----------

1. Open Navigator to browse saved chats and use the repository dashboard. All features are free.
2. To see live status and label chats automatically, choose **Set Up Codex Navigator** and use **Quick setup**. You can also enable each feature separately.
3. When the review terminal opens, type `/hooks` in Codex. Review the four Navigator hooks and approve them if you trust them. Setup checks for approval automatically.
4. Start a new chat to use automatic labels. **Parallel work**, **Account switching**, and **Project instructions** have separate controls in setup.

Working in two chats? In **Parallel work**, enable [folder reservations](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#working-in-parallel) to ask new chats to check for another editor before changing files.

**Tip:** Drag the Navigator heading above the Codex heading to move it to the top.

---

Settings
--------

Right-click a chat for naming and label options. Matching custom labels share a colour within the chat profile; choose Chat Colour to change the label colour or override just one chat. Open the **...** menu for **Chat Profile**, the workspace filter, **Repository Colours**, **Restore Hidden Chats** and **Extension Settings**.

- **Automatic labels:** Enable this option in setup, then start a new Codex chat. Labels follow the repositories the agent reports; you can always choose a repository yourself.
- **Chat history:** Turn off **Recent Chats Only** to include older chats.
- **Chat layout:** Choose **Layout...** from the **...** menu for Auto, Columns, List or Compact. Auto adapts to panel height; fixed styles still fit their columns to the available width.
- **New Chat button:** Enable **Show New Chat Button** to add the optional + button to Navigator's toolbar.
- **Chat tooltips:** Enable **Show Chat Tooltips** for chat details on hover. Off by default.
- **Keep Awake While Working** prevents automatic sleep on Windows while Codex works, even with the sidebar hidden. Choose **Plugged In Only** or **Always** (including battery power). Defaults to **Off**. Set **Keep Awake Target** to **Computer Only** to let your screen turn off on schedule, or leave **Computer and Screen** selected to keep it on.
- **Notifications:** Set separate sound and desktop rules for finished responses and questions: Off, Always, Only when VS Code is focused, or Only when VS Code is unfocused. Set **Notification Volume** from 0 to 100% (default 50%; 0 mutes sounds). Use **Codex Navigator: Test Notification** to preview delivery at that volume. Sound preference remains installed Codex audio, your platform's notification sound, then a bundled Balafon chime.
- **Custom labels and repositories:** Choose Repository keeps your custom label. Choose No repository association to keep a custom label without linking it to a project.
- **Visit highlights:** Choose which visited chats glow and how long the highlight lasts.
- **Project instructions:** Optionally help Codex find your repository's AGENTS.md and shared rules.

---

Free access
-----------

Codex Navigator is free to use, including all features and future updates. No trial,
licence key, activation, or paid access checks are required. Codex accounts and
subscriptions remain subject to OpenAI's own terms.

---

Requirements and support
------------------------

- Desktop VS Code **1.137 or newer**, the OpenAI Codex extension, and Node.js available on PATH.
- **Windows x64 is tested.** macOS and Linux on x64 or ARM64 have best-effort support; native testing is pending. Windows ARM64 is unverified.
- Remote SSH, WSL, containers and browser VS Code are outside the current support scope.

Activity and goal controls depend on the Codex runtime. A ready indicator means a turn finished, not necessarily that it succeeded. Visit highlights track chats opened through Navigator.

[Setup and troubleshooting](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md) · [Privacy and local data](https://github.com/keenanselbee/codex-navigator/blob/main/PRIVACY.md) · [Report an issue](https://github.com/keenanselbee/codex-navigator/issues)

---

Source code and component tests are available for inspection. Builds no longer require a private checkout. This is source-available software, not open source. Source reuse, modification, and redistribution require written permission. [Licence terms](https://github.com/keenanselbee/codex-navigator/blob/main/LICENSE.md).

Made by Keenan Selbee.
