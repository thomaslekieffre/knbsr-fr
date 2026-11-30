#!/bin/sh
# Compile les petits outils Swift (OCR, correcteur, détourage) utilisés par les scripts de capture.
# macOS uniquement (frameworks Vision / AppKit). Les binaires ne sont pas versionnés.
# Usage : sh tools/game-capture/build.sh
set -e
cd "$(dirname "$0")"
swiftc -O ocr/ocr.swift -o ocr/ocr             # OCR Vision (fr-FR + en-US)
swiftc -O ocr/ocr2.swift -o ocr/ocr2           # OCR Vision, langues en 1er argument (seconde lecture)
swiftc -O ocr/spell.swift -o ocr/spell         # correcteur orthographique macOS (mots inconnus)
swiftc -O cutout/cutout.swift -o cutout/cutout     # détourage simple
swiftc -O cutout/cutout2.swift -o cutout/cutout2   # détourage grand visuel + portrait
echo "Outils compilés dans $(pwd)"
