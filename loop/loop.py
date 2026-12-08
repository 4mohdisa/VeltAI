import os, re, sys, json, time, uuid, subprocess, requests
from pathlib import Path
import anthropic

REPO = Path(os.environ["LUME_REPO"])
PHASE = os.environ.get("LOOP_PHASE", "")  # empty is the design phase, phase2 is backend wiring and simulator testing
SUFFIX = f"_{PHASE}" if PHASE else ""
BRANCH = os.environ.get("LOOP_BRANCH") or (f"loop/{PHASE}" if PHASE else "loop/design-match")
LOOP_DIR = Path(__file__).resolve().parent
BRIEF = (LOOP_DIR / f"MANAGER_BRIEF{SUFFIX}.md").read_text()
NOTES_PATH = LOOP_DIR / f"NOTES{SUFFIX}.md"
HANDOVER_PATH = LOOP_DIR / f"HANDOVER{SUFFIX}.md"
ROWS_FILE = os.environ.get("ROWS_FILE") or ("PHASE2_ROWS.md" if PHASE else "DESIGN_GAP_ANALYSIS.md")
LOG_PATH = LOOP_DIR / "loop.log"
LOCK_PATH = LOOP_DIR / "loop.lock"
PAUSE_PATH = LOOP_DIR / "PAUSE"  # create this file to hold the loop, delete it to resume
STOP_PATH = LOOP_DIR / "STOP"  # makes the restart wrapper exit as well
STOP_ASK_HOUR = int(os.environ.get("STOP_ASK_HOUR", "-1"))  # local hour for the daily "should I stop?" message
USAGE_PATH = LOOP_DIR / "usage.json"  # manager tokens used today, survives restarts
DAILY_TOKEN_CAP = int(os.environ.get("DAILY_TOKEN_CAP", "2500000"))  # manager tokens per day, send /more on Telegram to add 1,000,000
TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
CHAT_ID = os.environ["TELEGRAM_CHAT_ID"]
MODEL = os.environ.get("MANAGER_MODEL", "claude-haiku-5-5")
MAX_ROUNDS = int(os.environ.get("MAX_ROUNDS", "500"))
HANDOVER_EVERY = int(os.environ.get("HANDOVER_EVERY", "15"))  # Claude Code prompts per session
PUSH_EVERY = int(os.environ.get("PUSH_EVERY", "5"))  # rounds between pushes of the loop branch
CHECKPOINT_EVERY = int(os.environ.get("CHECKPOINT_EVERY", "15"))  # rounds between full test suite runs
ASK_TIMEOUT = int(os.environ.get("ASK_TIMEOUT_MIN", "15")) * 60  # wait this long for an answer, then move on
SUMMARY_HOURS = [int(h) for h in os.environ.get("SUMMARY_HOURS", "7").split(",")]  # local hours for the summary message
CLAUDE_TIMEOUT = 60 * 60  # 1 hour per Claude Code run
INIT_PROMPT = (
    "Analyze this repository and create CLAUDE.md in the repo root, the same as the /init command does. "
    "Cover: what the project is, the stack, how to run the app, the type check and the tests (including how to run tests for a single file), "
    "the folder structure, the main architecture, and the code style and naming conventions you can see. "
    "Then add a section called Loop rules with: work only on the loop/design-match branch and never push or merge; "
    "the design source of truth is the design/ folder and DESIGN_GAP_ANALYSIS.md; one surface or component per task; "
    "do not change onboarding behaviour or the backend; reuse shared components and design tokens; "
    "no dead code, debug logs or TODOs; run the type check and only the tests for changed files; "
    "end every task with a report in the format DONE, CHECKED, BLOCKED, NEXT. "
    "Keep it under 150 lines. Do not change any other files."
)
LIMIT_PATTERN = re.compile(r"usage limit|limit reached|rate limit|hit your .{0,40}limit|5-hour limit|weekly limit", re.I)
JEV_KEY = os.environ.get("TYPESAFE_API_KEY")  # optional: without it the Jev checks are skipped
JEV_URL = "https://api.typesafe.ai/v1/systemone"
JEV_MODEL = os.environ.get("JEV_MODEL", "jev-latest")
JEV_THRESHOLD = float(os.environ.get("JEV_THRESHOLD", "0.8"))  # how sure Jev must be before a check counts
JEV_PROMPT_QUESTIONS = {
    "multiple_tasks": {"type": "noul", "instructions": "The prompt asks for more than one screen or component to be built or changed."},
    "vague": {"type": "noul", "instructions": "The prompt uses vague wording such as improve, polish, clean up or make better, instead of saying exactly what to change."},
}
JEV_REPORT_QUESTIONS = {
    "overclaims": {"type": "noul", "instructions": "The report says a screen has been verified or fully matches the design."},
    "failed_checks": {"type": "noul", "instructions": "The report says the type check or tests failed, or were not run."},
    "out_of_scope": {"type": "noul", "instructions": "The report says files outside the named task were changed, such as backend code or onboarding logic."},
    "unfinished": {"type": "noul", "instructions": "The report says the task is only partly done."},
}
JEV_REPORT_FLAGS = {
    "overclaims": "It claims a screen is verified. Rows must say built, not verified, because Isa verifies.",
    "failed_checks": "The type check or tests failed or were not run.",
    "out_of_scope": "Files outside the named task may have been changed.",
    "unfinished": "The task looks only partly done.",
}
JEV_DECISION_QUESTIONS = {
    "next_action": {
        "type": "choice",
        "instructions": "Given the notes and the latest report, what should the loop do next?",
        "criteria": {
            "run": "There is a clear, small UI task to build next that needs nothing from Isa.",
            "ask": "The next step needs something only Isa can do, or a real product or UX decision from him.",
            "stop": "Every design row is built, or only tasks that need Isa remain, or something dangerous happened.",
        },
    },
    "last_task_done": {"type": "noul", "instructions": "The latest report shows the task was completed and the type check passed."},
    "risk": {
        "type": "score",
        "instructions": "How risky is it to keep building without checking with Isa?",
        "criteria": ["Safe to continue", "Some risk, keep tasks small", "High risk, something may be broken or the loop may be going in circles"],
    },
}
LIMIT_RETRIES = 30  # how many times to wait out a usage limit before giving up on one task

