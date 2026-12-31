# Stackr roadmap

This document turns the Game Design Document (Group 3, phase A) into the work we still need to build. It follows the order we think makes sense, so each phase only depends on the ones before it. The rules in `AGENTS.md` still apply to every step: English everywhere, the quiet Revolut look, money and reward logic kept in one place, and vitest tests in the same change as the feature.

## Where we are today

The app runs on Vue 3, Vue Router, Vite and Tailwind, with json-server reading `db/db.json` as a mock API. Sign up, login with bcrypt hashed passwords, a session kept in the browser, a route guard for private pages and a bare dashboard already work and have tests. The `users` collection already has an `onBoardingDone` flag on the demo account, but nothing reads it yet. Everything about learning, rewards and tracks is still to be built.

## The product in one paragraph

Stackr is a small gamified finance school for young people. A short onboarding quiz sends each user to one of three tracks: Foundation for people starting from zero, Strategist for people who want to invest for the long term, and Arena for risk lovers who need to learn to control risk. Each track has five modules, each module has three short lessons, a five question quiz after each lesson and a practical case at the end. A quiz score of 80% or more unlocks the next lesson. Below that, the user goes back to the lesson, sees the parts linked to their wrong answers highlighted, and tries again. Every activity earns XP, which drives five levels, and Stacks, a virtual currency the user spends on extra content.

## Status

Phases 0 to 8 are built. Each track has five modules in `db.json`, one more than the GDD planned, with three lessons each, a quiz for every lesson and a practical case for every module. The scam challenges, the badges, the days in a row, the weekly ranking, a dashboard for each track, the final challenge and the certificate all work. The rules, with the sums written out, are in `docs/game-rules.md`.

The Strategist diagnostic, saved days that protect the streak, the daily goal, the daily review, savings goals, money missions, the interactive story and Tostão, the character that talks to the user, came in a later round. Badges and certificates are shared as an image. A public link to a certificate is still missing, because it needs a real server.

Three ideas are kept for later: a practice portfolio, a streak shared with a friend and something that grows with the user. The goals below are targets and still need to be measured with real users.

A few decisions were made on the way. Rewards are paid when a quiz is passed, not when a lesson is read, and only the first time, so nobody can farm XP. A quiz only opens after its lesson is read to the end, and failing closes it until the lesson is read again. Progress is saved on each user's record in `db.json` instead of a separate collection, because json-server cannot look records up by a text id that looks like a number.

## Phase 0: shared foundations

Before any screen, we need the pieces every feature will lean on.

| Work | Notes |
| --- | --- |
| Add Pinia | The GDD hands off the state as a Pinia store. Install it, register it in `src/main.ts`, and keep `useAuth` as it is for now. |
| Progress store | One store, `src/stores/progress.ts`, holding the state from section 7.2 of the GDD: `track`, `onboardingDone`, `xp`, `level`, `completedLessons`, `quizResults`, `lessonsToReview`, `quizAttempts`, `streak`, `lastActivity`, `badges`, `weeklyXp`, `stacks` and `unlockedContent`. |
| Reward rules module | Pure functions in `src/lib/rewards.ts` for XP amounts, level thresholds, Stacks amounts, the streak bonus and the 80% pass check. The store calls these, it never hard codes numbers. This is where most tests will live. |
| Saving progress | A new `progress` collection in `db/db.json`, one record per user id, read after login and written after each change through `src/lib/progress-api.ts`. Without this, the weekly ranking cannot work and progress is lost on another device. |
| Content model | TypeScript types for `Track`, `Module`, `Lesson`, `LessonSection`, `Quiz`, `Question` and `CaseStudy`, with each question pointing to the lesson section it tests so the review screen can highlight it. |
| Shared UI pieces | A progress bar, a stat card (title, grey label, value on the right), a primary dark button and an outlined button, so every new screen looks the same. |

## Phase 1: onboarding and track assignment

Six questions, three about knowledge and three about attitude to risk, decide the track. The scoring lives in a pure function such as `assignTrack(answers)` so it can be tested on its own. After the last answer, the user sees which track they got and a short explanation of why, earns 50 XP, and lands on their track homepage. The router should send any signed in user with `onboardingDone` false to `/onboarding` before anything else. A "retake onboarding" option in the profile lets people change track if the result does not fit them.

| Behaviour | Store action | Reward |
| --- | --- | --- |
| Finish the onboarding quiz | `setTrack(score)`, `completeOnboarding()` | +50 XP |
| Retake it later | `setTrack(score)` | No extra XP |

## Phase 2: lessons, quizzes and the 80% rule

This is the core loop and the biggest phase.

The `LessonViewer` page shows one short lesson split into sections, with plain text and everyday examples, and a button to start the quiz at the end. The `LessonQuiz` page shows five questions one at a time, corrects each answer straight away with a short explanation, and computes the final percentage through `submitQuiz(lessonId, answers)`. At 80% or more the lesson counts as done and the next one unlocks. Below 80%, `requireReview(lessonId)` sends the user back to the lesson with an encouraging message and the sections tied to their wrong answers highlighted. Passing after a review calls `clearReview(lessonId)` and gives the review bonus. Every attempt goes through `registerAttempt(lessonId)`.

A module map page shows the modules and their lessons as locked, available, to review or done. The first module of every track is free. Every other module has its own Stacks price in `db.json`, set higher for longer or harder modules, and the user can buy them in any order. Inside a module the lessons still go in order, and finishing every lesson of a module pays a one time bonus of XP and Stacks. Below the modules, the same page lists one-off lessons on everyday topics, such as green energy or the household budget. They are shared by every track, cost Stacks, and pay back a little more Stacks than their price the first time they are passed. The practical case at the end of each module works like a longer quiz built around one real situation, such as a sudden expense that forces the user to touch the emergency fund.

