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
| Doen | E | Y | knop in beeld |
| Sluipen | C | linkertrigger | pijl omlaag |
| Miauwen of blazen | Q | B | luidspreker |
| Gekke vijf minuten | R | rechterstick indrukken | bliksem |

## Hoe Poekie loopt

De gang volgt metingen aan echte katten.

* Paslengte, tempo en hoe lang een poot blijft staan: Gálvez López en anderen, Zoology 114 (2011), 224 tot 232.
* Volgorde van de poten en het deinen van het lijf: Bishop en anderen, PLoS ONE (2008), PMC2583958.
