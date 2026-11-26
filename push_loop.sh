#!/usr/bin/env bash
# Sync text.txt to GitHub roughly once a second.
#
# A push round-trip is ~2s, so this pushes as fast as the network allows and
# only when text.txt actually changed. It never overlaps pushes: each cycle
# finishes before the next begins. Stop with Ctrl-C.
set -u
cd "$(dirname "$0")" || exit 1
export GIT_AUTHOR_NAME=Claude GIT_AUTHOR_EMAIL=noreply@anthropic.com
export GIT_COMMITTER_NAME=Claude GIT_COMMITTER_EMAIL=noreply@anthropic.com

INTERVAL="${1:-1}"
while true; do
    git add text.txt
    if ! git diff --cached --quiet; then
        git commit -q -m "Update console log $(date -u +%H:%M:%S)"
        git push -q origin HEAD || echo "push failed, will retry next cycle" >&2
    fi
    sleep "$INTERVAL"
done
