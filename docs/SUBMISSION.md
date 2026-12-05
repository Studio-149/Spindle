# Spindle catalog submission packet

**Ready for author review; not submitted.** Spindle 1.0.0 is a Music entry under `dev.studio149.spindle`. The draft pins [the exact public source](https://github.com/Studio-149/Spindle/commit/857c7c8e19a3c8bd96ecf75a34bbe4b6e2d93d2b), not the moving head of main.

- [Catalog manifest](catalog/manifest.yml): the only file to copy into the catalog is `applications/dev.studio149.spindle/manifest.yml`.
- [Pull request draft](catalog/PR-DRAFT.md): proposed text and AI disclosure. Every author declaration and the optional contest checkbox are unchecked.
- [Native screenshots](../screenshots): seven front and five rear captures from the official emulator. The cover shows the paper roll in motion. The nine-second [demonstration](https://raw.githubusercontent.com/Studio-149/Spindle/857c7c8e19a3c8bd96ecf75a34bbe4b6e2d93d2b/docs/performance.mp4) is a separate link, not a catalog screenshot or manifest field.
- [Music and asset credits](CREDITS.md), [playtest notes](PLAYTEST.md), and [release notes](../CHANGELOG.md).

## Verification

| Check | Result |
| --- | --- |
| Source build | Clean lockfile install, typecheck, 21 focused tests and dependency audit passed. [GitHub Actions](https://github.com/Studio-149/Spindle/actions) is separate from the local exact-package validation. |
| Official emulator | Firmware 1.5.1 / API 27.16.0. All 25 native checks passed, including every note in all six extended rolls, six themes through all display states, lead-in cancellation, reverse, stamps, mute and clean exits. [Exact-package timing report](native-validation.json). |
| Timing | All 353 notes were emitted in order. Measured lead-ins were 754–776 ms and 95th-percentile inter-note timing errors 3–7 ms per roll on the emulator. These are not measurements of the physical speaker. |
| Local catalog preflight | The [upstream tools](https://github.com/busy-app/busy-apps-catalog/tree/d4fbe5740c12ad95ac48b26e15262415c1298002) cloned the exact public pin and built it with build-time networking disabled. Package, license, manifest, media and catalog checks found no technical issues. The author attestation was intentionally left unset. This was not a hosted catalog check. |
| Catalog-style archive | 1,301,095 bytes, SHA-256 `e58108b8ebe3997c3dd4236b1f364d875b5dc7c5c6af0b5f190586c08db4e85f`. All 93 payload files match the direct CLI build byte-for-byte. |
| Physical validation | Verified the exact themed build on the Bar, saw all six front picker cards, and ran Jingle Bells through to its themed bow in 26.4 seconds. [Themed hardware pass](theme-validation.json) · [Earlier six-roll baseline](bar-validation.json). |

Before an eventual submission, review the [terms for authors](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) and, if entering, the [contest rules](https://busy.app/pages/terms-of-js-apps-contest). Nothing here accepts either set of terms. Physical listening and wheel feel are not covered by emulator tests.
