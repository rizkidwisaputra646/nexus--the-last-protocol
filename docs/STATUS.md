# Status (PRD: docs/PRD.md)

**Playable now: Prologue, Chapter 1, Chapter 2, Chapter 3** (75 unit tests, 2 browser e2e suites). Chapters 3-6, combat and the final boss are not implemented.

## Implemented and verified
- Main menu, new game (overwrite confirmation), continue, settings (key rebinding, delete save), credits, pause, quit-to-menu.
- Playable top-down world: 3 rooms, camera follow, wall/furniture/NPC/door collision, depth sorting, interaction prompts.
- NPC dialogue with choices and conditional variants; clues; evidence; inventory; journal (objectives, notes, evidence, hints, flags).
- NEXUS OS: login (wrong/right password + hint), window manager, Terminal, File Explorer (create/delete/search/preview/hidden toggle), Text Editor (edit/save/find), Flag Portal.
- Virtual filesystem: permissions per user, read-only protection, hidden files, copy/move/remove, persisted in the save.
- Prologue (ROT13 report -> keycard -> lab door), Chapter 1 (Base64 -> flag -> archive door) + one optional layered challenge.
- Chapter 2 (forensics): archive workstation with `file`, `stat`, `strings`, `grep`, `unzip`. The flag is assembled from three sources:
  Base64 hidden in the image metadata (instructions), `system.log` (which session issued the 312-file deletion; a decoy cleanup session exists) and the NEXUS_ADMIN discovery.
  Reward: session trace, IT Administration Room (new map area). Optional: hidden employee record inside the zip (needs `unzip` + `ls -a`).
- Flag validation: format error vs wrong vs duplicate vs correct; locked challenges answer like wrong flags; hints never contain flags.
- IndexedDB autosave (debounced + on hide/unload), continue, checksum validation, rotating backup, corrupted-save recovery.

## Verification performed
- `tsc --noEmit` clean, `next build` (static export) OK.
- 43 Vitest tests: encoders vs RFC vectors/Node Buffer, tokenizer, every terminal command, permissions, protection, flag engine,
  hints, dialogue, content-integrity checks, a scripted full playthrough, save validation, IndexedDB round-trip and corruption recovery.
- Headless Chromium end-to-end with real key presses (tests/e2e): wall collision, rebinding, NPC solidity, prologue->chapter 1->archive,
  wrong/duplicate flags, autosave contents, reload + Continue. 0 failures, 0 console errors.

## Fixes found by browser testing
- Full-screen animated `box-shadow` repainted every frame (~10 FPS cost on software GL): now an opacity-animated static layer.
- Interaction reach was 26px but a player hugging the north wall is 28px from desks: raised to 30px.

## NOT implemented (PRD items outside the MVP, or not done)
- Chapters 4-6, combat, enemies, final boss, additional apps (Email, Hex Editor, Network Monitor).
- Audio (no sound at all), achievements (hint usage is only counted), secret room, dialogue typewriter effect, volume/language settings.
- Single save slot. Save schema is v1 with no migrations yet. Touch/mobile controls.
- The HP bar is shown (PRD HUD) but nothing changes it until combat exists.
- Flags live in client data (readable by inspecting the bundle); the PRD accepts this for a local game.
- Esc closes the whole computer overlay (not just the focused window).
- The "New Game asks before overwriting" path was not exercised by e2e (fresh browser contexts have no save).
- Tested in headless Chromium only (software GL, so real-GPU frame rate is untested). Phaser 3 is used, not 4.

## Visual overhaul (Graphic Standard)
- One palette (`src/game/art/palette.ts`) and one automatic 1px outline pass for every sprite: characters, NPCs, props, icons, enemies.
- Chibi characters with 3-frame walk cycles in 4 directions; detailed plated floors, panelled walls with neon trim, NEXACORE rug, hazard stripes.
- Subtle additive light pools on screens/racks/doors and a faint spotlight under the player. No bloom, no heavy glow.
- UI restyled to the reference: portrait HUD, red HP bar, objective card, interaction bubble with key cap, minimap, portrait dialogue,
  icon-slot inventory, checkbox journal, sidebar desktop. Fonts: Rajdhani + Share Tech Mono (bundled, no network).
- `/art` shows the full art sheet (characters, enemies, props, tiles, icons, palette, map).
- A loading cover now waits for the Phaser scene, so input/intro can no longer be lost during boot.

## Visual limits (honest)
- Art is procedural code, not hand-drawn spritesheets; it is consistent but simpler than the reference. No stairs, no animated props beyond light pulses.
- Enemy/boss sprites exist only on `/art`; there is no combat yet. The reference's combat UI and Lv/XP are not implemented (no levels in the game).
- The HUD HP bar and vignette are static/subtle; the red emergency pulse only runs in the Prologue.

## Test notes
- Unit tests: 43 pass. e2e (tests/e2e): a full run takes ~80s and passed (0 failures) several times.
- The e2e suite is CPU/timing sensitive on a 1-core machine with software GL: 2 of ~5 late runs hit a Playwright timeout
  (one was killed by my own time limit); I did not find a product bug behind them, but I did not fully isolate the cause either.

## Chapter 2 notes
- New commands: `unzip [-l] file [-d dir]` (simulated archive format) and `stat`. New map area: IT Administration Room (east of the archive).
- All three optional Chapter 2 items from the PRD exist: hidden file recovery, secret employee record (zip), and a separate metadata challenge (Base64 in the Serial field of backup.bin; visible in `stat` and the File Explorer).
- Chapter 2 screens were reviewed in 720p screenshots (archive desktop, IT room); the truncated chapter label in the HUD was fixed.
- The e2e playthrough now takes about 2 minutes on a 1-core machine with software GL.

## Chapter 3: Broken Gateway
- IT Administration Console (user itadmin) with the new **Browser** app: address bar, back/forward/reload, View Source, DevTools
  (Network with request/response headers, editable Cookies, History) and a `curl` command in the terminal.
- The simulated site http://nexus.local (src/data/website.ts): source comment -> legacy docs -> `?debug=1` leak -> publicly readable backup
  with the admin password -> login -> operator console. Intentional, simulated flaws: debug flag leak, user id 0 enumeration,
  backup served over HTTP, and (optional) a hidden `/n3xus-admin` that trusts a Base64 role cookie.
- Outputs per PRD: third flag `NCS{gateway_left_open}`, Network Operation Center unlocked (new room north of the IT room),
  and the discovery that NEXUS is an autonomous AI (journal entry + evidence, triggered by the page actually being seen).
- Optional: hidden admin endpoint (cookie forgery). Cookies and history persist in the save; older saves without them still load.
- Environmental clues: /it/server.conf, /it/dev_notes.txt, pre-seeded browser history.
- Isolation: only `nexus.local` over http resolves; every other host/scheme is refused before any request is made. Nothing uses the real network.
  Pages are parsed with DOMParser and re-rendered through a tag/attribute whitelist: no scripts, styles, iframes or event handlers ever run.
- Not done: the PRD's "additional web challenge" (the unlisted /backup page is part of the main route instead). The browser has no JavaScript by design.
- NOC console is the new end-of-build marker (Chapter 4 teaser). Reviewed in 720p screenshots (browser + cookies, NOC).
