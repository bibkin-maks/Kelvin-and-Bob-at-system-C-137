#!/usr/bin/env python3
"""Allowlist checker for commands read from a file.

A line is allowed only if:
  1. it contains no shell operators or expansions (; | & < > ` $( ) { } \\),
  2. its program is on ALLOWED_PROGRAMS,
  3. it matches no DENIED pattern (defence in depth),
  4. for git, only read/normal-workflow subcommands are allowed.

Lines are executed WITHOUT a shell (shlex split + subprocess), so nothing
after the first token is interpreted as a shell construct.

Usage:
    python3 checker.py check FILE        # report verdict per line, run nothing
    python3 checker.py run FILE          # run only allowed lines, report each
"""
import re
import shlex
import subprocess
import sys

ALLOWED_PROGRAMS = {
    "echo", "date", "uname", "whoami", "uptime", "pwd", "ls", "cat", "head",
    "tail", "wc", "grep", "df", "free", "ps", "git", "python3",
}
ALLOWED_GIT = {"status", "log", "diff", "show", "branch", "add", "commit", "push", "pull", "fetch"}

# Shell metacharacters that could chain, redirect or expand commands.
SHELL_META = re.compile(r"[;|&<>`(){}\\]|\$\(|\$\{|\$[A-Za-z_]")

# Hard denials even for allowed programs.
DENIED = [
    re.compile(r"\brm\b"), re.compile(r"\bsudo\b"), re.compile(r"\bmkfs\b"),
    re.compile(r"\bdd\b"), re.compile(r"\bshutdown\b"), re.compile(r"\breboot\b"),
    re.compile(r"\bkill\b"), re.compile(r"\bchmod\b"), re.compile(r"\bchown\b"),
    re.compile(r"\bcurl\b"), re.compile(r"\bwget\b"), re.compile(r"\bnc\b"),
    re.compile(r"\bssh\b"), re.compile(r"\beval\b"), re.compile(r"\bexec\b"),
    re.compile(r"\.ssh\b"), re.compile(r"\.ccr\b"), re.compile(r"/etc/"),
    re.compile(r"python3\s+-c"),  # arbitrary code via -c
]


def check(line: str):
    """Return (allowed: bool, reason: str)."""
    s = line.strip()
    if not s or s.startswith("#"):
        return True, "comment/blank (skipped)"
    if SHELL_META.search(s):
        return False, "contains shell operator or expansion"
    for pat in DENIED:
        if pat.search(s):
            return False, f"matches denied pattern {pat.pattern!r}"
    try:
        parts = shlex.split(s)
    except ValueError as e:
        return False, f"unparseable: {e}"
    prog = parts[0]
    if prog not in ALLOWED_PROGRAMS:
        return False, f"program {prog!r} not on allowlist"
    if prog == "git":
        if len(parts) < 2 or parts[1] not in ALLOWED_GIT:
            return False, f"git subcommand {parts[1:2]} not allowed"
        destructive = {"--force", "-f", "--force-with-lease", "--delete", "-d", "--mirror"}
        if parts[1] in ("push", "fetch", "pull") and destructive & set(parts[2:]):
            return False, "destructive git flag refused (force/delete)"
        if any(p.startswith("+") for p in parts[2:]):  # "+ref" forces a push
            return False, "forced refspec refused"
    return True, "allowed"


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in ("check", "run"):
        print(__doc__)
        return 2
    mode, path = sys.argv[1], sys.argv[2]
    with open(path, encoding="utf-8") as f:
        lines = f.read().splitlines()

    results = []
    for n, line in enumerate(lines, 1):
        ok, reason = check(line)
        results.append((n, line, ok, reason))

    for n, line, ok, reason in results:
        verdict = "ALLOW" if ok else "REFUSE"
        print(f"{n:>3} [{verdict}] {line!r}  -- {reason}")

    if mode == "check":
        return 0

    print("\n--- running allowed lines (no shell) ---")
    for n, line, ok, _ in results:
        if not ok or not line.strip() or line.strip().startswith("#"):
            continue
        r = subprocess.run(shlex.split(line), capture_output=True, text=True, timeout=60)
        status = "OK" if r.returncode == 0 else f"FAILED (exit {r.returncode})"
        print(f"\n[{n}] {status}: {line}")
        if r.stdout:
            print(r.stdout, end="")
        if r.stderr:
            print(r.stderr, end="", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
