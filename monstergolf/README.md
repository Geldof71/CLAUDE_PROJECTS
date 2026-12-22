# Monstergolf

Een big wave surfgame die volledig in de browser draait. Open `index.html`, installeren is niet nodig.

## Besturing

| Toets | Actie |
| :- | :- |
| ← en → (of A en D) | de wand op en de wand af |
| ↑ (of W) | pompen voor snelheid |
| ↓ (of S) | remmen, zodat je in de tube zakt |
| Spatie | touw loslaten, springen bij de lip, vasthouden om te hurken |
| Shift (of F) | focus: vertraagt de tijd zolang de meter gevuld is |
| C, P, R, M, N | camera, pauze, opnieuw, geluid, muziek |

Op een telefoon veeg je om te sturen en gebruik je de ronde knop. Een gamepad werkt ook.

## Hoe het in elkaar zit

| Bestand | Inhoud |
| :- | :- |
| `js/golf.js` | vorm van de golf, stroming en vooraf berekend licht door het water |
| `js/rit.js` | natuurkunde, tricks, punten en jury |
| `js/plekken.js` | golven, lichtsoorten, boards, opdrachten en surfers |
| `js/modellen.js` | surfer met skelet en ragdoll, board, jetski en kust |
| `js/shaders.js`, `js/beeld.js` | water, lucht en nabewerking in WebGL2 |
| `js/fx.js`, `js/geluid.js` | spray en geluid |
| `js/spel.js` | spelverloop, camera en schermen |

Er worden geen externe libraries of plaatjes gebruikt. Alleen het lettertype komt van Google Fonts.
