# Open artwork search (checked 2026-12-25)

All paths are relative to `(مجلد البحث المؤقت)`. Contact sheets are in `sheets/`. Raw downloads (1.9 GB) are in `_dl/`, my scripts in `_scripts/`.
"Read" says where I read the licence. Nothing has been tried inside the app.

## Winners

| Need | Source | Licence (where read) | Files, size | Path | Sheet | Fit and catches |
|---|---|---|---|---|---|---|
| Playing cards | [Adrian Kennard](https://www.me.uk/cards/) | CC0 (site footer) | 3 decks × 56 SVG; 704 KB each, 220 KB gzipped | `cards/deck-standard`, `deck-medium-index`, `deck-large-index` | `cards.png` | Real traditional courts, 52 + 2 jokers + 2 backs. The large index reads best in a crowded phone hand. Ace of spades generated without his link. |
| Card backs | [OGA back vectors](https://opengameart.org/content/playing-cards-back-vector-svg) | CC0 (OGA page) | 15 SVG, 524 KB | `cards/backs` | `cards.png` | Transparent: must sit on a white card. |
| Chess, first choice | RhosGFX set, fetched from [lila](https://github.com/lichess-org/lila/tree/master/public/piece/rhosgfx) | CC0 (lila COPYING.md only; author page on itch.io blocked) | 12 SVG, 52 KB | `chess/rhosgfx` | `chess.png` | Thick dark outline like our cast. King has a cross. |
| Chess, king without a cross | "papercut", Nikolay Anzarov, from lila | CC BY 4.0, credit (lila COPYING.md only) | 12 SVG, 60 KB | `chess/papercut` | `chess.png` | Crown king, calm look. |
| Draughts, backgammon, ludo, pawns, chips | [Kenney Boardgame Pack](https://opengameart.org/content/boardgame-pack) | CC0 (license.txt) | 8 SVG sheets, 431 PNG, 2.4 MB | `pieces` | `pieces-dice-chips.png` | 7 colours. PNGs are only 64 px: cut shapes from the SVG sheets. No turquoise, orange or pink set, so recolour for 8 players. |
| Dice | same pack | CC0 (license.txt) | 2 SVG sheets, 24 PNG, 172 KB | `dice` | `pieces-dice-chips.png` | Clean flat faces, not 3D. |
| Dominoes; okey blank tile | [Kenney Domino Pack](https://opengameart.org/content/domino-pack) | CC0 (License.txt) | 58 SVG + 58 PNG, 1.1 MB (one colour, SVG: 9 KB gzipped) | `domino` | `domino.png` | Double-six only. `tile_empty` can carry okey numbers. The domino train game needs extra pips if it goes above six. |
| Wood, marble, paper, sand, leather, velvet | [ambientCG](https://docs.ambientcg.com/license/), [Poly Haven](https://polyhaven.com/license) | CC0 (licence pages) | 20 WebP, 512 px, 480 KB total | `textures` | `textures.png` | `Wood026`, `Wood066`, `teak_veneer`, `Marble021` are the strongest. The three `felt-*` files are ambientCG Fabric030 tinted by me. Tiling after the resize not tested. |
| Ships | Kenney Watercraft Kit, [mirror](https://github.com/shorepine/kenney) | CC0 (repo LICENSE.txt) | 50 WebP, 328 KB | `ships/top`, `ships/iso` | `ships.png` | 3D models that I rendered to transparent 256 px pictures. No warships, no dhow. |
| Tanks | Kenney Tank Pack, Topdown Tanks Remastered (same mirror) | CC0 | 275 PNG, 1.2 MB | `tanks/side`, `tanks/top` | `tanks.png` (side view only) | Side view suits our tank game. Retina is about 171 px wide. |
| Sport objects | Kenney targets; pastelki; openclipart; [OGA billiard balls](https://opengameart.org/content/billiard-balls) | CC0; MIT; CC0; CC0 | 99 files, 2.3 MB | `sport` | `sport.png` | Archery, darts, goal, hoop, pins, balls 0–15, racehorse. Mixed styles: prefer Kenney + pastelki. No falcon, dhow, or real goalkeeper. |
| Picture banks, memory, kids | [pastelki](https://github.com/tobob/pastelki-assets) | MIT + no credit needed inside an app (LICENSE, NOTICE.md) | 1,000 SVG, 1.5 MB raw | `pictures/pastelki` | `pastelki-all.png` | Same thick outline as our cast. Its README says it was drawn with AI (Claude). Leave out the Christmas/Easter folder `swieta`, angels, the shrine `domki/kapliczka`, pigs and pork. File names are Polish; `catalog.json` has other languages, no Arabic. |
| Extra animals, gems, fish | Kenney Animal Pack, Puzzle Pack 2, Fish Pack (OGA) | CC0 (License.txt) | 51 SVG, 2.9 MB | `pictures/kenney-*` | partly in `_look/ksurvey.png` | Gems suit colour and shape games. |
| Game backgrounds and tile covers | Kenney Background Elements Remastered (OGA, mirror) | CC0 | 19 PNG, 1024 px backgrounds | `scenery/kenney` | `scenery.png` | Desert scene is good, but it has a pyramid (Egyptian, not Saudi). No ready cover pack exists: compose covers from these files. |
| Saudi scenes | [baraa-saudi-illustrations](https://github.com/baraaapps/baraa-saudi-illustrations) | MIT (LICENSE) | 10 SVG, 52 KB | `saudi/baraa` | `scenery.png` | Dallah, date palm, grocery, stadium, lanterns. Medium quality. Three signs carry the owner's brand «براعة»: edit them. I left out the Kaaba and shopping scenes. |
| Sadu patterns | [Sarmad](https://github.com/njoudbinmujalli/Sarmad-heritage-patterns) | CC BY 4.0, credit (README, LICENSE) | 3 SVG, 384 KB | `saudi/sarmad` | `scenery.png` | Its README says some of the set is AI-made and some curated from existing designs: origin of each file unproven. |
| Characters | Kenney Toon Characters (OGA); Mini Characters and Cube Pets (my renders) | CC0 | 6 SVG sheets, 36 WebP | `characters` | `characters.png`, `_look/ktoon.png` | Fine as extras or bot faces. None look Saudi. I would keep our own eight kids. |
| Effects | Kenney Particle and Explosion packs; [canvas-confetti 1.9.4](https://www.npmjs.com/package/canvas-confetti) | CC0; ISC (LICENSE) | 158 PNG 5.7 MB; 1 JS 25 KB | `effects` | `effects.png` | Shrink the particles before use. Confetti code not run. ISC is not on your accepted list, but it is as permissive as MIT. |
| Sounds | Kenney [Casino](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips), [Interface](https://opengameart.org/content/interface-sounds), Boardgame bonus | CC0 (licence files) | 167 OGG, 2.5 MB | `sounds` | none | Cards, dice, chips, clicks, errors, confirmations. Not listened to. Older iPhones may not play OGG: convert to M4A or MP3. |

## How to fetch again

- Cards: `https://www.me.uk/cards/makeadeck.cgi` with `super=0|1|2`, blank `ace1`, `ace2` and `qr`, and the zip button.
- OGA: `python3 -I _scripts/oga.py <folder> <page-slug>`. It prints the licence shown on the page.
- GitHub: `https://codeload.github.com/<owner>/<repo>/tar.gz/HEAD`. These were not pinned to a commit.
- Textures: `https://ambientcg.com/get?file=<Id>_1K-JPG.zip`, and `https://api.polyhaven.com/files/<id>`.
- 3D kits to pictures: `node _scripts/glb.js <out> <yaw> <pitch> <size> <files.glb>`. The mirror has 49 Kenney kits (4,812 models: food, furniture, cars, nature, minigolf), so this can make more art in one style.

## Runners-up

- Cards: [AustinGabriel deck](https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards) (CC0, 16 MB SVG); Byron Knoll deck on OGA (CC0, courts up to 1.1 MB each); [playing-cards-png-svg](https://www.npmjs.com/package/playing-cards-png-svg) (CC BY, French V/D/R letters, no real courts).
- Chess: celtic by Maurizio Monge (MIT, `chess/celtic`); chessnut (Apache-2.0).
- Mahjong: FluffyStuff tiles (CC0, `mahjong/`). We have no mahjong game.
- Avatars: DiceBear styles (`sheets/avatars-dicebear.png`): adventurer, micah, toon-head, personas CC BY 4.0; open-peeps, lorelei, notionists CC0. No ghutra or abaya look seen in the samples.
- Sounds: `@fastmotion/sfx` (320, CC0), `@wubbleai/community-sfx` (CC0), both on npm.
- Backgrounds: zuujis parallax scenes (CC0). Saudi: openclipart mosque, camel at night (CC0, `scenery/openclipart`).
- Ships: OGA Sea Warfare Set (CC0), real warships but small pixel art.

## Rejected on licence

- lichess staunty, maestro, fresca, cardinal, california and similar: CC BY-NC-SA. **The npm package `cm-chessboard` says MIT but includes staunty (NC-SA) and Wikimedia pieces (SA).**
- lichess cburnett and merida: GPL. `svg-cards`: LGPL. OpenMoji: SA.
- hiroshi-manabe mahjong tiles: no licence found.
- youdevgomaa Islamic patterns: free-use text in a README, but no standard licence and it forbids repackaging the files.
- muslim-illustrations: MIT, but the repo has only a few site pictures, some named after unDraw.
- openclipart "saudi" results: real people and holy text, unsuitable.

## Not reached

- kenney.nl: 403. I used Kenney's OpenGameArt pages and a GitHub mirror instead.
- itch.io and Pixabay: 403 (Cloudflare check). RhosGFX and papercut licences therefore rest on lichess's list.
- Wikimedia Commons: 429 on every try, so **not searched at all**.
- Freesound answers, but I did not search it. SVGRepo, undraw.co, GitLab and Hugging Face not searched either.
