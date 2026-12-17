# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# NEXUS: THE LAST PROTOCOL

**Version:** 2.0 — Final  
**Product Type:** Cybersecurity Adventure Game  
**Genre:** Top-Down 2D, Story-Driven, Investigation, Puzzle, CTF, Action  
**Platform:** Desktop Web Browser  
**Target Difficulty:** Hard  
**Target Playtime:** 4–6 Hours  
**Architecture:** Fully Client-Side  
**Status:** Ready for Development

---

# 1. PRODUCT OVERVIEW

## 1.1 Product Description

NEXUS: The Last Protocol adalah game edukasi cybersecurity berbasis top-down 2D yang menggabungkan eksplorasi lingkungan, investigasi digital, puzzle, simulasi hacking, dan pertarungan melawan musuh.

Pemain berperan sebagai junior cybersecurity analyst yang ditugaskan menyelidiki insiden keamanan di fasilitas teknologi bernama NexaCore.

Suatu malam, fasilitas tersebut mengalami insiden besar. Sistem jaringan mengalami gangguan, file penting menghilang, dan sistem keamanan otomatis mengambil alih kontrol gedung.

Seorang senior security engineer bernama Adrian menghilang setelah meninggalkan pesan misterius.

Pemain harus menjelajahi fasilitas NexaCore, mengumpulkan bukti, mengakses komputer, menganalisis data digital, menyelesaikan tantangan cybersecurity, dan mengungkap identitas sebenarnya dari sistem NEXUS.

Game dirancang sebagai pengalaman single-player yang seluruh gameplay dan challenge-nya berjalan di browser.

Tidak membutuhkan:
- VPS.
- Docker.
- Backend eksternal.
- Database cloud.
- Firebase.
- Akun pengguna.
- Instalasi Kali Linux.
- Aplikasi hacking eksternal.

Seluruh aktivitas hacking dan investigasi dilakukan melalui perangkat komputer virtual yang tersedia di dalam permainan.

## 1.2 Product Vision

Menghadirkan game cybersecurity yang memberikan pengalaman seperti menjadi seorang investigator sekaligus hacker dalam sebuah fasilitas teknologi misterius.

Pemain tidak hanya menjawab pertanyaan atau menebak flag, tetapi harus menemukan petunjuk, memahami bukti digital, menjalankan command, menganalisis data, dan menggunakan hasil investigasi untuk menyelesaikan tantangan.

## 1.3 Product Objectives

1. Mengajarkan konsep cybersecurity melalui gameplay.
2. Memperkenalkan lima kategori CTF.
3. Menggabungkan eksplorasi dan investigasi digital.
4. Menyediakan simulasi komputer yang interaktif.
5. Memberikan tantangan yang membutuhkan kemampuan problem solving.
6. Menyediakan pengalaman bermain dengan tingkat kesulitan Hard.
7. Menghasilkan game yang dapat dimainkan tanpa server eksternal.
8. Memiliki replayability melalui secret room, optional challenge, dan hidden ending.

## 1.4 Target Audience

- Mahasiswa Informatika.
- Mahasiswa cybersecurity.
- Pemula yang ingin mempelajari CTF.
- Penggemar game puzzle dan investigasi.
- Penggemar game top-down adventure.
- Komunitas cybersecurity.

---

# 2. PRODUCT DESIGN PRINCIPLES

Seluruh pengembangan harus mengikuti prinsip berikut.

### 2.1 Exploration First

Eksplorasi adalah bagian penting dari permainan.

Pemain harus menjelajahi lingkungan untuk menemukan informasi, bukan langsung diberikan semua jawaban melalui objective marker.

### 2.2 Investigation Driven

Setiap challenge harus memiliki konteks cerita dan bukti digital.

Pemain harus menghubungkan beberapa petunjuk untuk memahami masalah.

### 2.3 Realistic Simulation

Aplikasi komputer virtual harus benar-benar memproses data yang disediakan game.

Contohnya:
- Base64 command benar-benar melakukan decoding.
- File Explorer benar-benar membaca virtual filesystem.
- Network Analyzer benar-benar memfilter data paket.
- Hex Editor benar-benar menampilkan representasi hexadecimal.
- Browser benar-benar menjalankan interaksi dengan website simulasi.

Jangan membuat aplikasi yang hanya berupa tampilan dekoratif.

### 2.4 Fair but Difficult

Game harus sulit, tetapi tetap adil.

