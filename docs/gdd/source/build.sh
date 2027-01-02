#!/bin/bash
# Builds the Word file of the GDD, and the PDF through Pages, which only
# exists on a Mac. Elsewhere, save the PDF from Word.
set -euo pipefail
cd "$(dirname "$0")"

name="GDD Fase A - 2a iteracao"
word="$(cd .. && pwd)/$name.docx"
pdf="$(cd .. && pwd)/$name.pdf"

[ -d node_modules/docx ] || npm install --no-audit --no-fund --no-package-lock
node report.js "$word"
# Word refuses some files with folder entries inside the zip.
zip -qd "$word" '*/' || true

if ! open -Ra Pages 2>/dev/null; then
	echo "Pages is not installed, so the PDF was not updated."
	exit 0
fi
open -g -a Pages
sleep 6
osascript - "$word" "$pdf" <<'SCRIPT'
on run paths
	set source to POSIX file (item 1 of paths)
	set target to POSIX file (item 2 of paths)
	tell application "Pages"
		set report to open source
		delay 4
		export report to target as PDF
		close report saving no
	end tell
end run
SCRIPT
