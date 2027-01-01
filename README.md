# When the second Web Speech API session goes quiet on iPhone

I drive a delivery route in Japan. Before leaving, I have a paper list of stops in the order I need to visit them. I wanted to read the names down the page and check them on my phone. In my first version I tapped the microphone once for each stop. Sometimes the first name came through and the second session produced no result at all.

Thank you to [scott-c-dev](https://github.com/scott-c-dev/Scrappy/issues/9) for recording which delays failed as well as which ones worked. [Comment 10 on WebKit bug 321436](https://bugs.webkit.org/show_bug.cgi?id=321436#c10) reports failures after 10 and 30 seconds and successful retries after 45 and 90 seconds. That gave me a concrete experiment to try. The two links describe the same investigation.

On my phone, a few much shorter gaps worked too. **Could the duration of the previous session help explain the difference?** I started recording both intervals. I don't know whether the underlying cause matches the one in the WebKit thread.

## What I measured

In an early, separate test with individual voice entries, two of four attempts fired `start` and `audiostart` but never delivered a `result` to my handler before the app's 20-second timeout. The app then requested `abort()`. The `aborted` error came after that request.

I used continuous recognition for the restart experiments below. For each pair, I measured two intervals using the same clock.

| Measurement | From | To |
| --- | --- | --- |
| Previous duration | Previous `start` event | App calls `stop()` |
| Restart gap | Previous `end` event | App calls the next `start()` |

The previous duration includes about three seconds after I tapped Finish to allow final results to arrive. It includes silence too. The restart gap includes the time it took me to tap the button once it became available. A successful restart means at least one final result arrived. I did not measure word accuracy.

## Exploratory observations through 18 December 2026

I varied the timing and spoke freely in 29 pairs of sessions. In 17 pairs the second session returned a final result. Of the other 12, 11 logged `audio-capture` and one logged `aborted` after manual termination.

| Previous duration | Restart gap | Second session returned a final result |
| --- | --- | --- |
| Under 20 s | Under 40 s | 0/9 |
| Under 20 s | At least 40 s | 6/6 |
| At least 20 s | Under 4 s | 0/3 |
| At least 20 s | At least 4 s | 11/11 |

**I chose the cutoffs after inspecting the data.** For example, a 39.900 s gap failed and a 40.109 s gap worked, but the previous durations also differed. This does not establish a 40-second threshold.

## Follow-up on 19 December 2026

I used a single iPhone in a regular Chrome tab. My development phone was an iPhone 12 Pro. The timing logs do not include the hardware model or exact iOS and Chrome versions. I set `lang = "ja-JP"`, `continuous = true`, `interimResults = false` and `maxAlternatives = 5`. The report in comment 10 used a different device and enabled interim results.

1. Start recognition manually, speak one test word and tap Finish. The demo vocabulary was ramen, fried rice and dumplings in Japanese.
2. After a normal end with a final result, enable the next Start button 45 seconds after `end` if the previous duration was under 20 seconds, or 5 seconds after `end` otherwise.
3. Tap Start manually. Repeat until three sessions have run on the same page. There was no automatic restart or spoken prompt.
4. Run this three-session test five times. Only the two restarts within each run count.

| Run | Sessions | Previous duration (s) | Button delay (s) | Actual restart gap (s) | Final result after restart |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 → 2 | 24.829 | 5 | 8.128 | Yes |
| 1 | 2 → 3 | 11.628 | 45 | 46.435 | Yes |
| 2 | 1 → 2 | 24.238 | 5 | 6.313 | Yes |
| 2 | 2 → 3 | 11.082 | 45 | 47.057 | Yes |
| 3 | 1 → 2 | 24.183 | 5 | 7.006 | Yes |
| 3 | 2 → 3 | 24.793 | 5 | 6.459 | Yes |
| 4 | 1 → 2 | 8.814 | 45 | 46.247 | Yes |
| 4 | 2 → 3 | 24.719 | 5 | 5.761 | Yes |
| 5 | 1 → 2 | 9.143 | 45 | 46.030 | Yes |
| 5 | 2 → 3 | 9.158 | 45 | 46.068 | Yes |

**All 10 manual restarts returned a final result.** The five shorter gaps ranged from 5.761 to 8.128 seconds after previous durations of 24.183 to 24.829 seconds. The other five ranged from 46.030 to 47.057 seconds after previous durations of 8.814 to 11.628 seconds.

The follow-up paired short sessions with longer waits and long sessions with shorter waits. It cannot isolate the effect of either variable. I did not test durations close to 20 seconds, or restarts at exactly 5 or 45 seconds. The speaking tasks differed between the exploratory and follow-up tests. These observations on one phone do not establish an iOS rule or a minimum safe delay.

## What worked for my route

In run 5, the two gaps took 92.098 seconds out of roughly 120.5 seconds for three words. The phone returned a result every time, but I could not see myself doing this for a list of 20 stops.

I now tap Start once and read the list one stop at a time in a single session. I check the count as it grows and review the names, duplicates and order before saving. I can finish at any time. The app limits each session to 90 seconds and allows two more manual sessions. I can type or correct entries while the voice button is unavailable. These limits are choices for this app.

With a paper list in front of me, the biggest benefit is keeping my place. When I pick stops out of order, 90 seconds feels much shorter.

If you try this, I would especially appreciate reports of short sessions followed by successful immediate restarts, or failures after the longer waits. Device model, OS and browser versions, tab or Home Screen mode, both intervals and whether a final result arrived are enough. Please omit audio, transcripts and delivery details.

I ran the device tests myself and used generative AI to help design the tests, implement the app, organize the results and write this report.

## Data and code

- [Exploratory groups](exploratory-groups.csv) contains four aggregated groups covering 29 pairs. The grouping was chosen after observation. Individual measurements for the 29 pairs are not included.
- [Manual restarts](manual-restarts.csv) contains the ten measured transitions above. Times are in seconds. The button delay controls when a person can tap Start. The actual gap includes their response time.
- [Wait calculation](wait.mjs) uses milliseconds from one monotonic clock. Only use it after a normal end with a final result. A return value of zero means the application can enable its button. It does not guarantee recognition will work.
- [Offline checks](verify.mjs) check the counts, recorded ranges, and wait calculation. Run `node verify.mjs` from this directory with a recent Node.js installation. No dependencies, network access, or microphone are required. These checks do not repeat the device experiment.

## Related observations

[WebKit comment 9](https://bugs.webkit.org/show_bug.cgi?id=321436#c9) describes both a native speech API in a wrapper and a change to the web recognition sequence on an iPad. [Comment 10](https://bugs.webkit.org/show_bug.cgi?id=321436#c10) reports problems in a normal tab and a Home Screen app on an iPhone. I did not compare native and web recognition APIs in my timing experiment.