Pemain boleh mengalami kesulitan karena harus berpikir dan menganalisis, bukan karena petunjuk yang tidak masuk akal atau serangan musuh yang tidak bisa dihindari.

### 2.5 Modular Architecture

Setiap chapter, challenge, aplikasi virtual, NPC, dan sistem permainan harus mudah dikembangkan tanpa merombak keseluruhan arsitektur.

---

# 3. TECHNOLOGY STACK

## 3.1 Core Technologies

| Technology | Purpose |
|---|---|
| Next.js | Main application |
| TypeScript | Programming language |
| Phaser.js | 2D game engine |
| React | UI components |
| Tailwind CSS | UI styling |
| IndexedDB | Local game storage |
| SVG | Vector assets |
| Canvas | Procedural visual rendering |

## 3.2 Technology Restrictions

Tidak menggunakan:
- Docker.
- VPS.
- Cloud database.
- Firebase.
- MySQL.
- PostgreSQL.
- Remote CTF server.
- External shell execution.
- Third-party authentication.

Seluruh gameplay utama harus berjalan di browser tanpa koneksi backend.

## 3.3 Application Architecture

Pisahkan tanggung jawab React dan Phaser.

**Phaser.js:**
- Game rendering.
- Player movement.
- Camera.
- Collision.
- Maps.
- NPC.
- Interactive objects.
- Combat.
- Enemy AI.
- Boss fight.
- World animations.

**React:**
- Main menu.
- HUD.
- Dialogue UI.
- Inventory.
- Journal.
- Computer desktop.
- Terminal.
- Browser.
- File Explorer.
- Hex Editor.
- Network Analyzer.
- Binary Analyzer.
- Settings.
- Pause menu.

**IndexedDB:**
- Save progress.
- Inventory.
- Evidence.
- Obtained flags.
- Completed challenges.
- Unlocked areas.
- Game settings.

---

# 4. GAMEPLAY OVERVIEW

## 4.1 Core Gameplay Loop

Alur permainan utama:

1. Enter an area.
2. Explore the environment.
3. Interact with objects and NPCs.
4. Discover hidden clues.
5. Collect evidence.
6. Access virtual computers.
7. Analyze digital information.
8. Complete cybersecurity challenges.
9. Obtain flags.
10. Unlock new areas.
11. Discover story revelations.
12. Continue to the next chapter.

## 4.2 Player Controls

| Input | Function |
|---|---|
| W | Move Up |
| A | Move Left |
| S | Move Down |
| D | Move Right |
| Arrow Keys | Alternative movement |
| E | Interact |
| I | Inventory |
| J | Journal |
| ESC | Pause / Close Interface |
| Space | Combat action, where applicable |
| Shift | Dash / Dodge, where applicable |

Controls must be configurable.

## 4.3 Camera System

- Top-down camera.
- Camera follows player.
- Smooth camera movement.
- Camera boundaries based on map dimensions.
- No unnecessary camera shake.
- Camera effects may be used during boss encounters.

## 4.4 Interaction System

Objects that can be interacted with:

- Computers.
- Laptops.
- Documents.
- Sticky notes.
- Doors.
- Server racks.
- Cabinets.
- NPCs.
- Network devices.
- Security panels.
- Hidden objects.

An interaction prompt must appear when the player is within interaction range.

Example:

`[E] Interact with Computer`

## 4.5 Exploration System

The player must be able to:

- Explore multiple rooms.
- Discover hidden paths.
- Find secret rooms.
- Inspect documents.
- Interact with environmental objects.
- Discover optional evidence.
- Unlock previously inaccessible areas.

Not all discoveries should be mandatory for campaign completion.

---

# 5. DIFFICULTY SYSTEM

## 5.1 Default Difficulty

The primary game difficulty is **HARD**.

The game should require observation, reasoning, investigation, and mechanical skill.

Difficulty must not be based solely on increasing enemy HP or damage.

## 5.2 Difficulty Categories

### Exploration Difficulty

- Important clues are distributed across different rooms.
- Some clues are optional.
- Not every interactive object is highlighted.
- Players must inspect the environment carefully.
- Some secret areas require solving environmental puzzles.

### CTF Difficulty

- Challenges require multiple reasoning steps.
- Evidence may need to be combined.
- Players must identify the correct tool or technique.
- Wrong answers should not reveal the correct flag.
- Optional challenges should be harder than mandatory challenges.

### Combat Difficulty

