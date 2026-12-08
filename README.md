# Spindle

A hand-cranked music box for BUSY Bar. Turn the wheel five clicks and you’ll hear the opening of *Für Elise*. Slow down between clicks to stretch the phrase. Turn back and the paper feeds through the brass rollers in reverse.

Play six familiar melodies, from Beethoven to traditional rounds. Finish a strip and a clockwork bird bows. Each strip leaves its own stamp on the lid.

**Version 1.0.0. Published in the BUSY Apps Catalog on 8 December 2026.** [Official publication receipt](https://github.com/busy-app/busy-apps-catalog/pull/353#issuecomment-7518231095).

![The six native front-display themes from picker through playback and bow.](docs/themes.png)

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

| Paper strip | Theme | Approx. automatic performance |
| --- | --- | ---: |
| *Für Elise* · Beethoven | Rosewood: rose engraving and pink paper | 23 sec |
| *Ode to Joy* · Beethoven | Sunrise: amber paper and a rising sun | 29 sec |
| *Brahms’s Lullaby* · Brahms | Moonlit: indigo cabinet, crescent and stars | 24 sec |
| *Greensleeves* · traditional | Ivy Hall: green paper and ivy leaves | 20 sec |
| *Frère Jacques* · traditional | Bell Tower: cool blue and twin bells | 29 sec |
| *Jingle Bells* · James Pierpont | Fir and Snow: snowy evergreen and red trim | 26 sec |

Each theme carries from the front-facing picker to the paper roll, READY cue and the bird’s bow. The rear display reproduces the motifs as engravings. The artwork is bundled, so it doesn’t change the note timing or redraw cadence.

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
