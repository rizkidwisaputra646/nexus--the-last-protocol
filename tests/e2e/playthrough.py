import os
import json, re, sys, time
from playwright.sync_api import sync_playwright

errs = []
def log(m): print(m, flush=True)

def idb_save(pg):
    return pg.evaluate("""() => new Promise((res) => {
      const r = indexedDB.open('nexus-the-last-protocol');
      r.onsuccess = () => { const g = r.result.transaction('saves').objectStore('saves').get('autosave');
        g.onsuccess = () => res(g.result ? JSON.stringify(g.result) : null); g.onerror = () => res(null); };
      r.onerror = () => res(null); })""")

def state(pg):
    pg.wait_for_timeout(2600)  # position flush (1.5s) + autosave debounce (0.7s)
    raw = idb_save(pg)
    return json.loads(raw) if raw else None

def hold_until(pg, key, text, timeout=9000):
    pg.keyboard.down(key)
    try:
        pg.wait_for_selector(f"text={text}", timeout=timeout)
    except Exception:
        pg.screenshot(path="/tmp/shots/fail.png"); raise
    finally:
        pg.keyboard.up(key)
    pg.wait_for_timeout(120)

def hold(pg, key, ms):
    pg.keyboard.down(key); pg.wait_for_timeout(ms); pg.keyboard.up(key); pg.wait_for_timeout(120)

def align_y(pg, target):
    for _ in range(3):
        y = state(pg)["state"]["player"]["y"]
        dy = target - y
        if abs(dy) < 5: return y
        hold(pg, "s" if dy > 0 else "w", int(abs(dy) / 130 * 1000))
    return state(pg)["state"]["player"]["y"]

def align_x(pg, target):
    for _ in range(3):
        x = state(pg)["state"]["player"]["x"]
        dx = target - x
        if abs(dx) < 4: return x
        hold(pg, "d" if dx > 0 else "a", int(abs(dx) / 130 * 1000))
    return state(pg)["state"]["player"]["x"]

def term(pg, cmd):
    pg.fill("[data-testid=terminal-input]", cmd)
    pg.press("[data-testid=terminal-input]", "Enter")
    pg.wait_for_timeout(150)

def term_out(pg):
    return pg.inner_text("[data-testid=terminal-output]")

def shot(pg, name):
    # optional visual review: NEXUS_SHOTS=1 takes a 720p screenshot into /tmp/shots, then restores the small test viewport
    if not os.environ.get("NEXUS_SHOTS"): return
    pg.set_viewport_size({"width":1280,"height":720}); pg.wait_for_timeout(900)
    pg.screenshot(path=f"/tmp/shots/v_{name}.png")
    pg.set_viewport_size({"width":640,"height":360}); pg.wait_for_timeout(700)

def check(cond, msg):
    log(("PASS  " if cond else "FAIL  ") + msg)
    if not cond:
        check.failed += 1
