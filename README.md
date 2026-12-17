# NEXUS: The Last Protocol (Prologue + Chapters 1-3)

A top-down 2D cybersecurity adventure. Everything runs locally in the browser:
Next.js (static export) + React + Phaser 3 + Tailwind CSS + IndexedDB. No backend, no real OS commands.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static export in ./out (serve with any static server)
npm test             # 75 unit/integration tests (Vitest)
npm run typecheck
```

Browser end-to-end tests (Python Playwright, real keyboard input against the built `out/`):

```bash
npx next build && (cd out && python3 -m http.server 8765 &)
python3 tests/e2e/playthrough.py   # Prologue -> Chapter 1 -> archive -> reload/Continue
python3 tests/e2e/pause_menu.py
```
(They use a 640x360 viewport = the same ~20x11-tile view as 720p at zoom 2, so they also run on software GL.)

## How to play
WASD / arrows move, **E** interacts (rebindable in Settings), **I** inventory, **J** journal, **Esc** pause/close.
Prologue: talk to Maya and Rafi, read the pinboard, log in to Adrian's workstation (password = pet + year),
decrypt the incident report in the terminal, take the keycard, open the lab.
Chapter 1: decode `/lab/challenge.txt` in the lab terminal, submit the flag in the Flag Portal, enter the archive.
Chapter 2: analyze the archive workstation evidence (log, image metadata, zip, raw backup), trace who deleted the archive, unlock the IT room.
Chapter 3: break into the internal gateway (http://nexus.local) with the in-game Browser and unlock the Network Operation Center.
Optional: a hidden, layered file in `/lab` (`ls -a`) and a hidden record inside `deleted_files.zip`.

Terminal: `help`, `ls [-al]`, `cd`, `pwd`, `cat`, `head`, `tail`, `file`, `grep [-invcr]`, `find`, `strings`,
`base64 [-d]`, `rot13`, `unzip [-l]`, `stat`, `curl` (virtual network only), `echo`, `mkdir [-p]`, `touch`, `rm [-rf]`, `cp [-r]`, `mv`, `history`, `whoami`, `clear`;
pipes (`|`), redirects (`>`, `>>`), quoting, Tab completion, command history.

## Architecture
| Path | Responsibility |
|---|---|
| `src/game` | Phaser only: scene, procedural textures, input, collision, interaction detection |
| `src/components` | React UI: menu, HUD, dialogue, inventory, journal, NEXUS OS desktop |
| `src/virtual-os` | Virtual filesystem (permissions, hidden files, read-only protection), terminal (tokenizer, pipes, commands), apps |
| `src/challenges` | CTF engine: flag validation, event-based challenges, hints, no duplicate rewards |
| `src/lib/progression` | Game state store, effects, event dispatch, session (new/continue) |
| `src/lib/storage` | IndexedDB, schema version, checksum, validation, rotating backup, autosave |
| `src/data` | All content: map, dialogue, items, challenges, filesystem (no logic) |

The terminal never evaluates anything: input is tokenized and dispatched to a fixed command table operating on an in-memory tree.
Challenges complete from what the player actually did (command output / submitted flag), not from what they typed.

## Honest status: see docs/STATUS.md
