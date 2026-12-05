# Spindle

A hand-cranked music box for BUSY Bar. Turn the wheel five clicks and you’ll hear the opening of *Für Elise*. Slow down between clicks to stretch the phrase. Turn back and the paper feeds through the brass rollers in reverse.

Play one of six familiar melodies, or punch an eight-column tune and hand the Bar to someone else. Finish a strip and a clockwork bird bows. Each built-in strip leaves its own stamp on the lid.

![Both native displays after five turns of Für Elise. The strip is at 05/45.](docs/playing.png)

[Watch nine seconds of native playback with sound](https://raw.githubusercontent.com/Studio-149/Spindle/main/docs/performance.mp4). The wheel plays nine columns forward, rewinds three and plays them again. Both displays and the plucks were captured from the official emulator in the original playtest.

## Play

1. On the Bar, open **Apps → Spindle**. If the screen offers **Start** and **Setup**, turn the wheel to highlight **Start**, then press the wheel. Setup only changes settings.
2. The front shows **FÜR ELISE**. Turn the wheel to play immediately, or press it at **OK ROLLS** to choose another tune.
3. In the library, the front shows the title and its position among seven choices. Turn to browse, then press **OK LOAD**. The selected title stays on screen until your first turn. The physical **Start/Pause** button starts automatic playback.

| Control | Listening | Punching your strip |
| --- | --- | --- |
| Turn the wheel | Move one column per click in either direction. A punched hole plucks a tine. A blank leaves it ringing. | Choose one of eight columns. |
| Press the wheel (OK) | Open the strip picker. Turn to choose a strip and press to select. | Cycle through rest, C, D, E, G and A. Each edit is saved on the Bar. |
| Start/Pause | Play automatically from here, or pause. Turn the wheel any time to take over. | Preview from the start. Back returns you to the editor. |
| Back | Return through a menu, or leave the instrument from the playing screen. | Return to the personal strip menu. |

To compose, select **Your Strip → OK OPEN**, turn to **OK EDIT**, and press the wheel. The front shows the selected column and pitch. If you load an empty strip, **OK EDIT** takes you directly to the editor. For a first tune, punch C, E and G into alternating columns and leave the gaps blank. Back through the menus to return to the tune and position where you left off. Choose **Play** to load your personal strip instead. After the last column, turn forward once to play again. The app’s **Music box sound** setting lets you crank silently.

[See the front-screen controls and all seven song cards](docs/front-controls.png).

## The rolls

| Paper strip | Columns | Listen for |
| --- | ---: | --- |
| *Für Elise* · Beethoven | 45 | The alternating E and D♯, especially when you reverse the wheel. |
| *Ode to Joy* · Beethoven | 29 | A repeated note struck by two different turns. |
| *Brahms’s Lullaby* · Brahms | 23 | The long gaps between opening phrases. |
| *Greensleeves* · traditional | 32 | The lilting minor-key opening. |
| *Frère Jacques* · traditional | 61 | The answering phrases and lower bell notes. |
| *Jingle Bells* · James Pierpont | 55 | The three repeated notes at the start of the chorus. |
| *Your Strip* | 8 | Your own pattern of five pitches and rests. |

Studio 149 arranged the excerpts, drew the mechanism and synthesized the individual metal tines. The app plays offline. [Music and asset credits](docs/CREDITS.md)

## Build and play

Use Node 24. From the repository root:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

The official CLI writes the installable archive to `dist/dev.studio149.spindle.tgz`. With your BUSY Bar reachable, run:

```sh
npm run app:install
npm run app:run
```

For a different device address, pass `-- --addr <host:port>` to the install and run scripts. To exercise that exact archive on the pinned official emulator:

```sh
npm run emulator:setup
npm run emulator:smoke -- dist/dev.studio149.spindle.tgz
```

The smoke run starts an isolated emulator. It saves screenshots and a JSON report under `.busy-artifacts/`. Set `SPINDLE_EMULATOR_DIR` to reuse a checkout at the revision recorded in `scripts/setup.mjs`. The verification workflow also builds an installable artifact. [Native playtest](docs/PLAYTEST.md) · [Catalog submission packet](docs/SUBMISSION.md) · [GitHub Actions](https://github.com/Studio-149/Spindle/actions)

Studio 149 · `dev.studio149.spindle` · 1.0.0 · [MIT license](LICENSE)
