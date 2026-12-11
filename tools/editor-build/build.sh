#!/bin/sh
# Rebuild the editor bundle. Needs Node. Run from anywhere: sh tools/editor-build/build.sh
cd "$(dirname "$0")" && npm install --no-audit --no-fund && npm run build
