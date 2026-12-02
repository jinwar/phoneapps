# 7 Minute Workout

Open `workout/` from the Phone Apps home page. This is a phone-friendly static web app, with no build step, account, server-side storage, or runtime dependencies. On supported mobile browsers, use **Add to Home Screen / Install app**. Offline use is available after the service worker finishes caching the app during the first online visit.

## Routine from the supplied audio

The source was the user-provided `7_minute_workout.m4a` (537.536 seconds). Local speech transcription identified the following exercise-start cues, approximately in seconds from the start of the recording:

| Exercise | Source cue | App duration |
| --- | ---: | ---: |
| Jumping jacks | 18.65 | 30 s |
| Wall sit | 58.65 | 30 s |
| Push-ups | 99.08 | 30 s |
| Abdominal crunches | 138.73 | 30 s |
| Step-up onto chair | 178.94 | 30 s |
| Squats | 219.01 | 30 s |
| Triceps dips | 259.08 | 30 s |
| Plank | 299.12 | 30 s |
| High stepping | 339.23 | 30 s |
| Lunges | 379.39 | 30 s |
| Push-up and rotation | 419.47 | 30 s |
| Side plank, right | 460.06 | 20 s |
| Side plank, left | 499.66 | 20 s |

Speech onset is approximate and varies slightly from the underlying interval boundary. The app uses the recording's intended 30-second work / 10-second rest cadence with an 18-second preparation interval. The final two side planks are **one exercise: right for 20 seconds, immediately followed by left for 20 seconds**, with no intervening rest. There are 11 rests, no rest after the final exercise, and no trailing congratulatory audio. The resulting routine is **8:18 total: 18 seconds preparation + 6:10 movement + 1:50 rest**. “7 Minute Workout” is the routine's familiar name, not a claim that its total time is exactly seven minutes.

The uploaded recording is not bundled or published. The app uses optional device speech synthesis to name exercises and announce the side switch, plus short Web Audio countdown tones. Voices and offline speech availability depend on the browser and installed device voices. All timing and visual cues work without speech support. Exercise drawings are simple schematic reminders, not detailed form demonstrations.

## Controls and timer

- **Start workout** begins preparation. **Pause / Resume** freezes and resumes the current interval.
- **Next** during work skips to the next exercise with a fresh timer. During preparation/rest it starts the upcoming exercise immediately.
- **Back** repeats the previous exercise from its beginning. During rest it repeats the exercise just finished. Back is disabled at the first exercise; Next is disabled at the final exercise. The two side planks stay together as one exercise.
- Navigation preserves the paused/running state. Repeating exercises adds actual practice time without duplicating the finished-exercise count.
- **End & save** records partial practice. Reaching the end only counts as a complete routine if all 12 exercises were finished; skipped exercises do not count as completed.
- Hiding the page, reviewing History, or a timer interruption longer than two seconds pauses practice. Returning does not automatically resume. Keep the page visible and your screen unlocked. Screen wake lock is requested where supported.
- Timing uses a monotonic clock and carries short scheduling overruns into the next interval. Paused, hidden, or interrupted time is not credited as practice.

## History and privacy

Sessions are checkpointed to `localStorage` about once a second and at control transitions. Reload restores an interrupted session paused. History shows date, completion/partial status, fully finished exercises, active practice time (including preparation/rest), movement time, and skipped exercises. History → Export downloads JSON containing these records and interval visits. A crash may lose up to the most recent checkpoint interval. Nothing is uploaded.

Storage failures are shown visibly. Unreadable history is preserved and not overwritten; newly recorded sessions remain exportable in memory. Updates from another tab stop this tab from overwriting newer history; reload to continue. Browser data clearing and device/browser changes do not preserve local records, so export backups as needed.

## Verification

```sh
node --test tests/workout.test.mjs
python3 -m http.server 3000
# In another terminal, with Playwright available:
node tests/workout.browser.cjs
```

`WORKOUT_BASE_URL` overrides the smoke-test server URL; `CHROMIUM_PATH` overrides its browser executable (default `/usr/bin/chromium`). Unit tests cover the source schedule, fractional timer boundaries, pauses, navigation, side switching, completion accounting, and storage recovery. The browser test covers narrow phone layouts, full/partial sessions, persistent history, export, offline reload, hidden-page pausing, and corrupt-storage preservation. Actual phone speech, background behavior, home-screen installation, and wake-lock behavior still require device testing.
