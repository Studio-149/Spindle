# Spindle catalog submission packet

**1.0.0 · Music · `dev.studio149.spindle`.** The [source revision for this packet](https://github.com/Studio-149/Spindle/commit/9d5101bb667ea42c24f3bb3de68bd222497b46a2) includes the front-screen controls and restores the prior song when the editor is cancelled. The [app review](https://github.com/Studio-149/Spindle/pull/1) contains the proposed changes for Studio 149.

Copy the [catalog manifest](catalog/manifest.yml) to `applications/dev.studio149.spindle/manifest.yml` when entering. The [PR draft](catalog/PR-DRAFT.md) contains the control descriptions, authorship disclosures, and author checklist. The public source carries the [nine front and five rear screenshots](../screenshots), [music credits](CREDITS.md) and [playtest guide](PLAYTEST.md).

## Verification

| Item | Result |
| --- | --- |
| Source and automated checks | The pinned revision passed typechecking, 27 unit tests and 29 native emulator checks. [GitHub Actions run for this revision](https://github.com/Studio-149/Spindle/actions/runs/47512739553) |
| Front controls | On firmware 1.5.1, API 27.16.0, each of seven library choices matched its expected front-panel pixels. Confirming a built-in song showed its matching loaded title. The personal menu showed distinct Play and Edit cards. The editor showed the selected E and the preceding C, C and rest. Cancelling returned to the previous song and detent. [Native screens](front-controls.png) |
| Catalog preflight | The [upstream tools](https://github.com/busy-app/busy-apps-catalog/tree/d4fbe5740c12ad95ac48b26e15262415c1298002) checked the pinned source, its no-network build, package, image format, MIT license, manifest, Music category and single-file catalog change. |
| Catalog-format package | 1,150,343 bytes, SHA-256 `91a8ffb73093af2ee6f82ee6d76a3e78fcaa769d986a79aecf4a96ccc70a843e`. Its 73 payload files match the CLI package byte-for-byte. |
| Physical Bar | Desk-distance readability of the new lettering and the first pluck after silence are open to a physical listening test. |

The prepared packet leaves the [author declarations](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) and [contest opt-in](https://busy.app/pages/terms-of-js-apps-contest) for the entrant. The [original nine-second performance](https://raw.githubusercontent.com/Studio-149/Spindle/9d5101bb667ea42c24f3bb3de68bd222497b46a2/docs/performance.mp4) demonstrates the instrument playing. The front-screen walkthrough above illustrates the current menu.
