# Developing Spindle

Start with [current BUSY Bar agent guidance](https://go.busy.app/agents). Use Node 24 and the checked-in npm lockfile. The pinned headless runner exercises the same package that can be installed on a Bar. Build and smoke commands are in the [README](README.md).

Keep the package, npm lockfile and BUSY Bar manifest at **1.0.0 until the initial catalog submission**. Pin each tested draft to a full commit SHA rather than bumping this version for development changes.

The musical contract is one wheel detent per column. While the paper records every detent, the speaker has one voice. A rest clears a pending pluck and lets the current sound decay. Preserve manual takeover, reverse at the first column, replay after the last, and the personal tune across relaunch. Run the transport and audio tests when changing these interactions.

The 72×16 color front supports choosing a song, loading it, and using the personal strip without reading the rear. On the first pluck it shows the paper and reading fork. The 160×80 monochrome rear shows the tune, position, stamps and editor. Keep firmware indicators clear. Update native captures with `SPINDLE_CAPTURE=1 npm run emulator:smoke` when the art changes. Record physical speaker observations separately from emulator output. [Playtest](docs/PLAYTEST.md)