Content is a big job on its own. Three tracks times five modules times three lessons gives 45 lessons, 45 quizzes of five questions and 15 practical cases. The final challenges reuse questions from the quizzes. We suggest keeping it as typed files in `src/content`, one folder per track, so it is versioned with the code and easy to test, and starting with the first module of each track so the whole loop can be demoed early.

| Track | First module topic |
| --- | --- |
| Foundation | Building a budget with the 50/30/20 rule, then the emergency fund |
| Strategist | Inflation and compound interest, then ETFs, diversification and taxes |
| Arena | Volatility versus permanent loss of capital, then spotting scams |

## Phase 3: XP, levels, Stacks, streak and badges

All amounts come from the GDD and belong in `src/lib/rewards.ts`.

| Event | XP | Stacks |
| --- | --- | --- |
| Lesson finished | +30 | +10 |
| Correct quiz answer | +10 each | none |
| Quiz passed with 80% or more | none | +5 |
| Passed on the first attempt | +20 bonus | +10 bonus |
| Passed after reviewing the lesson | +15 | none |
| Each day of streak | +5 | +5 |
| Onboarding finished | +50 | none |

| Level | Name | XP needed |
| --- | --- | --- |
| 1 | Beginner | 0 |
| 2 | Apprentice | 200 |
| 3 | Saver | 500 |
| 4 | Investor | 900 |
| 5 | Stackr Master | 1400 |

The streak counts days in a row with at least one lesson, quiz or review. `logActivity()` stores the date and `updateStreak()` grows the counter, keeps it on the same day and resets it after a missed day that no saved day covers. The streak also gives an XP bonus on finished activities, capped at 25%. Day boundaries should use the user's local date, and the date should come from an injectable clock so tests never depend on the real time.

| Badge | How to earn it |
| --- | --- |
| Budget on Track | Finish the budgeting module |
| Solid Fund | Score 100% on the emergency fund quiz |
| Prudent Investor | Finish the Strategist track |
| Scam Detector | Get 10 scam challenges right |
| Unstoppable | Reach a 7 day streak |

When a badge unlocks, a small quiet notice appears, and the dashboard header always shows level, XP to the next level, Stacks and the streak.

## Phase 4: one homepage per track

The dashboard becomes the track homepage, and the first thing on it is always the next step: the next lesson, a lesson waiting for review, or in Arena the flash challenge of the day.

| Track | What the homepage highlights |
| --- | --- |
| Foundation | The next lesson in large, a glossary of basic terms and the module progress bar |
| Strategist | A compound interest simulator where the user moves the values and sees why the result changes, the module map and personal stats |
| Arena | The daily timed flash challenge, the weekly ranking and scam alerts |

The compound interest calculation is money logic, so it lives with the other money helpers, is rounded and formatted in one place, and is tested for zero, negative inputs, rounding and very large values.

## Phase 5: the Stacks shop

This is built. Extra learning is bought on the Learn page, so the shop at `/shop` only sells cosmetics: colour themes in three levels (the free default, static themes that recolour the backdrop orbs, and pricier animated themes that also make them drift and blend), and profile pictures in the same three levels. Every profile picture is an identicon drawn from the user's id, like on GitHub, and the shop sells colour styles for it, from one colour or a mix of two to animated ones. Prices live in `src/lib/shop.ts`. Buying goes through `unlockContent`, with the same confirm as unlocking a module, and refuses the purchase with a clear message if the balance is too low. An item is bought once and then applied or taken off for free, and what is in use is saved with the progress under `equipped`. A short tip about spending with intention sits at the bottom of the page.

## Phase 6: weekly ranking

Each track has an anonymous weekly ranking ordered by XP earned that week. `addXp` also feeds `weeklyXp`, and `resetWeek()` clears it at the start of each week. Names are never shown, only a generated nickname or a position, and the user's own row is marked. Because it compares users, this needs the shared `progress` collection from phase 0. With json-server there is no scheduled job, so the reset should happen when the data is read, by comparing the stored week number with the current one.

## Phase 7: final challenge, certificates and moving between tracks

At level 5 the user takes a final challenge that mixes everything from the track. Passing it gives a track certificate that can be shared, for example as an image or a public link. Finishing Foundation offers a move to Strategist, and finishing Strategist or Arena unlocks the extra modules of the other one.

## Phase 8: profile and polish

A profile page shows the badges, level, track, stats and the retake onboarding option. We finish with empty states, loading and error states with clear messages, keyboard and screen reader checks, and a light pass to make sure every new screen matches the login, sign up and dashboard pages.

## Measuring the goals

The GDD sets targets such as 75% of Foundation users finishing all four modules with an average of 70% or more, a 30% average rise between the Strategist diagnostic and final quizzes, over 80% right answers in Arena scam challenges, and 60% of users returning three or more times a week. Most of these can already be computed from `quizResults`, `quizAttempts`, `completedLessons` and `lastActivity`. The Strategist target uses the diagnostic before the first lesson, whose questions come back in the final challenge.

## Open questions to settle before building

A few points in the GDD are unclear or clash with each other, and it is worth deciding them as a group first.

The Strategist diagnostic was mentioned but not described. It is settled now: ten questions that come back in the final challenge.

The level 5 name is "Stackr Master" in both languages. This is settled, so the report should use it too.

Badges and certificates are shared as an image through the share menu of the device, since the app has no social features yet.