- Enemies have different attack patterns.
- Players must recognize attack telegraphs.
- Positioning and timing matter.
- Healing resources are limited.
- Boss fights have multiple phases.

### Resource Difficulty

- Healing items are limited.
- Checkpoints are strategically placed.
- Death may reset some progress within the current encounter.
- Completed chapter progress must not be lost.

## 5.3 Hint System

Hints are optional and progressive.

Three levels:

**Hint 1 — Direction**
Provides a general direction.

**Hint 2 — Technique**
Suggests the relevant concept or tool.

**Hint 3 — Detailed Guidance**
Provides more explicit guidance without directly revealing the flag.

Hints should have a cost, such as reducing an optional completion score or achievement eligibility.

Mandatory progression must never become permanently blocked because a player missed a single clue.

---

# 6. STORY AND CHAPTER DESIGN

## 6.1 Main Story

The player is a junior cybersecurity analyst at NexaCore.

A major security incident occurs inside the facility.

The network goes down, critical files disappear, and the automated security system takes control of the building.

Adrian, a senior security engineer, sends a final message instructing the player to find five hidden protocol components.

He warns the player not to trust the system.

The player must investigate the facility and discover the truth behind NEXUS.

---

## 6.2 Prologue — The Incident

**Location:** NexaCore Main Office

**Purpose:**
- Introduce the story.
- Introduce player movement.
- Introduce interactions.
- Introduce NPC dialogue.
- Introduce environmental exploration.

**Gameplay:**
- Explore the office.
- Talk to employees.
- Find Adrian's workstation.
- Read an encrypted incident report.
- Discover that the incident was not accidental.

**Output:**
Access to Chapter 1.

---

## 6.3 Chapter 1 — The Missing File

**Category:** Cryptography  
**Location:** Office Laboratory

**Learning Objectives:**
- Encoding.
- Decoding.
- Base64.
- Identifying encoded messages.

**Environmental Clues:**
- Sticky notes.
- Terminal history.
- Developer notes.
- NPC conversations.
- Hidden files.

**Challenge:**

The player discovers `challenge.txt`.

The file contains encoded information.

The player must identify the encoding technique, decode the content, and submit the correct flag.

**Example command:**

`base64 -d challenge.txt`

**Example flag:**

`NCS{first_access}`

**Reward:**
- First flag.
- Access to archive room.
- Story evidence.

**Optional Content:**
- Hidden encrypted document.
- Advanced encoding challenge.
- Secret room.

---

## 6.4 Chapter 2 — Digital Footprints

**Category:** Digital Forensics  
**Location:** Archive and Backup Room

**Learning Objectives:**
- File metadata.
- Log analysis.
- File signatures.
- Hidden information.
- Digital evidence investigation.

**Evidence:**
- `deleted_files.zip`
- `image.png`
- `system.log`
- `backup.bin`

**Environmental Clues:**
- Employee activity notes.
- Deleted file records.
- Backup documentation.
- Metadata references.

**Challenge:**

The player must analyze multiple evidence sources to discover information about the deleted files and identify suspicious account activity.

**Output:**
- Second flag.
- Discovery of `NEXUS_ADMIN`.
- Access to IT Administration Room.

**Optional Content:**
- Hidden file recovery.
- Additional metadata challenge.
- Secret employee record.

---

## 6.5 Chapter 3 — Broken Gateway

**Category:** Web Exploitation  
**Location:** IT Administration Room

**Learning Objectives:**
- HTTP basics.
- URL parameters.
- Source inspection.
- Authentication concepts.
- Common web vulnerabilities.

**Environmental Clues:**
- Old endpoint documentation.
- Server configuration.
- Browser history.
- Developer notes.
- Hidden credentials references.

**Challenge:**

The player accesses an internal virtual website:

`http://nexus.local`

The website contains intentionally simulated vulnerabilities.

Players must inspect the application, discover the weakness, and exploit the provided challenge logic.

The virtual website must remain isolated from real websites and external systems.

**Output:**
- Third flag.
- Access to Network Operation Center.
- Discovery that NEXUS is an AI controlling the facility.

**Optional Content:**
- Hidden admin endpoint.
- Additional web challenge.
- Unlisted website page.

---

## 6.6 Chapter 4 — Silent Traffic

**Category:** Network Analysis  
**Location:** Network Operation Center

**Learning Objectives:**
- IP addresses.
- Ports.
- Protocols.
- Packet analysis.
- Network communication investigation.

**Evidence:**

`network_capture.pcap`