client = anthropic.Anthropic()
API = f"https://api.telegram.org/bot{TOKEN}"

def log(msg):
    with open(LOG_PATH, "a") as f:
        f.write(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}\n")
    print(msg)

def tg_send(text):
    try:
        requests.post(f"{API}/sendMessage", json={"chat_id": CHAT_ID, "text": text[:4000]}, timeout=30)
    except Exception as e:
        log(f"Telegram send failed: {e}")

QUIET = os.environ.get("QUIET", "1") != "0"  # QUIET=0 brings back a message for every event
ASK_LIMIT = int(os.environ.get("ASK_LIMIT", "3"))  # most questions sent to Isa per day
EVENTS = []  # problems the loop handled by itself, counted in the daily report
URGENT_SENT = {}
LAST_STOP = {"text": ""}

def notify(text, urgent=False, key=None, cooldown=6 * 3600):
    # Quiet mode: only urgent things reach Telegram, each at most once per cooldown. The rest goes to the log and the daily report.
    if not QUIET:
        tg_send(text)
        return
    if not urgent:
        EVENTS.append(text[:160])
        log("(not sent to Telegram) " + text[:300].replace("\n", " "))
        return
    k = key or text[:40]
    if time.time() - URGENT_SENT.get(k, 0) < cooldown:
        log("(urgent, already sent recently) " + text[:200].replace("\n", " "))
        return
    URGENT_SENT[k] = time.time()
    tg_send(text)

def tg_confirm(offset):
    # Tell Telegram these updates have been read, so they are not delivered a second time
    try:
        requests.get(f"{API}/getUpdates", params={"offset": offset, "timeout": 0}, timeout=30)
    except Exception:
        pass

def tg_wait_reply(max_seconds):
    # Skip anything already waiting, then poll for a new reply from Isa. Returns None on timeout.
    r = requests.get(f"{API}/getUpdates", params={"timeout": 0}, timeout=30).json()
    offset = (r["result"][-1]["update_id"] + 1) if r.get("result") else None
    deadline = time.time() + max_seconds
    while time.time() < deadline:
        params = {"timeout": 50}
        if offset:
            params["offset"] = offset
        try:
            r = requests.get(f"{API}/getUpdates", params=params, timeout=70).json()
        except Exception:
            time.sleep(10)
            continue
        for u in r.get("result", []):
            offset = u["update_id"] + 1
            m = u.get("message", {})
            if str(m.get("chat", {}).get("id")) == str(CHAT_ID) and m.get("text"):
                tg_confirm(offset)
                if m["text"].startswith("/"):
                    handle_command(m["text"])
                    if STOP_PATH.exists():
                        return None
                    continue
                return m["text"]
    return None

def tg_collect_messages():
    # Picks up anything Isa sent since the last check, including answers that came after the wait timed out
    try:
        r = requests.get(f"{API}/getUpdates", params={"timeout": 0}, timeout=30).json()
    except Exception:
        return ""
    results = r.get("result", [])
    if not results:
        return ""
    texts = []
    for u in results:
        m = u.get("message", {})
        if str(m.get("chat", {}).get("id")) == str(CHAT_ID) and m.get("text"):
            if m["text"].startswith("/"):
                handle_command(m["text"])
            else:
                texts.append(m["text"])
    tg_confirm(results[-1]["update_id"] + 1)
    return "\n".join(texts)

def rows_counts():
    # Counts the table rows in DESIGN_GAP_ANALYSIS.md. A row is built once it says BUILT or EXACT.
    try:
        lines = (REPO / ROWS_FILE).read_text().splitlines()
    except Exception:
        return None
    rows = [l for l in lines if l.startswith("|") and re.search(r"DIFFERENT|PARTIAL|BUILT|EXACT", l)]
    return sum(1 for l in rows if re.search(r"BUILT|EXACT", l)), len(rows)

def rows_progress():
    c = rows_counts()
    return f"{c[0]} of {c[1]} rows built" if c else "progress unknown"

def rows_all_built():
    c = rows_counts()
    return bool(c and c[1] and c[0] == c[1])

