# Poekie, baas in huis

Een third person kattengame in de browser, voor computer en telefoon.

* `game/` is het spel zelf. Start een webserver in die map (`python3 -m http.server`) en open de pagina.
* `bouw/kamer.py` bouwt de woonkamer in Blender en berekent het licht. Daarna maakt `bouw/nabewerking.py` er plaatjes van.
* `bouw/kat.py` maakt van het ruwe 3D model een kat met botten en vacht.

## Bediening

| Actie | Toetsenbord | Controller | Telefoon |
| --- | --- | --- | --- |
| Lopen | WASD of pijltjes | linkerstick | linkerduim slepen |
| Rondkijken | muis | rechterstick | rechterduim slepen |
| Rennen | Shift | rechtertrigger | stick helemaal uit |
| Springen | spatie | A | pijl omhoog |
| Tik met de poot | F of klik | X | pootje |
| Doen (witte stip) | E, F of klik | Y of X | pootje of de stip |
| Sluipen | C | linkertrigger | pijl omlaag |
| Miauwen of blazen | Q | B | luidspreker |
| Gekke vijf minuten | R | rechterstick indrukken | bliksem |

## Rustig beeld

Tijdens het spelen staat er geen uitleg in beeld. Een witte stip betekent dat je iets kunt doen, bolletjes bovenin tonen kort de voortgang. De lijst met opdrachten staat in het menu, een opdracht aantikken zet er een baken bij.

## Hoe Poekie loopt

De gang volgt metingen aan echte katten.

* Paslengte, tempo en hoe lang een poot blijft staan: Gálvez López en anderen, Zoology 114 (2011), 224 tot 232.
* Volgorde van de poten en het deinen van het lijf: Bishop en anderen, PLoS ONE (2008), PMC2583958.

## Buiten

Via het kattenluik komt Poekie in de tuin en op straat. Binnen en buiten zijn twee werelden met elk hun eigen botsblokken (`wissel` in `js/fysica.js`) en tekenlaag (laag 0 en 1).

* `js/tuin.js` bouwt de plek: hoogtes, wegen, sloten, bomen en daken uit `assets/buurt.json`. De eigen tuin is met de hand nagebouwd.
* `js/omgeving.js` bevat de gemeten omgeving: bestrating, wegmarkering, heggen, bomen, struiken, dakvlakken en kleuren.
* `js/materialen.js` maakt de materialen uit foto's met reliëf, het glas met een kamer erachter en de grond (kleuren komen van een gemeten kaart).
* `js/groen.js` heeft bomen, heggen, struiken, bloemen en gras dat met de camera meeloopt.
* `js/aankleding.js` en `js/inrichting.js` zetten de spullen neer: terras, struiken, planten, straat.
* `js/leven.js` heeft eenden, reiger, egel, voetbal, bladerhopen, was, fietsen en kabouters.
* `js/buiten.js` regelt lucht, licht en natte pootafdrukken.
* `bouw/materiaal.py` maakt de texturen in `assets/buiten` uit losse foto's.
* `js/buitenspel.js` bevat de dieren, de buitenopdrachten en de twaalf visjes buiten.
* `bouw/buiten.py` maakt `buurt.json` uit ruwe open data. De ligging en de ruwe data staan bewust niet in deze map.

Bronnen: 3DBAG door tudelft3d en 3DGI (CC BY 4.0), BAG en BGT van het Kadaster, AHN. Hoogtes van heggen, bomen en daken komen uit het AHN5 (via GeoTiles van de TU Delft). Maten en kleuren van bestrating, daken en groen zijn afgelezen van de luchtfoto van Beeldmateriaal Nederland (CC BY 4.0), de foto zelf zit niet in het project. Kleuren van gevels, de plek van ramen aan de buitenkant en de aankleding zijn een schatting.
