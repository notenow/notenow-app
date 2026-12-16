#!/bin/sh
# Runs every test. Needs Node and Playwright (set NODE_PATH so Node can find "playwright").
# Run from anywhere: sh tests/run-all.sh      Shows only problems; ends with ALL PASSED or SOME FAILED.
cd "$(dirname "$0")/.." || exit 1
node tools/make-precache.js --check || exit 1
node tests/unit.mjs || exit 1
python3 -m http.server 8765 >/dev/null 2>&1 &
SERVER=$!
sleep 1
FAIL=0
for t in browser browser2 browser3 browser4 browser5 browser6 browser7 browser8 browser9 browser10 browser11 browser12 browser13 browser14 browser15 browser16 browser17 browser18 browser19 browser20 browser21 browser22 browser23 browser24 browser25 browser26 browser27 browser28 browser29 browser30 browser31 browser32 browser33 browser34 browser35 browser36 browser37; do
  echo "== $t"
  node "tests/$t.js" > /tmp/notenow-$t.log 2>&1 || FAIL=1
  grep -v '^PASS' "/tmp/notenow-$t.log"
done
kill $SERVER
[ $FAIL = 0 ] && echo "ALL PASSED" || { echo "SOME FAILED"; exit 1; }
