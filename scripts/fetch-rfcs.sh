#!/bin/sh
# Rebuilds the large-context demo corpus: the HTTP RFC series, including the
# obsolete RFC 723x set, so the audit has real superseded requirements to find.
# The corpus itself is not committed (public text, ~2 MB); the report is.
set -eu
DIR="${1:-/tmp/opencode/rfcs}"
mkdir -p "$DIR"
for n in 9110 9111 9112 9113 9114 9218 9204 8942 7230 7231 7232 7233 7234 7235 6265 6266 6750 8246; do
  curl -sf -o "$DIR/rfc$n.txt" "https://www.rfc-editor.org/rfc/rfc$n.txt"
done
echo "corpus ready in $DIR ($(ls "$DIR" | wc -l) RFCs)"
