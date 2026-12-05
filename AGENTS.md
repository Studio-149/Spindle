# Developing Spindle

Start with [current BUSY Bar agent guidance](https://go.busy.app/agents). Use Node 24 and the checked-in npm lockfile. The pinned headless runner exercises the same package that can be installed on a Bar. Build and smoke commands are in the [README](README.md).

Spindle **1.0.0** was submitted in [catalog PR #353](https://github.com/busy-app/busy-apps-catalog/pull/353). Documentation edits can land on `main` while the catalog continues to point to the submitted source. For an intentional change to the candidate, build and smoke-test the proposed source, verify the gallery at that full commit SHA, then update the catalog manifest and the [submission packet](docs/SUBMISSION.md) together.

The musical contract is one wheel detent per column. While the paper records every detent, the speaker has one voice. A rest clears a pending pluck and lets the current sound decay. Preserve manual takeover, reverse at the first column, replay after the last, and earned stamps across relaunch. The retired editor’s tune data is removed without resetting stamps. Fresh autoplay has a 750 ms READY cue; manual playback and a mid-roll resume do not wait. Run the transport and audio tests when changing these interactions.

The 72×16 color front shows the paper and reading fork. The 160×80 monochrome rear shows the tune, position, and stamps. Keep firmware indicators clear. Update native captures with `SPINDLE_CAPTURE=1 npm run emulator:smoke` when the art changes. Record physical speaker observations separately from emulator output. [Playtest](docs/PLAYTEST.md)
