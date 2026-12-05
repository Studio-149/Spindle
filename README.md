# Spindle

A hand-cranked music box for BUSY Bar. Turn the wheel five clicks and you’ll hear the opening of *Für Elise*. Slow down between clicks to stretch the phrase. Turn back and the paper feeds through the brass rollers in reverse.

Play six familiar melodies, from Beethoven to traditional rounds. Finish a strip and a clockwork bird bows. Each strip leaves its own stamp on the lid.

![Both native displays after five turns of Für Elise in the original playtest.](docs/playing.png)

[Watch nine seconds of native playback with sound](https://raw.githubusercontent.com/Studio-149/Spindle/main/docs/performance.mp4). The wheel plays nine columns forward, rewinds three and plays them again. Both displays and the plucks were captured from the official emulator in the original playtest.

## Play

1. On the Bar, open **Apps → Spindle**. If the screen offers **Start** and **Setup**, turn the wheel to highlight **Start**, then press the wheel. Setup only changes settings.
2. Once the paper roll appears, press the wheel to open **Roll Library**. Turn to highlight a song, and press the wheel to load it. The front display shows the title while you browse.
3. Turn the wheel to play by hand, or press the physical **Start/Pause** button. At the start of an automatic performance the front says **READY** for three-quarters of a second before the first note.

| Control | What it does |
| --- | --- |
| Turn the wheel | Move one column per click in either direction. A punched hole plucks a tine. A blank lets it ring. |
| Press the wheel (OK) | Open Roll Library, or load the highlighted roll. |
| Start/Pause | Start, resume or pause autoplay. Turn the wheel any time to take over. |
| Back | Return from Roll Library without switching, or leave Spindle from the playing screen. |

After the last column, turn forward once to replay, or press Start for a fresh lead-in. The **Music box sound** setting lets you crank silently. Existing stamps and sound settings survive the update. The earlier **Your Strip** editor is not in this version’s library. The app removes its obsolete note data on first launch.

## The rolls

| Paper strip | Approx. automatic performance | Listen for |
| --- | ---: | --- |
| *Für Elise* · Beethoven | 23 sec | The familiar E and D♯ figure, a brighter answer, then the return. |
| *Ode to Joy* · Beethoven | 29 sec | The full theme, its middle phrase and a return to the tune. |
| *Brahms’s Lullaby* · Brahms | 24 sec | The lullaby’s longer closing strain and held notes. |
| *Greensleeves* · traditional | 20 sec | The minor opening and the high refrain. |
| *Frère Jacques* · traditional | 29 sec | A second pass an octave down, like answering bells. |
| *Jingle Bells* · James Pierpont | 26 sec | Both turns of the chorus, with a final resolution. |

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
