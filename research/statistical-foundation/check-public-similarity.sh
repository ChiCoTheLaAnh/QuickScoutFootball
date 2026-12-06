#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ $# != 2 ]]; then
  echo "Usage: bash research/statistical-foundation/check-public-similarity.sh <snapshot> <source-csv>" >&2
  exit 2
fi
output=.tmp/similarity-validation
mkdir -p "$output"
V5_PUBLIC_SIMILARITY_OUTPUT="$output/engine.json" npm test -- src/lib/statistics/public-similarity.test.ts
python3 -B research/statistical-foundation/validate_public_similarity.py "$1" "$2" "$output/engine.json" | tee "$output/summary.json"
