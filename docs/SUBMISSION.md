# Spindle catalog submission packet

**Submitted to the BUSY JS Apps Contest on 5 December 2026.** [Catalog pull request #353](https://github.com/busy-app/busy-apps-catalog/pull/353) records the entry and its current review status. Spindle 1.0.0 is a Music entry under `dev.studio149.spindle`. The entry pins [the exact public source](https://github.com/Studio-149/Spindle/commit/18f964cad13bab4e9cb3cac3c3f7f527a2110bd2), not the moving head of main.

- [Catalog manifest](catalog/manifest.yml): the only file to copy into the catalog is `applications/dev.studio149.spindle/manifest.yml`.
- [Pull request draft](catalog/PR-DRAFT.md): archived preparation text and AI disclosure. The submitted pull request includes the completed author checklist and contest opt-in.
- [Native screenshot gallery](catalog/GALLERY.md): nine front captures and six rear captures. The first is the year-round Rosewood cover. All are native PNGs from the official emulator.
- Optional reviewer MP4/GIF and social drafts are delivered separately to the author; these are not manifest fields. The original demonstration remains historical only.
- [Music and asset credits](CREDITS.md), [playtest notes](PLAYTEST.md), and [release notes](../CHANGELOG.md).

## Verification

| Check | Result |
| --- | --- |
| Source build | Clean lockfile install and dependency audit passed. The same runtime passed typecheck and 21 focused tests in the [hosted themed-build run](https://github.com/Studio-149/Spindle/actions/runs/47518428997). The catalog pin refreshes screenshots and copy only. |
| Official emulator | Firmware 1.5.1 / API 27.16.0. All 25 native checks passed, including every note in all six extended rolls, six themes through all display states, lead-in cancellation, reverse, stamps, mute and clean exits. [Exact-package timing report](native-validation.json). |
| Timing | All 353 notes were emitted in order. Measured lead-ins were 754–776 ms and 95th-percentile inter-note timing errors 3–7 ms per roll on the emulator. These are not measurements of the physical speaker. |
| Local catalog preflight | The [upstream tools](https://github.com/busy-app/busy-apps-catalog/tree/d4fbe5740c12ad95ac48b26e15262415c1298002) cloned the exact public pin and built it with build-time networking disabled. Package, license, manifest, media and catalog checks found no technical issues. The author attestation was intentionally left unset. This was not a hosted catalog check. |
| Hosted catalog review, 5 December 2026 | The [catalog bot report](https://github.com/busy-app/busy-apps-catalog/pull/353#issuecomment-7439085770) passed 12 manifest, 22 build, 22 package and 6 catalog checks. It flagged one item for a moderator to verify: the author’s write access to the organization-owned repository. The PR links [the author’s push](https://github.com/Studio-149/Spindle/commit/857c7c8e19a3c8bd96ecf75a34bbe4b6e2d93d2b) for that review. |
| Catalog-style archive | 1,301,095 bytes, SHA-256 `e58108b8ebe3997c3dd4236b1f364d875b5dc7c5c6af0b5f190586c08db4e85f`. All 93 payload files match the tested themed build byte-for-byte. |
| Physical validation | Verified the exact themed build on the Bar, saw all six front picker cards, and ran Jingle Bells through to its themed bow in 26.4 seconds. [Themed hardware pass](theme-validation.json) · [Earlier six-roll baseline](bar-validation.json). |

The submitted pull request links the [terms for authors](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) and the [contest rules](https://busy.app/pages/terms-of-js-apps-contest). The hardware and emulator observations are recorded separately above.