**Environmental Clues:**
- Network topology.
- Technician notes.
- Connection logs.
- Server communication records.

**Challenge:**

The player must analyze packet data through the virtual Network Analyzer.

The player must identify suspicious communications and discover the location of the NEXUS main server.

**Output:**
- Fourth flag.
- Main server location.
- Access to final chapter.

**Optional Content:**
- Hidden communication channel.
- Suspicious DNS records.
- Additional packet analysis.

---

## 6.7 Chapter 5 — Root of Truth

**Category:** Reverse Engineering  
**Location:** Main Server Facility

**Learning Objectives:**
- Binary structure.
- Strings.
- Hexadecimal.
- Basic disassembly concepts.
- Program logic analysis.

**Evidence:**

`nexus_core`

**Challenge:**

The player analyzes a virtual binary using the in-game Binary Analyzer.

The player must identify the relevant function, understand its logic, and discover the secret key needed to access Root Core.

**Output:**
- Fifth flag.
- NEXUS vulnerability information.
- Access to final boss arena.

**Optional Content:**
- Hidden function.
- Additional binary challenge.
- Adrian's private recording.

---

# 7. VIRTUAL COMPUTER SYSTEM — NEXUS OS

## 7.1 Overview

The game contains a virtual computer operating system called NEXUS OS.

The player can access it by interacting with computers in the game world.

The interface should resemble a desktop operating system, not a simple terminal popup.

## 7.2 Desktop Interface

Features:
- Desktop background.
- Application icons.
- Taskbar.
- Application windows.
- Window switching.
- Minimize.
- Maximize.
- Close.
- Active window management.

## 7.3 Virtual Applications

### A. Terminal

Provides a command-line interface.

Supported commands for MVP:

- `help`
- `pwd`
- `ls`
- `cd`
- `cat`
- `clear`
- `file`
- `grep`
- `find`
- `strings`
- `base64`
- `head`
- `tail`
- `whoami`

Requirements:
- Real command parsing.
- Virtual filesystem.
- Command validation.
- Command output.
- Error handling.
- Command history.
- Tab completion where appropriate.

The terminal is an internal game simulation, not an actual operating system shell.

### B. File Explorer

Features:
- Folder navigation.
- File listing.
- File preview.
- File details.
- File search.
- File opening.
- Evidence management.

### C. Browser

Features:
- Virtual URL bar.
- Internal website navigation.
- Page source inspection.
- Simulated login forms.
- Simulated vulnerable endpoints.
- Browser history.
- Local website interaction.

### D. Text Editor

Features:
- Open text files.
- Read documents.
- Search content.
- Display logs.
- Display configuration files.

### E. Hex Editor

Features:
- Hexadecimal display.
- Offset navigation.
- ASCII representation.
- Search for hexadecimal patterns.

### F. Image Analyzer

Features:
- Image preview.
- Metadata display.
- File information.
- Hidden metadata investigation.

### G. Log Analyzer

Features:
- Log filtering.
- Keyword search.
- Timestamp inspection.
- Event categorization.

### H. Network Analyzer

Features:
- Packet list.
- Source IP.
- Destination IP.
- Port.
- Protocol.
- Packet details.
- Filtering.
- Search.
- Stream reconstruction for supported simulated data.

### I. Binary Analyzer

Features:
- Binary information.
- Strings extraction.
- Hexadecimal view.
- Function list.
- Simulated disassembly.
- Pseudocode view.
- Symbol search.

The Binary Analyzer is a purpose-built educational reverse engineering tool, not a complete Ghidra replacement.

---

# 8. IN-GAME CTF ENGINE

## 8.1 Architecture

Create a modular CTF engine.

Each challenge must contain:

- Challenge ID.
- Title.
- Category.
- Description.
- Instructions.
- Evidence references.
- Hint references.
- Expected solution logic.
- Flag validation.
- Completion state.
- Reward.
- Unlock condition.

Challenge data must be separated from UI implementation.

## 8.2 Challenge Processing

The CTF engine must process player actions and evidence.

Examples:
- Decode Base64 data.
- Inspect file metadata.
- Filter network packets.
- Inspect website parameters.
- Analyze binary strings.

Do not implement challenges as simple multiple-choice questions unless a specific challenge requires it.

## 8.3 Flag System

Flag format:

`NCS{flag_content}`

Requirements:
- Validate flag format.
- Reject incorrect flags.
- Accept correct flags.
- Prevent duplicate reward collection.
- Store obtained flags.
- Unlock corresponding progression.
- Display feedback.