def load_usage():
    try:
        d = json.loads(USAGE_PATH.read_text())
        if d.get("date") == time.strftime("%Y-%m-%d"):
            return d
    except Exception:
        pass
    return {"date": time.strftime("%Y-%m-%d"), "tokens": 0, "bonus": 0}

def add_usage(tokens):
    d = load_usage()
    d["tokens"] += tokens
    USAGE_PATH.write_text(json.dumps(d))

def add_round():
    d = load_usage()
    d["rounds"] = d.get("rounds", 0) + 1
    USAGE_PATH.write_text(json.dumps(d))

def over_cap():
    d = load_usage()
    return d["tokens"] >= DAILY_TOKEN_CAP + d["bonus"]

def handle_command(text):
    # Remote control from Telegram. Only messages from Isa's chat ever reach this.
    cmd = text.strip().split()[0].lower().split("@")[0]
    if cmd == "/pause":
        PAUSE_PATH.touch()
        tg_send("Paused. The current round finishes first. Send /resume to continue.")
    elif cmd == "/resume":
        PAUSE_PATH.unlink(missing_ok=True)
        tg_send("Resuming.")
    elif cmd == "/stop":
        STOP_PATH.touch()
        tg_send("Stopping after the current round. The restart wrapper exits too, so start it again from the Mac to continue.")
    elif cmd == "/more":
        d = load_usage()
        d["bonus"] += 1000000
        USAGE_PATH.write_text(json.dumps(d))
        tg_send("Added 1,000,000 tokens to today's cap.")
    elif cmd == "/status":
        d = load_usage()
        paused = "Paused. " if PAUSE_PATH.exists() else ""
        tg_send(f"{rows_progress()}. {paused}Manager tokens today: {d['tokens']:,} of {DAILY_TOKEN_CAP + d['bonus']:,}.")
    elif cmd == "/report":
        tg_send(build_report())
    else:
        tg_send("Commands: /status (quick check), /report (full report now), /pause, /resume, /stop, /more (adds 1,000,000 tokens to today's cap).")

def maybe_ask_stop(stats):
    # Once a day at STOP_ASK_HOUR: tell Isa the loop keeps running unless he replies /stop
    now = time.localtime()
    key = (now.tm_yday, "stop-ask")
    if now.tm_hour != STOP_ASK_HOUR or stats.get("stop_ask_key") == key:
        return
    stats["stop_ask_key"] = key
    tg_send(f"It is {STOP_ASK_HOUR}:00. I keep running unless you reply /stop. {rows_progress()}. A stopped loop starts again by itself at 1am.")

def acquire_lock():
    # Only one loop at a time, so the 1am auto-start does nothing if you already started it
    if LOCK_PATH.exists():
        try:
            pid = int(LOCK_PATH.read_text().strip())
            os.kill(pid, 0)  # raises if that process is gone
            return False
        except (ValueError, ProcessLookupError, PermissionError):
            pass  # stale lock from a crashed run
    LOCK_PATH.write_text(str(os.getpid()))
    return True

def release_lock():
    if LOCK_PATH.exists():
        LOCK_PATH.unlink()

def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, capture_output=True, text=True)

def ignore_runtime_files():
    # Keep the loop's own log, lock and pause files out of git without touching the repo's .gitignore
    path = Path(git("rev-parse", "--git-path", "info/exclude").stdout.strip())
    if not path.is_absolute():
        path = REPO / path
    existing = path.read_text() if path.exists() else ""
    missing = [p for p in ("loop/loop.log", "loop/loop.lock", "loop/PAUSE", "loop/last_bad_reply.txt", "loop/STOP", "loop/usage.json") if p not in existing.splitlines()]
    if missing:
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "a") as f:
            f.write(("\n" if existing and not existing.endswith("\n") else "") + "\n".join(missing) + "\n")

def setup_branch():
    # Single workspace: the loop lives on its own branch so main is never touched
    current = git("rev-parse", "--abbrev-ref", "HEAD").stdout.strip()
    if current != BRANCH:
        # Untracked files (such as the loop folder on the first run) travel with the checkout, so only edits to tracked files block the switch
        if git("status", "--porcelain", "--untracked-files=no").stdout.strip():
            return False, f"Repo is on {current} with uncommitted changes. Commit or stash them, then the loop can start."
        exists = git("rev-parse", "--verify", BRANCH).returncode == 0
        r = git("checkout", BRANCH) if exists else git("checkout", "-b", BRANCH)
        if r.returncode != 0:
            return False, f"Could not switch to {BRANCH}: {r.stderr.strip()}"
        return True, f"Switched to {BRANCH}."
    # Already on the loop branch. A stop mid-round can leave half-finished edits, so save them as a recovery commit.
    if git("status", "--porcelain").stdout.strip():
        git("add", "-A")
        git("commit", "-m", "loop recovery: edits left from an interrupted round")
        return True, f"On {BRANCH}. Saved leftover edits from an interrupted round as a recovery commit."
    return True, f"On {BRANCH}."

