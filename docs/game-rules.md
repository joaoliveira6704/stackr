# Stackr game rules

This document explains how the rules of the game work today, with the sums written out. The amounts live in `src/lib/rewards.ts`, so when a number changes there, change it here too.

## XP for a lesson

XP is paid when a quiz is passed, and only the first time. A pass gives 30 XP for the lesson and 10 XP for each right answer. On top of that there is one bonus, never two. Passing on the first try gives 20 XP. Passing later, after going back to the lesson, gives 15 XP.

| Situation | Sum | XP |
| --- | --- | --- |
| First try, five right | 30 + 5 × 10 + 20 | 100 |
| First try, four right | 30 + 4 × 10 + 20 | 90 |
| Second try after a review, five right | 30 + 5 × 10 + 15 | 95 |
| Second try after a review, four right | 30 + 4 × 10 + 15 | 85 |
| Failed quiz, or a lesson already passed | none | 0 |

The two bonuses cannot meet, because a review only happens after a failed try. The result screen shows the same sum line by line.

Days in a row add a little more. The first activity of the day gives 5 XP and 5 Stacks. From the second day on, a passed lesson also gets 5% more XP for each extra day, up to 25% from day six. The extra is rounded down, so 90 XP on day two gives 4 more.

## Saved days

Everyone starts with one saved day. If a day goes by without any activity, a saved day covers it, the count of days in a row stays as it was and the app says so. Every seventh day in a row earns another saved day, up to two. When more days were missed than there are saved days, the count goes back to zero and the saved days are kept for the next one. Saved days are never sold, so nobody can buy their way out of missing a day. The rules are in `src/lib/streak.ts`.

## The daily goal and the daily review

The daily goal is five or ten minutes, the user picks. It adds the length of each lesson, quiz, case, scam challenge, review and story that was finished, and not the time the app was open, so leaving a page open counts for nothing. Reaching the goal pays nothing. It is there to say when enough is enough.

The daily review opens with the third finished lesson. It asks three questions, each from a different lesson. Lessons missed in the last review come first, then the ones never reviewed, then the ones left alone the longest, and each time a lesson comes up it asks its next question. Every right answer pays 5 XP, once a day, and a wrong one takes nothing away.

## Sessions needed to reach 200 XP

Level 2 starts at 200 XP. The estimate uses a normal pass, four right answers on the first try, which is 90 XP. That makes three lessons, since two only give 180. Time is the reading time of each lesson plus two and a half minutes for its quiz. The XP from the first questionnaire and from days in a row is left out, so this is the slow case.

| Track | Reading | Quizzes | Total | Sessions of 10 minutes | Sessions of 5 minutes |
| --- | --- | --- | --- | --- | --- |
| Foundation | 6 min | 7.5 min | 13.5 min | 2 | 3 |
| Strategist | 7 min | 7.5 min | 14.5 min | 2 | 3 |
| Arena | 6 min | 7.5 min | 13.5 min | 2 | 3 |

So the three tracks are balanced: two or three sessions each. With the 50 XP from the questionnaire only 150 are missing, which is two lessons in any track. `estimatePace` in `src/lib/pacing.ts` does this sum, a test runs it on the real content, and the dashboard shows it for the next level. These are estimates and still need to be checked with real people.

## The new week

`resetWeek()` clears two values, `weeklyXp` and `weeklyXpByTrack`, and nothing else. Total XP, the level, Stacks, purchases, lessons, badges, cases and days in a row all stay. There is no server job on Mondays, so the app checks the week when progress is loaded and before XP is added.

## Changing track

Taking the questionnaire again never changes the track on its own. The user first sees what stays and what changes, and then decides. XP, level, Stacks, purchases, finished lessons, badges and days in a row stay. The dashboard and the main list of lessons change to the new track. Modules that were bought or started stay open on the Learn page, under other tracks. Stacks that were spent do not come back.

The weekly ranking counts XP by the track it was earned on, so the user starts at zero on a new one, and finds their XP again if they go back in the same week. Repeating a quiz that was already passed pays nothing, so it does not move the balance or the ranking. The tests under "changing track after a purchase" in `src/stores/progress.test.ts` cover this whole path.

## Liking competition is not the same as knowing finance

The questionnaire gives two scores, one for knowledge and one for comfort with risk, and shows both. A beginner who likes risk goes to the Arena and is pointed to the free budgeting module. Anyone can also pick another track on the result screen. The ranking starts turned on only in the Arena, and everyone can turn it on or off in the profile. A seventh question asks directly whether the user likes to compete. Liking it turns the ranking on, preferring your own pace turns it off, and not being sure keeps the default of the track. It never changes the track.

## Practical cases

Every module ends with a practical case, a new situation that is not in the quizzes. All of its questions must be right. It pays 25 XP and 10 Stacks on the first try, and 10 XP and 5 Stacks later. The profile shows the share of quizzes passed by the second try next to the share of new cases solved on the first try, because passing a quiz twice can be memory while a new case shows the idea can be used.

## Scam challenges

Each challenge is a message in a hurry. In the first one a friend promises 20% a week and says the offer closes in one minute. Calling the friend shows the account was stolen, so stopping to check keeps the 500 €. That is the best move in the game and not only good advice.

The countdown belongs to the message. It stops as soon as the user opens a clue, and nothing is lost when it ends. An answer needs at least two clues. The first challenge of the day pays 10 XP for being right and 5 more for opening every clue. Speed never pays. A wrong answer uses up the reward of the day and that challenge comes back the next day, so guessing does not help. Some messages are genuine, so answering "scam" every time does not work either.

## Money missions

A mission is a step with the user's own money that uses what a lesson taught, such as writing down the salary, fitting the budget to the 50/30/20 rule or creating a savings goal. The app sees it was done from the budget and the register, and then the user collects 15 XP and 10 Stacks, once for each of the six missions. The result of a quiz points to the mission of that lesson. The missions are in `src/lib/money-missions.ts`.

## A month in your shoes

An interactive story with 1000 € and thirty days. Every choice changes the money in the account, the savings or the peace of mind, and some come back later. There are five endings, checked in order in `db.json`, and a test plays every path to make sure all of them can be reached. The first ending pays 40 XP and 15 Stacks, and each new one after that pays 10 XP. Seeing the same ending again pays nothing.

## The Strategist diagnostic

Before the first Strategist lesson the user can answer ten questions, the ones of the last two lessons of each module. Nothing is corrected and "I don't know yet" is an answer. It pays 10 XP whatever the score. The final challenge asks the same ten questions among its fifteen, so the first attempt gives a fair score to compare with. The first score of each is kept and never replaced. This is how the target of a 30% rise in the GDD can be measured.

## Quiz answers

A right answer must not stand out. A test checks that in both languages the right answer is neither the longest nor the shortest option in 45% or more of the questions.

## Final challenge

It opens at level 5, with every module and every practical case of the track done. It has one question from each lesson and passes at 80%. It pays 100 XP and 50 Stacks once, and gives a certificate that can be printed or saved as a PDF.