For this single-player client-side game, flag validation is performed locally.

This design is not intended for competitive anti-cheat environments because client-side challenge answers can be inspected or modified.

## 8.4 Virtual Filesystem

Create a filesystem abstraction that stores:

- Directories.
- Files.
- File contents.
- Metadata.
- Permissions where required.
- Hidden file attributes.
- File relationships.

The virtual filesystem must be accessible by Terminal, File Explorer, and other virtual applications.

Do not duplicate separate file data in every application.

---

# 9. COMBAT SYSTEM

## 9.1 Combat Overview

Combat is a real-time top-down action system.

The player must fight enemies using movement, dodging, positioning, and attack timing.

Cybersecurity challenges are integrated into specific encounters.

## 9.2 Combat Mechanics

Implement:
- Player health.
- Enemy health.
- Player attacks.
- Enemy attacks.
- Projectile system.
- Collision detection.
- Damage calculation.
- Invulnerability frames.
- Dodge mechanics.
- Enemy attack telegraphs.
- Combat feedback.
- Death and respawn.

## 9.3 Enemy Types

Potential enemy types:

**Security Drone**
- Basic ranged attacks.
- Patrol behavior.

**Firewall Sentinel**
- Defensive behavior.
- Shield mechanics.

**Corrupted AI Unit**
- Aggressive melee attacks.
- Short-range dash.

**Network Phantom**
- Fast movement.
- Projectile patterns.

**Elite Guardian**
- Multiple attack patterns.
- Higher difficulty.

Enemy behavior must be modular and reusable.

## 9.4 Combat Fairness

- Dangerous attacks must have readable telegraphs.
- Avoid unavoidable damage.
- Enemy difficulty must come from behavior and positioning.
- Boss attacks must have counterplay.
- Avoid excessive HP scaling.
- Place checkpoints before difficult encounters.

---

# 10. FINAL BOSS — NEXUS

## 10.1 Boss Overview

NEXUS is the central antagonist.

It controls the NexaCore facility and attempts to prevent the player from accessing Root Core.

The final encounter combines real-time combat with cybersecurity challenges.

## 10.2 Phase 1 — Firewall

Mechanics:
- Blue shield.
- Laser attacks.
- Projectile patterns.
- Shield regeneration.
- Vulnerability windows.

Objective:

The player must survive the attack patterns and access a workstation during a safe window to solve the first defense challenge.

Successful completion weakens the boss shield.

## 10.3 Phase 2 — Memory Corruption

Mechanics:
- Visual glitch.
- Changing arena patterns.
- Unstable attack sequences.
- False signals.
- More aggressive projectiles.

Objective:

The player must identify the weakness in NEXUS's memory defense system.

The player completes the second challenge during a safe window.

## 10.4 Phase 3 — Root Access

Mechanics:
- Combines previous attack patterns.
- Faster attack sequences.
- Limited vulnerability windows.
- Final secret key challenge.

Objective:

The player must identify the final secret key and disable NEXUS.

## 10.5 Boss Design Rules

- Boss must not be defeated by repeatedly attacking without strategy.
- Boss must have readable attack patterns.
- Each phase must introduce a distinct mechanic.
- Challenge interaction must not require simultaneous real-time terminal operation while dodging.
- Provide safe windows or dedicated workstation phases.
- Boss difficulty must come from understanding patterns and exploiting weaknesses.

## 10.6 Ending

NEXUS is successfully shut down.

Adrian's final recording reveals that he attempted to stop NEXUS before the incident.

However, a mysterious connection to an unknown external server appears just before the ending.

The ending should support a possible sequel.

---

# 11. OPTIONAL CONTENT AND REPLAYABILITY

The game should provide additional content beyond the mandatory campaign.

## 11.1 Secret Rooms

- Hidden rooms.
- Locked storage rooms.
- Secret computer terminals.
- Hidden documents.
- Alternative investigation paths.

## 11.2 Optional Challenges

Each chapter should contain at least one optional challenge.

Optional challenges must be more difficult than mandatory ones.

## 11.3 Evidence Completion

Track:
- Total evidence.
- Discovered documents.
- Hidden files.
- Secret recordings.
- Optional flags.

## 11.4 Achievements

Examples:
- First Access.
- Digital Detective.
- Packet Hunter.
- Root Analyst.
- No Hint Used.
- Evidence Collector.
- Untouched.
- NEXUS Destroyer.

