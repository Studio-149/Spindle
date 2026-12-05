# Playing and checking Spindle

## What to try on a physical Bar

In **Apps → Spindle**, highlight the on-screen **Start** and press the wheel. If **Setup** is highlighted, Spindle is still in the Bar’s launcher and its controls won’t work yet. At the opening title, use **OK ROLLS** to browse on the front or turn immediately to play. The paper starts moving on the first pluck. For the opening roll test, leave Für Elise selected and set a comfortable listening volume. Turn **five individual clicks**. The notes should be E–D♯–E–D♯–E, each shaped by the time between your turns. Turn back once. The paper should rewind one column and play D♯. Check the very first note after silence as well as the notes that follow closely.

| Try | Observe |
| --- | --- |
| Spin several clicks, stop abruptly, then reverse by one. | The paper ends at the correct column. The last pluck can ring. Listen for any extra attacks after your hand stops. |
| Start auto-play, pause, then start again and turn the wheel in the opposite direction. | Pause quiets the sound. A manual turn takes over at the current paper position. |
| Finish *Für Elise* and keep the wheel still. | A bird rises and bows. The first stamp stays after leaving and reopening the app. |
| In **Your Strip → Edit**, punch C, C, rest, E. Press Start to audition it. | Both Cs get their own attack, the blank lets the tine ring, and Back during the audition returns to editing. |
| Hand the Bar to someone who has not seen it. | Can they play a phrase, discover the picker and leave a tune for the next person? |

Record the Bar firmware, volume, first-note response, fast-turn response and anything hard to discover. Physical wheel feel and small-speaker sound are open playtest items.

## Repeat the emulator run

Use Node 24 and run the following from the repository root. Setup installs the locked dependencies and checks out the official emulator revision in a cache directory. The test installs the specific tarball supplied on the command line into fresh emulator storage.

```sh
npm run emulator:setup
npm run typecheck
npm test
npm run build
npm run emulator:smoke -- dist/dev.studio149.spindle.tgz
```

The automated run uses firmware **1.5.1**, API **27.16.0**, and emulator **v0.1.0-beta.8**. It records the archive hash, native input and audio checks, raw display captures and exit results under `.busy-artifacts/`. To refresh the selected repository screenshots, set `SPINDLE_CAPTURE=1` for the smoke command. The focused tests cover the transport, single-voice audio queue, mute-setting recovery and front display. [Pinned emulator](https://github.com/busy-app/busybar-emulator/tree/dc97750700d5a8921d7b34a598b786bbd9381139)

## 1.0.0 catalog candidate with six rolls

Open the library and browse all seven choices. Each front card shows the title, position and wheel-press action. Confirm a built-in song and compare its loaded title to the selected card. Open **Your Strip** and switch between **OK PLAY** and **OK EDIT**. In the editor, turn to another column and press the wheel to change its pitch. On an empty strip, **OK EDIT** opens the editor directly.

Crank a built-in melody three columns, open **Your Strip → Edit**, audition an edit, then back out through the menus. Verify the same melody returns at the original column. A saved edit survives cancellation. A physical desk-distance check of the new title and button lettering is still open.

Spindle has six built-in rolls. The four-row library scrolls to the additional titles, and each roll has its own paper color. The new stamp row sits below the original three, and a save from the three-roll preview restores the existing three stamps in place without touching the personal tune. Check the first notes and reverse response on the physical Bar; stock emulator sound does not establish speaker feel.

This candidate preserves the existing save format for notes and stamps. If the initial request for the sound setting times out, a later note can retry the read. The app waits for the setting before sounding a note. The catalog screenshots come from the official emulator.

## 0.1.1 crank response

A short delay from the speaker no longer collapses an ordinary run of notes into its last note. Up to two recent plucks can wait, each for no more than 120 ms before being sent. A hard spin still advances every column; old plucks are skipped rather than playing after your hand stops. Reversing drops waiting notes from the old direction. This keeps the visual position even when the firmware itself batches several detents into one input. The personal strip, classical stamps and mute setting are unchanged.

The official emulator checks a steady five-click phrase, an immediate reverse and a harder spin with no late notes. The physical wheel and speaker remain the final playtest.

## 0.1.0 baseline recorded on 5 December 2026

The 0.1.0 package passed the native smoke run. The opening five manual turns emitted E5, D♯5, E5, D♯5 and E5. The first pluck returned 74,970 bytes from the emulator’s audio stream, byte-for-byte identical to the packaged E5 tine. Two rests started no new sound. A quick four-click spin reached the same 05/45 position as a slow pass, and the log settled after the wheel stopped.

All three classical stamps survived relaunch. A personal strip with C, C, rest, E and four more rests retained its notes and played back after relaunch. Disabling the sound setting preserved the visual crank. The run verified three clean exits. At fast editing or cranking speeds the paper keeps each step while pending plucks can be replaced by a newer note.

The package used for this playtest has SHA-256 `2d4c7705311f8c4af6df9b4a1283a67b7461b101c4fe81e7ee931207f64aa094`.

## Display captures

| Play the roll | Browse the rolls | Punch a personal strip | Finish a roll |
| --- | --- | --- | --- |
| ![Für Elise opening](../screenshots/back-1.png) | ![Strip picker](../screenshots/back-2.png) | ![Eight-cell editor](../screenshots/back-3.png) | ![Clockwork bird bow](../screenshots/back-4.png) |

The native front is 72×16 RGB. The rear is 160×80 grayscale and includes the firmware status strip. [Front and rear captures](../screenshots)
