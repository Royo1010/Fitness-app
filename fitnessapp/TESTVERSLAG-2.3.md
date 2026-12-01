# Ritme 2.3

De volledige oefenvolgorde, voorschriften en Nederlandstalige instructies staan in de [programmaspecificatie](sources/fitnessprogramma_v2_3_volledig.md). De [changelog](CHANGELOG.md) noemt de toegevoegde en uitgefaseerde oefeningen. Het bestand `sources/fitnessprogramma_v2_3.json` is de bron van `dist/program.json`. De build vergelijkt beide bestanden.

De volgorde is Lower A, Upper A, Lower B, Upper B in beide varianten. De bestaande maandagrotatie en standaardreferentie van 30 november 2026 blijven in gebruik. Een eventueel door de gebruiker opgeslagen weekanker blijft behouden. Beide weken hebben 63 reguliere werksets of 65 inclusief de optionele push-ups. De fysiotherapiesets volgen het voorschrift en staan apart.

Nieuwe sessies bevatten één fysiotherapiekaart met dezelfde oefening-ID in alle varianten. Die kaart gebruikt expliciet geregistreerde sets voor de linkerarm, met maximaal zes herhalingen per set. Onbekende waarden blijven leeg. De statistiek telt één uitgevoerd fysiotherapiemoment per gepland trainingstype per kalenderweek, ook wanneer dezelfde training meer dan eens voorkomt. Het wijzigingspakket bevat geen aparte invoerroute voor dezelfde sessie.

Begonnen en afgeronde trainingen bewaren het toenmalige voorschrift, de instructies, de sets en hun ID’s. Alleen nieuwe sessies gebruiken het v2.3-programma. De databaseversie en het back-upformaat blijven 1. De nieuwe velden zijn aanvullend. Er is geen opslagreset of herschrijving van bestaande sessies nodig.

## Controles

| Controle | Resultaat |
| --- | --- |
| `npm --prefix fitnessapp test` | 105 geslaagd |
| `node --test .github/scripts/*.test.cjs` | 36 geslaagd |
| `npm --prefix fitnessapp run build:pages` | Geslaagd, inclusief controle van programma, cacheversie en distributie |
| `node scripts/test-browser.mjs` | Geslaagd in Chromium met geïsoleerde opslag en mobiele emulatie |

De browserproef controleerde beide keuzeplaatsen, 46 tekstgidsen, optionele push-ups, invoer in kilogram, afstand en tijd, het fysiotherapievoorschrift, overslaan en vier uitgevoerde fysiotherapiemomenten. Ook lichte en donkere weergave, breedtes van 320 tot 1024 pixels, offline export en herstel van een opslagfout zijn getest. De PWA-proef wisselde op dezelfde origin naar een build met de v2.3-programmabron en controleerde dat een begonnen v2.2-training na herladen haar oorspronkelijke schema en geregistreerde waarden behield. Native Safari en een fysieke iPhone zijn niet gebruikt.

De bestaande GitHub Actions- en Pages-configuratie kan deze wijziging bouwen en publiceren. De daadwerkelijk gepubliceerde versie is te controleren via `/Fitness-app/release.json`.