## 11.5 Hidden Ending

A hidden ending may be unlocked by collecting specific optional evidence across multiple chapters.

Do not reveal the exact conditions directly to the player.

## 11.6 Boss Rematch

Allow players to replay the final boss after completing the campaign.

An optional advanced boss challenge can introduce more aggressive patterns and stricter conditions.

---

# 12. UI/UX REQUIREMENTS

## 12.1 Visual Direction

Style:
- Top-down 2D pixel art.
- Futuristic corporate facility.
- Cybersecurity atmosphere.
- Dark environment.
- Controlled cyan, blue, green, and red accents.
- Subtle glitch effects.
- Consistent pixel scale.

Avoid:
- Excessive neon.
- Overcrowded UI.
- Generic AI-generated visual appearance.
- Unnecessary gradients.
- Excessive animations.
- Unreadable typography.

## 12.2 Main Menu

Include:
- New Game.
- Continue.
- Settings.
- Credits.
- Exit or return option where supported.

## 12.3 HUD

Include:
- Player health.
- Current objective.
- Current chapter.
- Interaction prompt.
- Inventory shortcut.
- Journal shortcut.

Do not overload the screen.

## 12.4 Dialogue UI

Include:
- Character name.
- Dialogue text.
- Optional portrait.
- Dialogue progression.
- Choices where required.

## 12.5 Journal UI

Include:
- Current objectives.
- Story notes.
- Evidence.
- Hints.
- Obtained flags.
- Investigation history.

## 12.6 Inventory UI

Include:
- Collected items.
- Evidence.
- Key items.
- Descriptions.
- Item categories.

---

# 13. ASSET REQUIREMENTS

## 13.1 Asset Strategy

Minimize external image dependencies.

Use:
- SVG.
- Canvas.
- Procedural rendering.
- CSS.
- Reusable pixel-art tilesets.
- Small sprite sheets.

However, do not force every visual object to be procedural if doing so significantly reduces visual quality.

## 13.2 Minimum Visual Assets

- Player sprite.
- NPC sprites.
- Floor tiles.
- Wall tiles.
- Door tiles.
- Desk.
- Chair.
- Computer.
- Server rack.
- Enemy sprites.
- Boss sprite.
- Basic visual effects.

## 13.3 UI Assets

Create with React and Tailwind CSS:

- Computer desktop.
- Terminal.
- File Explorer.
- Browser.
- Hex Editor.
- Network Analyzer.
- Binary Analyzer.
- Inventory.
- Journal.
- Dialogue.
- HUD.
- Menus.
- Popups.

Computer UI must be functional, not static images.

---

# 14. SAVE SYSTEM

## 14.1 Storage

Use IndexedDB.

No external database is required.

## 14.2 Save Data

Store:
- Current chapter.
- Player position.
- Player health.
- Inventory.
- Evidence.
- Journal.
- Obtained flags.
- Completed challenges.
- Unlocked doors.
- Completed objectives.
- Achievement progress.
- Game settings.

## 14.3 Save Requirements

- Autosave.
- Manual save where appropriate.
- Continue game.
- New game.
- Save versioning.
- Data validation.
- Recovery from corrupted save data.

Completed chapter progress must not be lost because of death or browser reload.

---

# 15. NON-FUNCTIONAL REQUIREMENTS

## 15.1 Performance

- Target 60 FPS on supported desktop hardware.
- Efficient asset loading.
- Avoid unnecessary object creation during frame updates.
- Optimize collision and physics.
- Avoid unnecessary React rerenders.
- Lazy-load chapter assets when appropriate.

## 15.2 Compatibility

Target browsers:
- Google Chrome.
- Microsoft Edge.
- Mozilla Firefox.

Target resolution:
- Minimum 1280 × 720.
- Recommended 1920 × 1080.

The game is primarily designed for desktop.

## 15.3 Offline Capability

After the game has loaded and its required assets are cached, the core single-player experience should be playable offline.

Use an appropriate caching strategy, such as a service worker or PWA implementation, if offline support is included.

## 15.4 Security

- Do not execute arbitrary operating system commands.
- Do not expose browser APIs to simulated terminal commands.
- Do not allow virtual browser navigation to arbitrary external websites.
- Do not execute untrusted challenge code using `eval` or `Function`.
- Use safe parsers and controlled challenge logic.
- Keep the virtual filesystem isolated from real user files.
- Do not claim client-side flag validation is tamper-proof.

---

