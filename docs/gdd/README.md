# Game Design Document

This folder holds the GDD report of Group 3, in Word and PDF, written in Portuguese for the course. It describes the app as it is today, so it changes together with the app.

The text lives in `source/report.js`. Change it there and run `docs/gdd/source/build.sh`, which writes the Word file and the PDF again. Do not edit the Word file by hand, because the next build writes over it.

Update the report in the same change whenever a rule, an amount, a screen, a saved field in the progress store or a goal changes. The amounts must match `src/lib/rewards.ts` and `docs/game-rules.md`, and the table in section 7.2 must match `src/stores/progress.ts`. Section 9 says what is built, what is missing and what was left for later. The annex answers the teacher's feedback on the first version, so keep its section numbers right. After a build, look through the PDF for pages left almost empty by a table that no longer fits.
