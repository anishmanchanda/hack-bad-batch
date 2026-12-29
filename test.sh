#!/bin/sh
cd -P "$(dirname "$0")" || exit 1
status=0
node --preserve-symlinks --preserve-symlinks-main tests/match.test.js || status=1
node --preserve-symlinks --preserve-symlinks-main tests/scan.test.js || status=1
node --preserve-symlinks --preserve-symlinks-main --test tests/review-match.test.js tests/review-page.test.js || status=1
sh check-data.sh || status=1
node --preserve-symlinks --preserve-symlinks-main tests/marks.js || status=1
exit "$status"