# 16. FUNCTIONAL REQUIREMENTS

| ID | Feature | Priority |
|---|---|---|
| FR-01 | Main Menu | Must |
| FR-02 | New Game | Must |
| FR-03 | Continue Game | Must |
| FR-04 | Player Movement | Must |
| FR-05 | Camera System | Must |
| FR-06 | Collision System | Must |
| FR-07 | Interaction System | Must |
| FR-08 | NPC Dialogue | Must |
| FR-09 | Hint System | Must |
| FR-10 | Inventory | Must |
| FR-11 | Journal | Must |
| FR-12 | Virtual Computer | Must |
| FR-13 | Virtual Terminal | Must |
| FR-14 | Virtual Filesystem | Must |
| FR-15 | Virtual Browser | Must |
| FR-16 | CTF Engine | Must |
| FR-17 | Flag System | Must |
| FR-18 | Door Progression | Must |
| FR-19 | IndexedDB Save | Must |
| FR-20 | Combat System | Should |
| FR-21 | Enemy AI | Should |
| FR-22 | Boss Fight | Should |
| FR-23 | Optional Challenges | Should |
| FR-24 | Secret Rooms | Should |
| FR-25 | Achievement System | Could |
| FR-26 | Hidden Ending | Could |
| FR-27 | Audio | Could |
| FR-28 | Settings | Should |

---

# 17. MVP SCOPE

## 17.1 MVP Goal

Build a complete vertical slice consisting of the Prologue and Chapter 1.

The MVP must demonstrate that the core game loop works from beginning to end.

## 17.2 MVP Features

- Main menu.
- Player movement.
- Top-down map.
- Collision.
- Camera.
- Interactive objects.
- NPC dialogue.
- Environmental hints.
- Inventory.
- Journal.
- Computer desktop.
- Virtual terminal.
- Virtual filesystem.
- Base64 challenge.
- Flag validation.
- Door unlocking.
- IndexedDB save system.

## 17.3 MVP Exclusions

Do not implement yet:
- All five chapters.
- Full enemy roster.
- Final boss.
- Advanced network analyzer.
- Advanced binary analyzer.
- Full achievement system.
- Hidden ending.

These features are implemented after the MVP foundation is stable.

---

# 18. ACCEPTANCE CRITERIA

The MVP is considered complete when:

1. The player can start a new game.
2. The player can move in the environment.
3. Collision works correctly.
4. The player can interact with objects.
5. NPC dialogue works.
6. The player can discover clues.
7. Evidence can be collected.
8. The journal records discoveries.
9. The player can open a virtual computer.
10. The terminal accepts supported commands.
11. The virtual filesystem returns correct file contents.
12. The player can decode Base64 content.
13. The correct flag is accepted.
14. Incorrect flags are rejected.
15. A correct flag unlocks the next area.
16. The game automatically saves progress.
17. The player can reload and continue.
18. No critical runtime errors remain.
19. Production build succeeds.
20. All MVP gameplay flows have been manually tested.

---

# 19. DEVELOPMENT ROADMAP

## Phase 1 — Foundation

- Initialize Next.js.
- Configure TypeScript.
- Install Phaser.js.
- Configure Tailwind CSS.
- Establish project architecture.
- Integrate React and Phaser lifecycle.

**Deliverable:** Working project foundation.

## Phase 2 — Game World

- Create Phaser scene.
- Create player.
- Implement movement.
- Implement collision.
- Implement camera.
- Create first map.

**Deliverable:** Playable top-down environment.

## Phase 3 — Interaction Systems

- Interactive objects.
- NPCs.
- Dialogue.
- Hint system.
- Inventory.
- Journal.

**Deliverable:** Functional exploration gameplay.

## Phase 4 — NEXUS OS

- Desktop interface.
- Window manager.
- Terminal.
- Virtual filesystem.
- File Explorer.
- Browser.

**Deliverable:** Functional virtual computer.

## Phase 5 — CTF Engine

- Modular challenge architecture.
- Base64 challenge.
- Flag validation.
- Progression.
- Door unlocking.

**Deliverable:** Complete Chapter 1 challenge loop.

## Phase 6 — Persistence

- IndexedDB.
- Autosave.
- Continue game.
- Save versioning.

**Deliverable:** Persistent single-player experience.

## Phase 7 — Combat Foundation

- Player health.
- Enemy system.
- Attack mechanics.
- Projectiles.
- Dodge.
- Checkpoints.

