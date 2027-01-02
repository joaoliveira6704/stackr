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
# Pages works on a copy that is already open, because it can get stuck when the
# script opens the file itself or writes over an old PDF.
work="$(mktemp -d)"
copy="stackr-gdd-$$"
cp "$word" "$work/$copy.docx"
open -g -a Pages "$work/$copy.docx"
sleep 8
osascript - "$copy" "$work/$copy.pdf" <<'SCRIPT'
on run arguments
	set target to POSIX file (item 2 of arguments)
	with timeout of 30 seconds
		tell application "Pages"
			set report to first document whose name starts with (item 1 of arguments)
			export report to target as PDF
			close report saving no
		end tell
	end timeout
end run
SCRIPT
mv "$work/$copy.pdf" "$pdf"
