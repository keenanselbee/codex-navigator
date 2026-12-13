Codex Navigator Instructions
============================

- For this checkout under `C:\Repositories`, follow the shared working rules in
  `C:\Repositories\System\AGENTS.md`.
- Select development checks by changed behavior using the verification scope in
  `docs/development.md`. Explain broader runs and reuse compatible passing evidence.
  Documentation-only policy changes do not require building or packaging the extension.
- For a release, retain the runtime checks and exact-archive installation acceptance
  in `docs/marketplace-release.md`. A focused development test is not release acceptance;
  do not repeat checks already covered by an unchanged successful public-only run.
- After implementing a significant feature or UI change to Codex Navigator, ask
  the user whether they want the interactive demo at
  <https://keenanselbee.com/codex-navigator/> updated to reflect the change.
  Skip the question if the user has already requested or declined the demo
  update for that change. Continue the authorized extension work without waiting
  for an answer; update the website only when the user requests it.
