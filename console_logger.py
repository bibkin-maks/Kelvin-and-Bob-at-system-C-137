#!/usr/bin/env python3
"""Mirror a console session into text.txt in real time.

Runs a command (default: an interactive bash) under a pseudo-terminal so it
behaves like a real console, and appends everything printed to text.txt as it
happens. Optionally commits and pushes text.txt on a fixed interval.

Usage:
    python3 console_logger.py                 # log an interactive bash
    python3 console_logger.py -- some command # log that command's output
    python3 console_logger.py --push 10 -- ... # also push every 10s

The "screen" here is the console: anything the wrapped program writes to the
terminal is captured verbatim.
"""
import argparse
import os
import pty
import select
import subprocess
import sys
import threading
import time

LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "text.txt")


def pusher(interval, stop):
    """Commit and push text.txt every `interval` seconds until stopped."""
    repo = os.path.dirname(os.path.abspath(__file__))
    env = {**os.environ, "GIT_AUTHOR_NAME": "Claude", "GIT_AUTHOR_EMAIL": "noreply@anthropic.com",
           "GIT_COMMITTER_NAME": "Claude", "GIT_COMMITTER_EMAIL": "noreply@anthropic.com"}
    while not stop.wait(interval):
        subprocess.run(["git", "-C", repo, "add", "text.txt"], env=env)
        changed = subprocess.run(["git", "-C", repo, "diff", "--cached", "--quiet"], env=env).returncode
        if changed:  # non-zero means staged changes exist
            subprocess.run(["git", "-C", repo, "commit", "-q", "-m", "Update console log"], env=env)
            subprocess.run(["git", "-C", repo, "push", "-q", "origin", "HEAD"], env=env)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--push", type=int, metavar="SECONDS",
                    help="commit+push text.txt every SECONDS")
    ap.add_argument("command", nargs=argparse.REMAINDER,
                    help="command to run (after --); default: bash")
    args = ap.parse_args()

    cmd = args.command[1:] if args.command[:1] == ["--"] else args.command
    if not cmd:
        cmd = ["bash"]

    log = open(LOG_PATH, "ab", buffering=0)
    log.write(f"\n===== session start {time.strftime('%Y-%m-%d %H:%M:%S')} : {' '.join(cmd)} =====\n".encode())

    stop = threading.Event()
    if args.push:
        threading.Thread(target=pusher, args=(args.push, stop), daemon=True).start()

    pid, fd = pty.fork()
    if pid == 0:  # child: become the console program
        os.execvp(cmd[0], cmd)
        os._exit(127)

    # parent: shuttle bytes between our stdin/stdout and the pty, teeing output to the log
    try:
        while True:
            rlist, _, _ = select.select([fd, sys.stdin], [], [])
            if fd in rlist:
                try:
                    data = os.read(fd, 4096)
                except OSError:
                    break
                if not data:
                    break
                os.write(sys.stdout.fileno(), data)
                log.write(data)
            if sys.stdin in rlist:
                data = os.read(sys.stdin.fileno(), 4096)
                if data:
                    os.write(fd, data)
    finally:
        stop.set()
        log.write(f"\n===== session end {time.strftime('%Y-%m-%d %H:%M:%S')} =====\n".encode())
        log.close()
        os.waitpid(pid, 0)


if __name__ == "__main__":
    main()