def startup_check():
    # Catch a broken setup now, with a Telegram message, instead of failing silently overnight
    problems = []
    if not PHASE and not (REPO / "design").is_dir():
        problems.append("The design folder is missing. Export the design from Claude Design into design/ in the repo and commit it.")
    try:
        r = subprocess.run(["claude", "--version"], capture_output=True, text=True, timeout=60, env=CLAUDE_ENV)
        if r.returncode != 0:
            problems.append("Claude Code did not run. Check that claude works in Terminal.")
    except Exception:
        problems.append("Claude Code was not found. Check that claude works in Terminal and the PATH in the launchd file.")
    try:
        r = subprocess.run(["claude", "-p", "reply with the single word ok"], capture_output=True, text=True, timeout=180, env=CLAUDE_ENV)
        if "ok" not in (r.stdout or "").lower():
            problems.append("Claude Code is not logged in to your subscription. Run claude in Terminal and use /login. The loop never gives it the API key.")
    except Exception:
        pass
    if not git("remote").stdout.strip():
        problems.append("The repo has no git remote, so pushes to GitHub would fail.")
    return problems

def commit_round(label):
    # One commit per round so every round can be reviewed or reverted on its own
    if git("status", "--porcelain").stdout.strip():
        git("add", "-A")
        git("commit", "-m", f"loop {label}")

def push_branch():
    # Only ever pushes the loop branch, never main
    r = git("push", "-u", "origin", BRANCH)
    if r.returncode != 0:
        log(f"Push failed: {r.stderr.strip()}")
        notify(f"Push of {BRANCH} failed, the loop continues locally: {r.stderr.strip()[:300]}")
        return False
    return True

def limit_wait_seconds(text):
    # Some limit messages end with a reset time as a unix timestamp. If not, check again in 20 minutes.
    m = re.search(r"\|(\d{10})", text)
    if m:
        return max(60, min(int(m.group(1)) - int(time.time()) + 60, 6 * 3600))
    # Newer messages say "resets 4:40am (Australia/Adelaide)": wait until the next time the Mac's clock shows that time.
    m = re.search(r"resets\s+(\d{1,2})(?::(\d{2}))?\s*([ap]m)", text, re.I)
    if m:
        hour = int(m.group(1)) % 12 + (12 if m.group(3).lower() == "pm" else 0)
        minute = int(m.group(2) or 0)
        now = time.localtime()
        target = time.mktime((now.tm_year, now.tm_mon, now.tm_mday, hour, minute, 0, 0, 0, -1))
        if target <= time.time():
            target += 24 * 3600
        return max(60, min(int(target - time.time()) + 120, 8 * 3600))
    return 20 * 60

# Claude Code must use your Claude subscription login. If ANTHROPIC_API_KEY is passed to it, it bills the API instead.
CLAUDE_ENV = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN")}

# Body figure rows (37 to 39) can use a stronger model on the Claude subscription (Isa, 7 Dec 2026).
# BODY_MODELS is a comma list tried in order; a model the plan does not have is dropped and the next is tried.
BODY_MODELS = [m.strip() for m in os.environ.get("BODY_MODELS", "").split(",") if m.strip()]
BODY_ROW_PATTERN = re.compile(r"\b[Rr]ows?\s*(37|38|39)\b|BodyFigure")
BAD_MODEL_PATTERN = re.compile(r"model.{0,120}(not found|not available|invalid|does not exist|may not exist|not supported|unknown|no access|not have access)|(invalid|unknown) model|issue with the selected model", re.I)

def body_model_for(prompt):
    return BODY_MODELS[0] if BODY_MODELS and BODY_ROW_PATTERN.search(prompt or "") else None

class Session:
    # One continuous Claude Code conversation, resumed by session id
    def __init__(self):
        self.id = str(uuid.uuid4())
        self.prompts = 0
        self.started = False

    def run(self, prompt):
        for attempt in range(LIMIT_RETRIES):
            cmd = ["claude", "-p", prompt, "--dangerously-skip-permissions"]
            cmd += ["--resume", self.id] if self.started else ["--session-id", self.id]
            model = body_model_for(prompt)
            while True:
                full = cmd + (["--model", model] if model else [])
                result = subprocess.run(full, cwd=REPO, capture_output=True, text=True, timeout=CLAUDE_TIMEOUT, env=CLAUDE_ENV)
                text = (result.stdout + ("\n" + result.stderr if result.returncode else "")).strip()
                if model and result.returncode != 0 and BAD_MODEL_PATTERN.search(text):
                    log(f"Model {model} is not available on this plan, trying the next one")
                    BODY_MODELS.remove(model)
                    model = body_model_for(prompt)
                    continue
                if model:
                    log(f"Body row ran on model {model}")
                break
            if LIMIT_PATTERN.search(text) and (result.returncode != 0 or len(text) < 400):
                seconds = limit_wait_seconds(text)
                log(f"Usage limit hit, sleeping {seconds // 60} minutes")
                if attempt == 0:
                    notify(f"Claude Code usage limit reached. Pausing about {seconds // 60} minutes, then retrying the same task.")
                time.sleep(seconds)
                continue
            self.started = True
            self.prompts += 1
            return text
        return "BLOCKED: Claude Code usage limit did not reset after many retries."

