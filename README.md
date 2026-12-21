<p align="center"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/icon-small.png" alt="Codex Navigator icon" width="104"></p>

<h2 align="center">Codex Navigator</h2>

<p align="center"><em>Your Codex chats, accounts, and projects in one place.</em></p>

Find a chat by project, switch between saved accounts, and see which tasks need your attention in VS Code. Open a repository dashboard to review changes, explore files, and pick up where you left off.

<p align="center"><a href="https://keenanselbee.com/codex-navigator/">Try the sidebar demo</a> &middot; <a href="https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#repository-dashboard">Dashboard guide</a></p>

<p align="center">An independent extension. Not affiliated with or endorsed by OpenAI.</p>

---

<h3 align="center">Navigator in action</h3>

<p align="center">Star a chat, check account usage, and open the dashboard with the dial beside Search.</p>

<p align="center"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/navigator-demo.gif" alt="A developer stars a KS Studio chat, checks account usage, then reviews a waveform note and four pending files in the dashboard" width="100%"></p>

<h3 align="center">A dashboard for each repository</h3>

<p align="center">Switch projects with the tabs and drag the dividers to make room for your work.</p>

<p align="center"><a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/navigator-dashboard.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/navigator-dashboard.png" alt="KS Studio dashboard with two chats in separate work folders, a TODO with a waveform preview, and recent file changes" width="100%"></a></p>

- **Activity history** brings chats and commits together. With live activity enabled, **Active tasks** shows which chats are working and which are waiting for you.
- **[Work folders](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#working-in-parallel)** give a second chat its own branch and folder. Check **Overlaps** before combining changes to the same files.
- **TODO** keeps notes and pasted screenshots with each project. Copy the text or an image into your next chat.

<h3 align="center">11 ways to explore your repository</h3>

<p align="center">Why does KS Studio take up 318 MiB on disk when Git tracks just 23 MiB?</p>

<p align="center"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-files.gif" alt="The Files gallery opens Treemap. Switching from Tracked to On disk reveals dependencies, builds, and exports. Skyline and Sunburst show how folders compare." width="100%"></p>

Dependencies, builds, and audio exports account for most of the difference. **Tracked** shows the last commit. Choose **Calculate on disk** to scan the working folder, including ignored files. Switch between **Tracked** and **On disk** to compare them in the same chart.

Open **All views** or select the current view name to switch layouts. Select any image below to enlarge it.

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-treemap.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-treemap.png" alt="A treemap of the build folder shows that chunks and assets take up the most disk space" width="100%"></a><br>
      <strong>Treemap</strong> &middot; Disk space
    </td>
    <td align="center" width="50%">
      <a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-skyline.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-skyline.png" alt="Bars compare file counts within eight source folders, from audio to transport" width="100%"></a><br>
      <strong>Skyline</strong> &middot; File counts
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-sunburst.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-sunburst.png" alt="Two rings show how 237 source files are divided between folders and their contents" width="100%"></a><br>
      <strong>Sunburst</strong> &middot; Folder levels
    </td>
    <td align="center" width="50%">
      <a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-matrix.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/dashboard-matrix.png" alt="The audio folder changed in nine of the last twelve commits. Editor and export have pending changes." width="100%"></a><br>
      <strong>Matrix</strong> &middot; Commit history
    </td>
  </tr>
</table>

Use the clock to replay recent commits in the **Activity timeline**. Your files stay untouched. [Compare all 11 views](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#exploring-files).

<h3 align="center">A sidebar that works your way</h3>

<p align="center">Columns (left) and List (right) show the same eight chats. Select the image to enlarge it.</p>

<p align="center"><a href="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/adaptive-layouts.png"><img src="https://raw.githubusercontent.com/keenanselbee/codex-navigator/main/images/adaptive-layouts.png" alt="Columns and List show the same eight chats. The KS Studio waveform chat is highlighted, and two chats are pinned." width="100%"></a></p>

<p align="center">Let Navigator adapt as you resize the sidebar, or choose Compact, Columns, or List.</p>

- **Search** by chat title or project label. Right-click a chat to rename it, set a custom label, or choose a colour.
- **Star favourites** for quick filtering. **Pin a chat** to keep its position in the list.
- **Filter by workspace** or switch chat profiles from the sidebar's **...** menu. [Explore sidebar settings](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#organising-chats).

---

Additional features
-------------------

- **[Saved accounts](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#switching-accounts)** show last known usage, plans, reset times, and banked resets. Switching accounts reloads the VS Code window.
- **[Chat profiles](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#chat-profiles-and-workspace-filtering)** separate work, school, and personal projects. Hide and restore chats without deleting them.
- **[Notifications](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#sounds-and-desktop-notifications)** alert you when a response finishes or a chat needs an answer or approval. On Windows, click an alert to open its chat.
- **Goals** show progress and let you pause or resume work where supported.
- **Keep Awake While Working** can prevent sleep on Windows while Codex works. It requires activity hooks and is off by default.

---

Get started
-----------

**Ready to use.** Browse saved chats in the sidebar. In a trusted window with a local Git repository, run **Codex Navigator: Open Dashboard** to review commits, explore files, and save notes. No hooks are required.

**Optional setup.** Run **Set Up Codex Navigator** and choose **Quick setup** for live activity and automatic repository labels. [Review the hooks and setup steps](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#setup).

**Account switching**, **Project instructions**, and **Parallel work** have separate controls. Optional [folder reservations](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md#working-in-parallel) ask participating chats to check whether a folder is busy before editing.

---

Privacy and local data
----------------------

Navigator processes chats locally without telemetry. Notes and pasted images stay on your computer, outside the repository. If you enable account switching, Navigator stores sign-in tokens in VS Code SecretStorage and can contact OpenAI to refresh usage. [Read the privacy details](https://github.com/keenanselbee/codex-navigator/blob/main/PRIVACY.md).

---

Requirements and support
------------------------

- Desktop VS Code **1.137 or newer**, the OpenAI Codex extension, and Node.js available on PATH.
- **Windows x64 is tested.** macOS and Linux on x64 or ARM64 have best-effort support. Native testing is pending. Windows ARM64 is unverified.
- Remote SSH, WSL, containers, and browser VS Code are outside the current support scope.

Activity and goal controls depend on the Codex runtime. A ready indicator means a turn finished. Check the response to confirm the result.

[Setup and troubleshooting](https://github.com/keenanselbee/codex-navigator/blob/main/docs/advanced.md) &middot; [Report an issue](https://github.com/keenanselbee/codex-navigator/issues)

---

Codex Navigator is source-available. You can inspect the code and component tests. Source reuse, modification, and redistribution require written permission. [Licence terms](https://github.com/keenanselbee/codex-navigator/blob/main/LICENSE.md).

Made by Keenan Selbee.
