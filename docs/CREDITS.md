# Music and artwork

Studio 149 transcribed the following short, instrumental excerpts as punched-paper data. The note and rest values are in [music.ts](../src/music.ts). The source links identify the historical compositions.

| Strip | Work | Historical reference |
| --- | --- | --- |
| Für Elise | Ludwig van Beethoven, Bagatelle in A minor, WoO 59 | [Beethoven-Haus Bonn work catalogue and first edition](https://www.beethoven.de/de/work/view/5327609864912896/) |
| Ode to Joy | Ludwig van Beethoven, Symphony No. 9 in D minor, Op. 125, finale | [Staatsbibliothek zu Berlin, Beethoven collection](https://staatsbibliothek-berlin.de/de/beethoven-sammlung) |
| Brahms’s Lullaby | Johannes Brahms, Wiegenlied, Op. 49 No. 4 | [Historical score listing, including first edition](https://imslp.org/wiki/5_Lieder,_Op.49_%28Brahms,_Johannes%29) |

All sixteen sound files are studio-generated. Each note uses a fundamental and three slightly inharmonic partials, with a short attack and independent decays. To regenerate the signed 16-bit, 44.1 kHz mono PCM files, run `python3 scripts/make-sounds.py`. The build includes the generated sounds so playing and packaging need only Node.

Studio 149 created the roll, reading fork, engraved lid, clockwork bird and launcher icons. The app and its original assets are distributed under the [MIT license](../LICENSE). The bundled dependency attributions are in [THIRD-PARTY-NOTICES.txt](../src/resources/THIRD-PARTY-NOTICES.txt).