def handover(session):
    # Ask the old session for a summary, save it, then return a fresh session seeded with it
    ask = (
        "Write a handover summary for a fresh session that continues this work. Include: what is built so far "
        f"and which {ROWS_FILE} rows are now built; the surface or component in progress, if any; "
        "file paths that matter; decisions made and why; gotchas or problems spotted but not fixed. "
        "Plain text, under 400 words. Do not change any files."
    )
    summary = session.run(ask)
    HANDOVER_PATH.write_text(summary)
    commit_round("handover summary")
    push_branch()
    new = Session()
    seed = (
        "You are continuing work on the Lume UI match from a previous session that was ended to keep context clean. "
        "Here is its handover summary:\n\n" + summary +
        "\n\nDo not change any files yet. Reply with one line confirming you have read this."
    )
    new.run(seed)
    new.prompts = 0  # the seed message does not count towards the next handover
    return new

def blocked_text(report):
    m = re.search(r"^\s*BLOCKED:\s*(.*)$", report or "", re.I | re.M)
    if not m:
        return ""
    t = m.group(1).strip().lower()
    if not t or t.startswith(("none", "nothing", "n/a")):
        return ""
    return t[:80]

def check_stuck(report, state):
    # Same blocker twice in a row means the task is stuck, so park it instead of burning rounds
    t = blocked_text(report)
    if not t:
        state["text"], state["streak"] = "", 0
        return None
    if t == state["text"]:
        state["streak"] += 1
    else:
        state["text"], state["streak"] = t, 1
    if state["streak"] >= 2:
        state["text"], state["streak"] = "", 0
        return (
            "The same blocker came back twice in a row. Record that task under Blocked on Isa in the notes, "
            "do not retry it, and pick the next surface that does not depend on it."
        )
    return None

def notes_section(name):
    text = NOTES_PATH.read_text()
    start = text.find(f"## {name}")
    if start == -1:
        return "(none)"
    end = text.find("\n## ", start + 3)
    body = text[start:end] if end != -1 else text[start:]
    parts = body.split("\n", 1)
    return (parts[1].strip() if len(parts) > 1 else "") or "(none)"

PENDING_DECISIONS = []  # decisions the manager made without asking, reported in the next summary
USAGE = {"in": 0, "out": 0}  # manager tokens used, so the cost is visible

def build_report():
    d = load_usage()
    commits = len([l for l in git("log", "--since=midnight", "--oneline").stdout.splitlines() if l.strip()])
    decided = "\n".join(PENDING_DECISIONS[-8:]) or "(none)"
    state = "PAUSED. " if PAUSE_PATH.exists() else ""
    said = f"\nLast stop note from the manager: {LAST_STOP['text']}\n" if LAST_STOP["text"] else ""
    return (
        f"{state}Lume daily report, {time.strftime('%a %d %b')}\n"
        f"Progress: {rows_progress()}.\n"
        f"Today: {d.get('rounds', 0)} rounds, {commits} commits, manager tokens {d['tokens']:,} of {DAILY_TOKEN_CAP + d['bonus']:,}.\n"
        f"Problems it fixed by itself: {len(EVENTS)}.\n{said}\n"
        f"Done recently:\n{notes_section('Done')[-700:]}\n\n"
        f"Needs you (it carries on without you):\n{notes_section('Blocked on Isa')[:700]}\n\n"
        f"Decided on its own:\n{decided}\n\n"
        "It keeps running. /status for a quick check, /report for this message, /stop to end it."
    )

def maybe_send_summary(stats):
    # One report a day, sent the first time the loop is awake after the SUMMARY_HOURS hour (Mac local time)
    now = time.localtime()
    key = (now.tm_yday, now.tm_hour)
    if now.tm_hour < min(SUMMARY_HOURS) or stats["last_key"] == key:
        return
    stats["last_key"] = key
    d = load_usage()
    if d.get("reported"):
        return  # already sent today, even if the loop restarted
    d["reported"] = True
    USAGE_PATH.write_text(json.dumps(d))
    tg_send(build_report())
    stats["rounds"] = 0
    PENDING_DECISIONS.clear()
    EVENTS.clear()

def add_note(note, text):
    return f"{note} {text}" if note else text

def jev(state, questions):
    # Fast, calibrated yes/no checks from Jev (TypeSafe). Returns None if Jev is off or fails, so the loop never depends on it.
    if not JEV_KEY:
        return None
    try:
        r = requests.post(
            JEV_URL,
            headers={"Authorization": f"Bearer {JEV_KEY}"},
            json={"model": JEV_MODEL, "state": state, "questions": questions},
            timeout=30,
        )
        r.raise_for_status()
        return r.json()["answers"]
    except Exception as e:
        log(f"Jev check failed, continuing without it: {e}")
        return None