check.failed = 0

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width":640,"height":360})
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(f"PAGEERROR: {e}"))
    pg.goto("http://localhost:8765/")
    pg.wait_for_selector("text=THE LAST PROTOCOL")
    check(pg.is_disabled("text=Continue"), "Continue disabled with no save")

    # ---- settings: rebind interact to F ----
    pg.click("text=Settings")
    pg.click("button:has-text('E') >> nth=0") if False else None
    row = pg.locator("div", has_text="Interact").locator("button").last
    pg.locator("div.flex.items-center.justify-between", has_text="Interact").locator("button").click()
    pg.keyboard.press("f")
    check(pg.locator("div.flex.items-center.justify-between", has_text="Interact").locator("button").inner_text() == "F", "Interact rebound to F")
    pg.click("text=Back")

    # ---- new game ----
    pg.click("text=New Game")
    pg.wait_for_selector("canvas", timeout=15000)
    pg.wait_for_selector("[data-testid=loading]", state="detached", timeout=30000)
    pg.wait_for_selector("text=NARRATION")
    pg.keyboard.press("Enter"); pg.wait_for_selector("text=Move with WASD")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=NARRATION", state="detached")

    # ---- collision: walk into the west wall ----
    hold(pg, "a", 3000)
    s = state(pg)
    x = s["state"]["player"]["x"]
    check(36 <= x <= 48, f"west wall blocks the player (x={x:.1f}, start was 112)")
    s0y = s["state"]["player"]["y"]

    # ---- Maya ----
    hold_until(pg, "d", "Talk to Maya") if False else None
    hold(pg, "d", 1550)
    hold_until(pg, "w", "Talk to Maya")
    check(pg.inner_text("[data-testid=interact-key]") == "F" and "Talk to Maya" in pg.inner_text("[data-testid=interact-label]"), "Interaction bubble shows the rebound key cap [F] and the label")
    pg.keyboard.press("e"); pg.wait_for_timeout(400)
    check(not pg.is_visible("text=MAYA SANTOSO"), "Old key E no longer interacts")
    pg.keyboard.press("f"); pg.wait_for_selector("text=MAYA SANTOSO")
    pg.keyboard.press("2"); pg.wait_for_selector("text=north-west corner")
    check(True, "Maya dialogue choice works")
    pg.keyboard.press("Enter"); pg.keyboard.press("3")
    pg.wait_for_selector("text=MAYA SANTOSO", state="detached")
    check(pg.is_visible("text=Find Adrian's workstation"), "Objective advanced after talking to Maya")

    # ---- Rafi ----
    hold(pg, "d", 600)           # Maya (solid NPC) stands directly east: the player must not pass through her
    x = state(pg)["state"]["player"]["x"]
    check(x <= 259, f"NPC collision: player stopped west of Maya (x={x:.0f})")
    hold(pg, "w", 300)
    x = align_x(pg, 520)         # closed-loop: independent of frame rate
    check(505 <= x <= 535, f"aligned with the column leading to Rafi (x={x:.0f})")
    hold_until(pg, "w", "Talk to Rafi", 15000)
    pg.keyboard.press("f"); pg.wait_for_selector("text=Don't bother with the lab door")
    pg.keyboard.press("1"); pg.wait_for_selector("text=office cat")
    pg.keyboard.press("Enter"); pg.keyboard.press("3")
    pg.wait_for_selector("text=Don't bother with the lab door", state="detached")

    # ---- Pinboard ----
    hold(pg, "a", 300)
    hold(pg, "w", 1500)
    hold_until(pg, "a", "Look at the pinboard")
    pg.keyboard.press("f"); pg.wait_for_selector("text=BISCUIT")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=Evidence acquired: Team Photo")
    check(True, "Pinboard grants evidence + toast")

    # ---- Adrian's workstation: wrong password then right ----
    hold_until(pg, "a", "Use Adrian's workstation", 15000)
    pg.keyboard.press("f"); pg.wait_for_selector("[data-testid=login-password]")
    pg.fill("[data-testid=login-password]", "password123"); pg.press("[data-testid=login-password]", "Enter")
    check(pg.is_visible("text=Authentication failed."), "Wrong password rejected")
    pg.fill("[data-testid=login-password]", "biscuit2019"); pg.press("[data-testid=login-password]", "Enter")
    pg.wait_for_selector("[data-testid=terminal-input]")
    check(pg.is_visible("text=Read the incident report"), "Login success updates the objective")

    term(pg, "ls")
    check("messages" in term_out(pg) and "reports" in term_out(pg), "ls lists adrian's home")
    term(pg, "cat /lab/challenge.txt")
    check("Permission denied" in term_out(pg), "Adrian's account cannot read /lab (permissions)")
    term(pg, "cat messages/final_message.txt")
    check("rot13" in term_out(pg), "Final message readable")
    term(pg, "cd reports"); term(pg, "cat incident_report.enc")
    check("INCIDENT REPORT" not in term_out(pg), "Encrypted report is unreadable as-is")
    check(not pg.is_visible("text=Evidence acquired: Incident Report"), "Not solved by just reading the file")
    term(pg, "rot13 incident_report.enc")
    check("INCIDENT REPORT NC-0412" in term_out(pg), "rot13 reveals the report")
    pg.wait_for_selector("text=Challenge solved: The Scrambled Report")
    check(True, "Prologue challenge completes from real terminal output")
    pg.keyboard.press("Escape"); pg.wait_for_selector("[data-testid=desktop]", state="detached")

    # ---- drawer -> keycard ----
    hold_until(pg, "d", "Open Adrian's drawer")
    pg.keyboard.press("f"); pg.wait_for_selector("text=senior-level keycard")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=Key item acquired: Adrian's Keycard")

    # ---- locked lab door first, then unlock ----
    hold_until(pg, "d", "Talk to Rafi", 6000) if False else None
    hold(pg, "d", 5000)           # along the north wall until the plant blocks the way
    hold(pg, "s", 1450)           # down to the lab-door row
    hold_until(pg, "d", "Use the card reader", 6000)
    pg.keyboard.press("f"); pg.wait_for_selector("text=The bolts retract")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=Chapter 1: The Missing File")
    check(True, "Keycard opens the lab door; chapter advances to 1")

    # ---- through the door, collect lab notes ----
    y = align_y(pg, 200)          # line up with the door row (interaction reach is generous)
    check(188 <= y <= 210, f"player aligned with door row (y={y:.0f})")
    hold(pg, "d", 900)
    hold(pg, "w", 700)
    hold_until(pg, "d", "Read sticky note", 8000)
    pg.keyboard.press("f"); pg.wait_for_selector("text=ENCODING, not encryption")
    pg.keyboard.press("Enter")
    hold_until(pg, "d", "Use laboratory workstation", 12000)
    pg.keyboard.press("f"); pg.wait_for_selector("[data-testid=terminal-input]")
    check(pg.is_visible("text=Decode challenge.txt"), "Lab terminal opens without a password; objective updates")

    # ---- the Base64 challenge itself ----
    term(pg, "ls"); check("challenge.txt" in term_out(pg) and ".vault_note" not in term_out(pg), "ls hides dotfiles")
    term(pg, "ls -a"); check(".vault_note" in term_out(pg), "ls -a reveals hidden files")
    term(pg, "file challenge.txt")
    term(pg, "cat challenge.txt")
    term(pg, "clear")
    term(pg, "base64 -d challenge.txt")
    out = term_out(pg)
    m = re.search(r"FLAG: (NCS\{[^}]+\})", out)
    check(bool(m), "base64 -d reveals the flag line")
    flag = m.group(1) if m else "NCS{x}"
    term(pg, "echo persisted > ~/test.txt")

    pg.click("button[aria-label='Open Flag Portal']")
    pg.wait_for_selector("[data-testid=flag-input]")
    pg.fill("[data-testid=flag-input]", "not a flag"); pg.press("[data-testid=flag-input]", "Enter")
    check("Invalid format" in pg.inner_text("[data-testid=flag-result]"), "Malformed flag -> format error")
    pg.fill("[data-testid=flag-input]", "NCS{wrong_guess}"); pg.press("[data-testid=flag-input]", "Enter")
    check("Incorrect flag" in pg.inner_text("[data-testid=flag-result]"), "Wrong flag rejected")
    check(not pg.is_visible("text=Challenge solved: The Missing File"), "Wrong flag gives no reward")
    pg.click("text=Request hint 1 of 3 >> nth=0")
    check(pg.is_visible("text=Hint 1:"), "Hint reveals")
    pg.fill("[data-testid=flag-input]", flag); pg.press("[data-testid=flag-input]", "Enter")
    check("Flag accepted" in pg.inner_text("[data-testid=flag-result]"), "Correct flag accepted")
    pg.wait_for_selector("text=A door has been unlocked")
    pg.fill("[data-testid=flag-input]", flag); pg.press("[data-testid=flag-input]", "Enter")
    check("Already collected" in pg.inner_text("[data-testid=flag-result]"), "Resubmitting gives no second reward")
    pg.screenshot(path="/tmp/shots/03_flag_portal.png")
    pg.keyboard.press("Escape"); pg.wait_for_selector("[data-testid=desktop]", state="detached")

    # ---- archive door is now open: walk in and finish ----
    x = align_x(pg, 944)          # centre of the archive door (tile 29)
    check(935 <= x <= 953, f"player aligned with archive door (x={x:.0f})")
    hold(pg, "s", 1500)
    hold_until(pg, "s", "Use archive workstation", 9000)
    pg.keyboard.press("f"); pg.wait_for_selector("[data-testid=terminal-input]")
    check(pg.is_visible("text=Chapter 2: Analyze the evidence"), "Archive workstation starts Chapter 2 and its objective")

    # ---- Chapter 2: forensics with real tools ----
    term(pg, "file image.png"); check("PNG image data" in term_out(pg), "file identifies the image by its signature")
    term(pg, "stat image.png"); check("Created: 2026-03-14 02:41:07" in term_out(pg), "stat shows the metadata")
    term(pg, "clear"); term(pg, "strings image.png")
    b64 = next((l for l in term_out(pg).split("\n") if len(l) > 60 and re.fullmatch(r"[A-Za-z0-9+/=]+", l.strip())), "")
    check(bool(b64), "strings recovers the hidden Base64 from the image")
    term(pg, "clear"); term(pg, f"echo {b64.strip()} | base64 -d")
    check("NCS{trace_<session>}" in term_out(pg) and "sid7731" not in term_out(pg), "decoded message gives instructions, not the answer")
    term(pg, "clear"); term(pg, "grep delete system.log")
    big = next((l for l in term_out(pg).split("\n") if "count=312" in l), "")
    sid = re.search(r"SID-\d+", big).group(0) if big else "SID-0"
    term(pg, "clear"); term(pg, f"grep {sid} system.log")
    check("NEXUS_ADMIN" in term_out(pg), "grep traces the session back to NEXUS_ADMIN")
    pg.wait_for_selector("text=Evidence acquired: Lead: NEXUS_ADMIN")
    term(pg, "unzip deleted_files.zip -d out")
    pg.click("button[aria-label='Open Flag Portal']"); pg.wait_for_selector("[data-testid=flag-input]")
    pg.fill("[data-testid=flag-input]", "NCS{trace_sid7704}"); pg.press("[data-testid=flag-input]", "Enter")
    check("Incorrect flag" in pg.inner_text("[data-testid=flag-result]"), "Decoy session flag rejected")
    pg.fill("[data-testid=flag-input]", "NCS{trace_" + sid.lower().replace("-", "") + "}"); pg.press("[data-testid=flag-input]", "Enter")
    check("Flag accepted" in pg.inner_text("[data-testid=flag-result]"), "Chapter 2 flag accepted")
    pg.wait_for_selector("text=A door has been unlocked")
    pg.keyboard.press("Escape"); pg.wait_for_selector("[data-testid=desktop]", state="detached")

    # ---- walk to the newly unlocked IT room ----
    align_y(pg, 622)
    hold(pg, "d", 4500)           # east along the row below the shelves until the wall
    y = align_y(pg, 592)          # door row
    check(580 <= y <= 604, f"aligned with the IT door row (y={y:.0f})")
    hold_until(pg, "d", "Use the IT console", 12000)
    check(True, "Walked through the unlocked IT door to the IT console")
    pg.keyboard.press("f"); pg.wait_for_selector("[data-testid=terminal-input]")
    check(pg.is_visible("text=Chapter 3: Use the Browser"), "IT console starts Chapter 3 and its objective")

    # ---- Chapter 3: web exploitation in the in-game browser ----
    term(pg, "cat /it/dev_notes.txt"); check("debug flag" in term_out(pg), "developer notes are environmental clues")
    pg.click("button[aria-label='Open Browser']"); pg.wait_for_selector("[data-testid=browser-address]")
    def visit(url):
        pg.fill("[data-testid=browser-address]", url); pg.press("[data-testid=browser-address]", "Enter"); pg.wait_for_timeout(300)
    def page_text():
        return pg.inner_text("[data-testid=page-content]")
    visit("http://example.com")
    check(pg.is_visible("text=This site can’t be reached"), "Real websites do not resolve (isolation)")
    visit("nexus.local"); check("NexaCore Internal Gateway" in page_text(), "Home page renders")
    check("TODO(dev)" not in page_text(), "HTML comments are not rendered")
    pg.click("[data-testid=browser-source]"); check("TODO(dev)" in pg.inner_text("[data-testid=page-source]"), "View Source shows the developer comment")
    pg.click("[data-testid=browser-source]")
    pg.click("[data-testid=browser-devtools]"); pg.click("text=History")
    check("debug=1" in pg.inner_text("[data-testid=history-list]"), "Browser history is an environmental clue")
    visit("nexus.local/old-docs"); check("ENDPOINT REFERENCE" in page_text(), "Legacy documentation page")
    visit("nexus.local/api/status"); check("backup" not in page_text(), "No leak without the debug parameter")
    visit("nexus.local/api/status?debug=1"); check("/backup/gateway.bak" in page_text(), "debug=1 leaks the backup path")
    visit("nexus.local/backup/gateway.bak")
    pw = re.search(r"admin_password=(\S+)", page_text()).group(1); user = re.search(r"admin_user=(\S+)", page_text()).group(1)
    visit("nexus.local/login")
    pg.fill("input[aria-label=username]", user); pg.fill("input[aria-label=password]", "not-the-password"); pg.click("input[type=submit]"); pg.wait_for_timeout(300)
    check("Invalid credentials" in page_text(), "Wrong password rejected by the login form")
    visit("nexus.local/admin"); check("403" in page_text(), "Admin console is closed without a session")
    visit("nexus.local/login")
    pg.fill("input[aria-label=username]", user); pg.fill("input[aria-label=password]", pw); pg.click("input[type=submit]"); pg.wait_for_timeout(300)
    check("Welcome" in page_text(), "Login with the leaked credentials works")
    pg.click("text=Open the operator console"); pg.wait_for_timeout(300)
    check("AUTONOMOUS FACILITY INTELLIGENCE" in page_text(), "Operator console reached")
    pg.click("text=Cookies"); shot(pg, "browser_admin")
    flag3 = re.search(r"FLAG: (NCS\{[^}]+\})", page_text()).group(1)
    pg.click("text=Cookies"); check("session" in pg.inner_text("[data-testid=cookie-panel]") or pg.input_value("input[aria-label='Value of cookie session']") != "", "DevTools shows the session cookie")
    pg.click("button[aria-label='Open Flag Portal']"); pg.wait_for_selector("[data-testid=flag-input]")
    pg.fill("[data-testid=flag-input]", flag3); pg.press("[data-testid=flag-input]", "Enter")
    check("Flag accepted" in pg.inner_text("[data-testid=flag-result]"), "Chapter 3 flag accepted")
    pg.wait_for_selector("text=A door has been unlocked")
    pg.keyboard.press("Escape"); pg.wait_for_selector("[data-testid=desktop]", state="detached")

    # ---- walk to the newly unlocked Network Operation Center ----
    align_y(pg, 560)
    x = align_x(pg, 1616)         # centre of the NOC door column (tile 50)
    check(1600 <= x <= 1632, f"aligned with the NOC door (x={x:.0f})")
    hold(pg, "w", 2600)
    hold_until(pg, "w", "Use the NOC console", 12000)
    pg.keyboard.press("f"); pg.wait_for_selector("text=NETWORK OPERATION CENTER")
    shot(pg, "noc_dialog")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=END OF THIS BUILD")
    check(True, "Walked through the unlocked NOC door and reached the honest end-of-build message")
    pg.keyboard.press("Enter")

    # ---- UI panels ----
    pg.keyboard.press("i"); pg.wait_for_selector("button[aria-label='Archive Access Token']")
    check(pg.is_visible("button[aria-label=\"Adrian's Keycard\"]"), "Inventory shows collected items as icon slots")
    check(pg.is_visible("button[aria-label='Operator Console Banner']") and pg.is_visible("button[aria-label='Operator Session']"), "Chapter 3 evidence (NEXUS is an AI) and the operator session are in the inventory")
    pg.click("button[aria-label='Archive Access Token']")
    check(pg.is_visible("text=unlocks the sealed archive room"), "Selecting a slot shows the item description")
    pg.keyboard.press("Escape")
    pg.keyboard.press("j"); pg.wait_for_selector("text=Journal")
    pg.click("text=Flags"); check(pg.is_visible(f"text={flag}"), "Journal flag tab shows captured flag")
    pg.keyboard.press("Escape")

    # ---- persistence ----
    s = state(pg)
    saved_flags = s["state"]["obtainedFlags"]
    check(flag in saved_flags, "Autosave contains the captured flag")
    check("persisted" in idb_save(pg), "Autosave contains the player-created file in the VFS")
    pg.reload(); pg.wait_for_selector("text=THE LAST PROTOCOL")
    pg.wait_for_function("() => !document.evaluate(\"//button[text()='Continue']\", document, null, 9, null).singleNodeValue.disabled")
    pg.click("text=Continue")
    pg.wait_for_selector("canvas"); pg.wait_for_timeout(1200)
    check(pg.is_visible("text=End of this build"), "Continue restores the objective")
    pg.keyboard.press("i"); pg.wait_for_selector("button[aria-label='Archive Access Token']")
    check(True, "Continue restores the inventory")
    pg.keyboard.press("Escape")
    pg.screenshot(path="/tmp/shots/05_continued.png")

    check(not errs, f"no console errors ({errs[:3]})")
    b.close()
print("FAILED:", check.failed)
sys.exit(1 if check.failed else 0)
