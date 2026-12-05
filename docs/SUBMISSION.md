# Spindle catalog submission packet

**Ready for author review; not submitted.** Spindle 1.0.0 is a Music entry under `dev.studio149.spindle`. The draft pins [the exact public source](https://github.com/Studio-149/Spindle/commit/fd70f972b70ef4cd9778435e1c48d071333a6b67), not the moving head of main.

- [Catalog manifest](catalog/manifest.yml): the only file to copy into the catalog is `applications/dev.studio149.spindle/manifest.yml`.
- [Pull request draft](catalog/PR-DRAFT.md): proposed text and AI disclosure. Every author declaration and the optional contest checkbox are unchecked.
- [Native screenshots](../screenshots): seven front and five rear captures from the official emulator. The cover shows the paper roll in motion. The nine-second [demonstration](https://raw.githubusercontent.com/Studio-149/Spindle/fd70f972b70ef4cd9778435e1c48d071333a6b67/docs/performance.mp4) is a separate link, not a catalog screenshot or manifest field.
- [Music and asset credits](CREDITS.md), [playtest notes](PLAYTEST.md), and [release notes](../CHANGELOG.md).

## Verification

| Check | Result |
| --- | --- |
| Source build | [CI for the exact source pin](https://github.com/Studio-149/Spindle/actions/runs/47460029028). The local clean lockfile install, typecheck, 21 unit tests and dependency audit passed. |
| Official emulator | Firmware 1.5.1 / API 27.16.0. All 28 native smoke checks passed on the direct build, including forward and reverse notes, two rests, manual takeover, fast and steady cranking, stamps, personal-strip persistence and mute. |
| Local catalog preflight | The [upstream tools](https://github.com/busy-app/busy-apps-catalog/tree/d4fbe5740c12ad95ac48b26e15262415c1298002) cloned the exact public pin and ran the build with networking disabled. Package, license, manifest, media, catalog and single-file scope checks found no technical issues. The only required local finding, author attestation, was intentionally left unset. This was not a hosted catalog check. |
| Catalog-style archive | 1,144,756 bytes, SHA-256 `98908b36e006bef3a77cd74a4690ad694722297ea09f7997afdbb535f7055b32`. All 62 payload files match the direct CLI build byte-for-byte. |
| Physical validation | Observed the original roll library opening on the rear while the front still looked like the paper. The corrected candidate clearly shows the selected title on both displays in the emulator. |

Before an eventual submission, review the [terms for authors](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) and, if entering, the [contest rules](https://busy.app/pages/terms-of-js-apps-contest). Nothing here accepts either set of terms. Physical listening and wheel feel are not covered by emulator tests.