def prompt_problems(prompt):
    # Hard rules are checked in code. Jev handles the judgement calls.
    problems = []
    steps = len(re.findall(r"^\s*\d+[.)]\s", prompt, re.M))
    if steps > 5:
        problems.append(f"It has {steps} numbered steps and the maximum is 5.")
    if not PHASE and "design/" not in prompt:
        problems.append("It does not name the matching design/ file.")
    if BRANCH not in prompt:
        problems.append(f"It does not say to work only on the {BRANCH} branch.")
    if "DONE" not in prompt or "NEXT" not in prompt:
        problems.append("It does not end with the DONE, CHECKED, BLOCKED, NEXT report.")
    answers = jev(prompt, JEV_PROMPT_QUESTIONS)
    if answers:
        if answers.get("multiple_tasks", {}).get("noul", 0) >= JEV_THRESHOLD:
            problems.append("It asks for more than one screen or component. Keep it to one.")
        if answers.get("vague", {}).get("noul", 0) >= JEV_THRESHOLD:
            problems.append("It uses vague wording. Say exactly what to change.")
    return problems

def report_flags(report):
    answers = jev(report[-6000:], JEV_REPORT_QUESTIONS)
    if not answers:
        return []
    return [text for name, text in JEV_REPORT_FLAGS.items() if answers.get(name, {}).get("noul", 0) >= JEV_THRESHOLD]

def jev_signals(report, isa_reply):
    # Jev reads the notes and the latest report and gives calibrated signals for the manager to weigh
    state = {
        "notes": NOTES_PATH.read_text()[-15000:],
        "latest_report": (report or "(none yet)")[-6000:],
        "isa_reply": isa_reply or "(none)",
    }
    return jev(state, JEV_DECISION_QUESTIONS)

def format_signals(a):
    lines = []
    na = a.get("next_action")
    if na:
        probs = ", ".join(f"{k} {v:.0%}" for k, v in sorted(na["probabilities"].items(), key=lambda kv: -kv[1]))
        lines.append(f"Next action: {probs} (confidence {na['confidence']:.2f})")
    done = a.get("last_task_done")
    if done:
        lines.append(f"Last task completed cleanly: {done['noul']:.0%} likely")
    risk = a.get("risk")
    if risk:
        lines.append(f"Risk of continuing without Isa: {risk['score']:.1f} on a 0 to 2 scale, 2 meaning high (confidence {risk['confidence']:.2f})")
    return "\n".join(lines)

def jev_rank_tasks(plan, report):
    # Jev scores the manager's candidate tasks. Returns None if Jev is off or the plan has no usable candidates.
    cands = plan.get("candidates")
    chosen = plan.get("chosen")
    if not JEV_KEY or not isinstance(cands, list) or len(cands) < 2 or chosen not in range(1, min(len(cands), 3) + 1):
        return None
    state = {"notes": NOTES_PATH.read_text()[-12000:], "latest_report": (report or "(none yet)")[-4000:]}
    question = {"best_task": {
        "type": "choice",
        "instructions": "Which candidate should be built next? Prefer the task that closes the most unbuilt design rows, needs nothing from Isa, and is the smallest and safest.",
        "criteria": {f"task{i + 1}": str(c)[:300] for i, c in enumerate(cands[:3])},
    }}
    answers = jev(state, question)
    return answers.get("best_task") if answers else None

def reconsider_task(plan, report, isa_reply, note, signals):
    # If Jev is strongly sure another candidate task is better, the manager looks once more and keeps the final say
    if not plan or plan.get("action") != "run":
        return plan
    try:
        best = jev_rank_tasks(plan, report)
        if not best:
            return plan
        pick = best["choice"]
        conf = best["probabilities"].get(pick, 0)
        if pick == f"task{plan['chosen']}" or conf < JEV_THRESHOLD:
            return plan
        title = plan["candidates"][int(pick[4:]) - 1]
    except Exception as e:
        log(f"Jev task ranking skipped: {e}")
        return plan
    log(f"Jev prefers {pick} at {conf:.2f}, manager chose task{plan['chosen']}")
    extra = (
        f"Jev ranked a different task first. It put {conf:.0%} on this one: {title}. "
        "Look again. Keep your pick only for a concrete reason in the notes or report that Jev cannot see, and write that reason in the notes. "
        "Reply in the same JSON format."
    )
    second = ask_manager_with_retry(report, isa_reply, add_note(note, extra), signals)
    return second or plan

def reconsider(plan, signals, report, isa_reply, note):
    # If Jev is strongly sure of a different action, ask the manager once to look again. The manager keeps the final say.
    if not plan or not signals:
        return plan
    na = signals.get("next_action")
    if not na:
        return plan
    action = plan.get("action")
    jev_action = na["choice"]
    conf = na["probabilities"].get(jev_action, 0)
    if jev_action == action or conf < JEV_THRESHOLD:
        return plan
    log(f"Jev disagrees: manager chose {action}, Jev chose {jev_action} at {conf:.2f}")
    extra = (
        f"Jev, a second opinion model, disagrees with your choice of {action}. It put {conf:.0%} on {jev_action}. "
        "Look again. Keep your choice only if you can see a concrete reason in the notes or report that Jev cannot, and say why in the notes."
    )
    second = ask_manager_with_retry(report, isa_reply, add_note(note, extra), signals)
    return second or plan

