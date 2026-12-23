#!/bin/sh
# Cuts the Chinese display font down to the characters in src/client/text.js. Run it after changing the Chinese.
# Needs Python with: pip install fonttools brotli
# Font: Chiron GoRound TC Heavy, SIL Open Font License, https://github.com/chiron-fonts/chiron-go-round-tc
set -e
cd "$(dirname "$0")/.."
FONT=${1:-/tmp/ChironGoRoundTC-900H.otf}
[ -f "$FONT" ] || curl -fL -o "$FONT" https://raw.githubusercontent.com/chiron-fonts/chiron-go-round-tc/release/STATIC_OTF/ChironGoRoundTC-900H.otf
node scripts/zh-chars.mjs > src/client/fonts/zh-chars.txt
python3 -m fontTools.subset "$FONT" --text-file=src/client/fonts/zh-chars.txt --flavor=woff2 --layout-features='' --no-hinting --desubroutinize --output-file=src/client/fonts/happy-valley-tc.woff2
ls -l src/client/fonts