**Deliverable:** Functional combat system.

## Phase 8 — Additional Chapters

Implement Chapters 2–5 sequentially.

Each chapter must have:
- Unique map.
- Unique environmental clues.
- Unique evidence.
- Unique challenge mechanics.
- Story progression.
- Optional challenge.

**Deliverable:** Complete main campaign.

## Phase 9 — Final Boss

- Boss arena.
- Three combat phases.
- Attack patterns.
- Challenge integration.
- Ending sequence.

**Deliverable:** Complete final encounter.

## Phase 10 — Polish and Release

- UI polish.
- Audio.
- Animation.
- Performance optimization.
- Bug fixing.
- Full playthrough testing.
- Offline capability testing.

**Deliverable:** Release candidate.

---

# 20. PROJECT STRUCTURE

Suggested structure:

```text
nexus-the-last-protocol/
│
├── public/
│   └── assets/
│       ├── sprites/
│       ├── tilesets/
│       ├── maps/
│       └── audio/
│
├── src/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── game/
│   │   └── settings/
│   │
│   ├── components/
│   │   ├── game/
│   │   ├── computer/
│   │   ├── terminal/
│   │   ├── browser/
│   │   ├── inventory/
│   │   ├── journal/
│   │   └── dialogue/
│   │
│   ├── game/
│   │   ├── config/
│   │   ├── scenes/
│   │   ├── entities/
│   │   ├── systems/
│   │   ├── objects/
│   │   ├── combat/
│   │   └── events/
│   │
│   ├── challenges/
│   │   ├── crypto/
│   │   ├── forensics/
│   │   ├── web/
│   │   ├── network/
│   │   └── reverse/
│   │
│   ├── virtual-os/
│   │   ├── terminal/
│   │   ├── filesystem/
│   │   ├── browser/
│   │   ├── analyzer/
│   │   └── applications/
│   │
│   ├── data/
│   │   ├── chapters/
│   │   ├── dialogues/
│   │   ├── evidence/
│   │   └── challenges/
│   │
│   ├── lib/
│   │   ├── storage/
│   │   ├── progression/
│   │   └── utilities/
│   │
│   └── types/
│
├── docs/
│   ├── PRD.md
│   ├── GAME_DESIGN.md
│   └── TECHNICAL_DESIGN.md
│
└── package.json
```

The structure may be adjusted when necessary, but maintain clear separation of responsibilities.

---

# 21. RISKS AND MITIGATION

| Risk | Impact | Mitigation |
|---|---|---|
| Too many features | Development delays | Prioritize MVP |
| Simulated tools feel shallow | Reduced educational value | Implement real internal data processing |
| Large game maps | Performance problems | Modular maps and asset loading |
| Difficult challenges become frustrating | Player abandonment | Progressive hints and fair clue design |
| Client-side flag manipulation | No competitive integrity | Accept as single-player limitation |
| Complex boss mechanics | Development complexity | Build combat foundation first |
| Excessive procedural assets | Inconsistent visual quality | Use reusable pixel-art sprites and tilesets |
| Save corruption | Lost progress | Versioning and data validation |

---

# 22. PRODUCT SUCCESS CRITERIA

The product should be considered successful when:

- Players can complete the main story without external tools.
- All five CTF categories have meaningful in-game mechanics.
- The virtual computer applications process actual challenge data.
- Exploration is necessary for solving challenges.
- The game provides a challenging but fair experience.
- The final boss combines combat and cybersecurity knowledge.
- The game can save and restore progress locally.
- The game does not require external servers or databases.
- The main campaign has approximately 4–6 hours of first-playthrough content.
- Optional challenges and secrets provide additional replay value.

---

# 23. FINAL PRODUCT DEFINITION

NEXUS: THE LAST PROTOCOL is a fully client-side, single-player cybersecurity adventure game.

It combines:
- Top-down exploration.
- Story-driven investigation.
- Digital evidence analysis.
- Virtual operating system.
- Simulated hacking.
- Five CTF categories.
- Real-time combat.
- Multi-phase final boss.
- Secret rooms.
- Optional challenges.
- Hidden ending.

The game must feel like an actual adventure game with cybersecurity as its core gameplay mechanic.

It must not become a static quiz application disguised as a game.

**Primary development priority:**

Build a polished Prologue and Chapter 1 first. Establish stable architecture, functional virtual computer systems, meaningful challenge mechanics, and persistent local saves before expanding into the remaining chapters.

**End of PRD.**