def ask_manager(report, isa_reply=None, note=None, signals=None):
    notes = NOTES_PATH.read_text()
    content = f"NOTES:\n{notes}\n\nLATEST CLAUDE CODE REPORT:\n{report or '(none yet, first round)'}"
    if HANDOVER_PATH.exists():
        content += f"\n\nLATEST HANDOVER SUMMARY:\n{HANDOVER_PATH.read_text()}"
    if note:
        content += f"\n\nLOOP NOTE:\n{note}"
    if isa_reply:
        content += f"\n\nISA REPLIED ON TELEGRAM:\n{isa_reply}"
    if signals:
        content += f"\n\nJEV SIGNALS (a calibrated second opinion, advisory only):\n{format_signals(signals)}"
    resp = client.messages.create(
        model=MODEL, max_tokens=16000, system=BRIEF,
        messages=[{"role": "user", "content": content}],
    )
    if getattr(resp, "stop_reason", "") == "max_tokens":
        raise ValueError("The manager reply was cut off because it was too long")
    usage = getattr(resp, "usage", None)
    if usage:
        USAGE["in"] += getattr(usage, "input_tokens", 0) or 0
        USAGE["out"] += getattr(usage, "output_tokens", 0) or 0
        add_usage((getattr(usage, "input_tokens", 0) or 0) + (getattr(usage, "output_tokens", 0) or 0))
    # Newer models can return thinking blocks first, so join only the text blocks
    text = "".join(b.text for b in resp.content if getattr(b, "type", "") == "text").strip()
    try:
        # raw_decode reads the first complete JSON object and ignores anything after it
        obj, _ = json.JSONDecoder(strict=False).raw_decode(text[text.find("{"):])
        return obj
    except Exception:
        (LOOP_DIR / "last_bad_reply.txt").write_text(text)  # saved so the failure can be inspected
        raise

LAST_ERROR = ""

def ask_manager_with_retry(report, isa_reply, note, signals=None):
    global LAST_ERROR
    # One bad API response should not end an overnight run
    for attempt in range(1, 4):
        try:
            extra = note
            if attempt > 1:
                extra = add_note(note, "Your last reply was cut off or was not valid JSON. Keep the notes under 600 words by merging repeats and dropping finished items, keep the prompt short, and reply with valid JSON only.")
            return ask_manager(report, isa_reply, extra, signals)
        except Exception as e:
            LAST_ERROR = str(e)
            log(f"Manager error (attempt {attempt}): {e}")
            time.sleep(60 * attempt)
    return None

def main():
    ignore_runtime_files()
    if "--dry-run" in sys.argv:
        ok, msg = setup_branch()
        problems = startup_check()
        check = "Startup check passed." if not problems else "Startup problems: " + " ".join(problems)
        tg_send(f"Lume loop dry run: Telegram is working. Git check: {msg} {check}")
        return
    if not acquire_lock():
        print("Another loop is already running. Exiting.")
        return
    try:
        run_loop()
    finally:
        release_lock()

