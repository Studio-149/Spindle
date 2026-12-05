# Playing and checking Spindle

## What to try on a physical Bar

In **Apps → Spindle**, highlight the on-screen **Start** and press the wheel. If **Setup** is highlighted, Spindle is still in the Bar’s launcher and its controls won’t work yet. Once the paper roll appears, press the wheel to open the song list. For the opening roll test, leave Für Elise selected and set a comfortable listening volume. Turn **five individual clicks**. The notes should be E–D♯–E–D♯–E, each shaped by the time between your turns. Turn back once. The paper should rewind one column and play D♯. Check the very first note after silence as well as the notes that follow closely.

| Try | Observe |
| --- | --- |
| Spin several clicks, stop abruptly, then reverse by one. | The paper ends at the correct column. The last pluck can ring. Listen for any extra attacks after your hand stops. |
| Start auto-play, pause, then start again and turn the wheel in the opposite direction. | Pause quiets the sound. A manual turn takes over at the current paper position. |
| Finish *Für Elise* and keep the wheel still. | A bird rises and bows. The first stamp stays after leaving and reopening the app. |
| Start an untouched roll with the physical Start button. | A READY cue appears on the front for 750 ms. Press Start again to cancel, or turn the wheel to play immediately. |
| Hand the Bar to someone who has not seen it. | Can they find a different song and tell when it is loaded? |

## Recorded hardware observations

On firmware 1.5.1, the [six-roll baseline](bar-validation.json) records front-picker wrap, cancellation of READY, manual takeover, and all six rolls reaching their curtain calls. On the later [themed build](theme-validation.json), polling the paired Bar confirmed all six front picker cards and captured the Jingle Bells curtain call after 26.449 seconds. The package SHA-256 in that report matches the [25-check emulator report](native-validation.json).

These device timings come from display polling. For a hands-on listening pass, record the firmware and volume, how the first note feels after silence, whether sound trails a fast turn, and whether someone can choose a song from the front at desk distance.

## Repeat the emulator run

Use Node 24 and run the following from the repository root. Setup installs the locked dependencies and checks out the official emulator revision in a cache directory. The test installs the specific tarball supplied on the command line into fresh emulator storage.

```sh
npm run emulator:setup
npm run typecheck
npm test
npm run build
npm run emulator:smoke -- dist/dev.studio149.spindle.tgz
```

The automated run uses firmware **1.5.1**, API **27.16.0**, and emulator **v0.1.0-beta.8**. It records the archive hash, native input and audio checks, raw display captures and exit results under `.busy-artifacts/`. To refresh the selected repository screenshots, set `SPINDLE_CAPTURE=1` for the smoke command. The 21 focused tests cover the transport and single-voice audio queue. [Pinned emulator](https://github.com/busy-app/busybar-emulator/tree/dc97750700d5a8921d7b34a598b786bbd9381139)

## 1.0.0 catalog candidate with six rolls

Pressing the wheel from playback now shows a titled roll card on the front and the full Roll Library on the rear. Check that turning changes the title before choosing it.

Spindle has six built-in rolls. The four-row library scrolls to the additional titles, and each roll has a distinct motif and palette from picker through curtain call. The native suite checks all six motifs in the picker, both playback panels, and each bow. The new stamp row sits below the original three, and a save from the three-roll preview restores the existing three stamps in place. Check the first notes and reverse response on the physical Bar; stock emulator sound does not establish speaker feel.

The current candidate extends all six rolls, adds a visible 750 ms READY cue before a fresh automatic run, and removes the old personal-roll editor. On launch it removes the retired tune from existing saves without changing stamps or unrelated keys. The native run plays every extended roll at its normal tempo and compares the complete audible note sequence, lead-in and inter-note timing; hand cranking still has no lead-in. Auto advances the audio transport on every column but limits display updates to about three per second so the physical display does not slow down the melody.

## 0.1.1 crank response

A short delay from the speaker no longer collapses an ordinary run of notes into its last note. Up to two recent plucks can wait, each for no more than 120 ms before being sent. A hard spin still advances every column; old plucks are skipped rather than playing after your hand stops. Reversing drops waiting notes from the old direction. This keeps the visual position even when the firmware itself batches several detents into one input. The personal strip, classical stamps and mute setting are unchanged.

The official emulator checks a steady five-click phrase, an immediate reverse and a harder spin with no late notes. The physical wheel and speaker remain the final playtest.

## 0.1.0 baseline recorded on 5 December 2026

The 0.1.0 package passed the native smoke run. The opening five manual turns emitted E5, D♯5, E5, D♯5 and E5. The first pluck returned 74,970 bytes from the emulator’s audio stream, byte-for-byte identical to the packaged E5 tine. Two rests started no new sound. A quick four-click spin reached the same 05/45 position as a slow pass, and the log settled after the wheel stopped.

All three classical stamps survived relaunch. A personal strip with C, C, rest, E and four more rests retained its notes and played back after relaunch. Disabling the sound setting preserved the visual crank. The run verified three clean exits. At fast editing or cranking speeds the paper keeps each step while pending plucks can be replaced by a newer note.

The package used for this playtest has SHA-256 `2d4c7705311f8c4af6df9b4a1283a67b7461b101c4fe81e7ee931207f64aa094`.

## Display captures

| Play the roll | Browse the rolls | Collected stamps | Finish a roll |
| --- | --- | --- | --- |
| ![Für Elise opening](../screenshots/back-1.png) | ![Roll Library](../screenshots/back-2.png) | ![Six earned stamps](../screenshots/back-3.png) | ![Clockwork bird bow](../screenshots/back-4.png) |

The native front is 72×16 RGB. The rear is 160×80 grayscale and includes the firmware status strip. [Front and rear captures](../screenshots)
