#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
output=.tmp/statistical-foundation/typescript.json
mkdir -p "$(dirname "$output")"
rm -f "$output"
python3 -B -m unittest discover -s research/statistical-foundation
V5_VALIDATION_OUTPUT="$output" npm test -- src/lib/statistics/historical-validation.test.ts
python3 -B research/statistical-foundation/validate.py "$output"