def run_loop():
    ok, msg = setup_branch()
    if not ok:
        notify(f"Lume loop not started: {msg}", urgent=True, key="startup")
        return
    problems = startup_check()
    if problems:
        notify("Lume loop not started. Setup problems:\n" + "\n".join(problems), urgent=True, key="startup")
        return
    notify(f"Lume loop started. {msg}")
    session = Session()
    if not (REPO / "CLAUDE.md").exists():
        notify("No CLAUDE.md yet. Asking Claude Code to create one from the repo, so every session starts with the project rules.")
        session.run(INIT_PROMPT)
        session.prompts = 0  # this setup prompt does not count towards the next handover
        commit_round("init CLAUDE.md")
    report, isa_reply, note = None, None, None
    stats = {"rounds": 0, "last_key": None}
    stuck_state = {"text": "", "streak": 0}
    rewrites = 0  # how many times in a row a prompt was sent back for a rewrite
    manager_fails = 0  # how many rounds in a row the manager failed all 3 attempts
    held = ""  # anything Isa wrote while the loop was paused
    for round_no in range(1, MAX_ROUNDS + 1):
        capped_told = False
        held = (held + "\n\n" + tg_collect_messages()).strip()  # also runs any /commands Isa sent
        while True:
            if STOP_PATH.exists():
                push_branch()
                tg_send("Loop stopped. Start it again from the Mac when you want to continue.")
                return
            if PAUSE_PATH.exists() or over_cap():
                if over_cap() and not capped_told:
                    capped_told = True
                    notify("Daily manager token cap reached. Pausing until tomorrow. Send /more to add 1,000,000 tokens today.", urgent=True, key="cap", cooldown=20 * 3600)
                maybe_send_summary(stats)
                time.sleep(30)
                held = (held + "\n\n" + tg_collect_messages()).strip()
                continue
            break
        maybe_send_summary(stats)
        maybe_ask_stop(stats)
        late, held = held, ""  # late answers, or any instruction Isa sent while the loop was working
        if late:
            isa_reply = (isa_reply + "\n\n" if isa_reply else "") + "Isa sent this on Telegram while the loop was working:\n" + late
        if round_no % CHECKPOINT_EVERY == 0:
            note = add_note(note, "This round is a checkpoint. Make the next task one thing only: run the full type check and the full app test suite, change no files, and report any failures.")
        if len(NOTES_PATH.read_text()) > 9000:
            note = add_note(note, "The notes file is too long. Rewrite it in under 600 words: merge repeated items into one line each and delete finished work.")
        signals = jev_signals(report, isa_reply)
        plan = ask_manager_with_retry(report, isa_reply, note, signals)
        plan = reconsider(plan, signals, report, isa_reply, note)
        plan = reconsider_task(plan, report, isa_reply, note, signals)
        if plan is None:
            manager_fails += 1
            if manager_fails >= 4:
                notify(f"Manager failed 4 rounds in a row, so the loop is stopping. Last error: {LAST_ERROR[:300]}", urgent=True, key="manager_dead")
                push_branch()
                return
            notify(f"Manager failed 3 times in a row. Last error: {LAST_ERROR[:300]}\nWaiting 15 minutes, then trying again ({manager_fails} of 4).")
            time.sleep(900)
            continue
        manager_fails = 0
        isa_reply, note = None, None
        for d in (plan.get("decisions") or [])[:5]:
            PENDING_DECISIONS.append(f"- {str(d)[:200]}")
            with open(LOOP_DIR / "DECISIONS_LOG.md", "a") as f:
                f.write(f"- {time.strftime('%Y-%m-%d %H:%M')} {d}\n")
        NOTES_PATH.write_text(plan.get("notes") or NOTES_PATH.read_text())
        action = plan.get("action")
        log(f"Round {round_no}: {action}")
        if action == "stop":
            commit_round(f"round {round_no} stop")
            push_branch()
            LAST_STOP["text"] = str(plan.get("reason", ""))[:400]
            notify(f"Loop stopped: {plan.get('reason', '')}", urgent=rows_all_built(), key="stopped", cooldown=24 * 3600)
            if rows_all_built():
                STOP_PATH.touch()
            else:
                log("Rows are still unbuilt, waiting 30 minutes before asking the manager again.")
                for _ in range(60):
                    time.sleep(30)
                    tg_collect_messages()
                    if STOP_PATH.exists():
                        break
            return
        if action == "run":
            problems = prompt_problems(plan.get("prompt", ""))
            if problems and rewrites < 2:  # after 2 rejections it runs anyway, so a strict check can never freeze the loop
                rewrites += 1
                note = add_note(note, "Your last prompt was rejected before it ran: " + " ".join(problems) + " Rewrite it and fix every point.")
                log(f"Prompt rejected: {problems}")
                notify("Prompt rejected by the strictness check. Asking the manager to rewrite it.")
                continue
            rewrites = 0
        if action == "ask":
            asks = load_usage().get("asks", 0)
            if asks >= ASK_LIMIT:
                isa_reply = None
                note = add_note(note, f"Isa has already been asked {ASK_LIMIT} questions today and reads only one report a day. Do not ask. Decide yourself with the defaults in the brief, record the decision in decisions, and park anything that truly needs him under Blocked on Isa.")
                log("Question not sent: daily question limit reached.")
                report = None
                continue
            d = load_usage()
            d["asks"] = asks + 1
            USAGE_PATH.write_text(json.dumps(d))
            tg_send(f"Question from the loop (I will wait {ASK_TIMEOUT // 60} minutes, then carry on with other work):\n\n{plan.get('question', '')}")
            isa_reply = tg_wait_reply(ASK_TIMEOUT)
            if isa_reply is None:
                note = add_note(note, (
                    "Isa did not answer your last question in time. Record that task under Blocked on Isa in the notes, "
                    "do not ask the same question again, and pick the next surface that does not depend on the answer. "
                    "Only use action ask again if every remaining task needs Isa."
                ))
                notify("No answer yet. Parking that task and moving on to other work. Reply any time and I will pass it on.")
            report = None
            continue
        try:
            report = session.run(plan["prompt"])
        except subprocess.TimeoutExpired:
            report = "BLOCKED: Claude Code run timed out after 1 hour."
        commit_round(f"round {round_no}")
        log(f"Report: {report[-1500:]}")
        add_round()
        stats["rounds"] += 1
        flags = report_flags(report)
        if flags:
            note = add_note(note, "An automatic check flagged the last report: " + " ".join(flags) + " Deal with this before moving on.")
            notify("Check flagged the last report: " + " ".join(flags))
        stuck = check_stuck(report, stuck_state)
        if stuck:
            note = add_note(note, stuck)
            notify("The same blocker came back twice. Parking that task and moving on.")
        if round_no % PUSH_EVERY == 0:
            push_branch()
        if session.prompts >= HANDOVER_EVERY:
            log(f"{HANDOVER_EVERY} prompts in this session. Writing a handover summary and starting a fresh session.")
            try:
                session = handover(session)
                note = add_note(note, "A handover just happened. Claude Code now knows only the handover summary. Name files fully in the next prompt.")
                log("Fresh session started with the handover summary.")
            except Exception as e:
                notify(f"Handover failed, the loop is stopping. It will try again at the next auto-start: {e}", urgent=True, key="handover_failed")
                return
    push_branch()
    notify(f"Reached the {MAX_ROUNDS} round limit, pausing. It will continue at the next auto-start.")

if __name__ == "__main__":
    main()
