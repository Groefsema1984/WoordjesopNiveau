# Woordjes op Niveau

Woordjes leren voor Engels, Duits, Frans en Spaans op de middelbare school. Onderdeel van **Op Niveau**.

1. **Lijst maken**: maak een foto van de woordenlijst (of plak de tekst). De app leest de woordjes; de leerling controleert ze.
2. **Oefenen**: elke dag een korte ronde. Nieuwe woorden eerst bekijken, dan meerkeuze, dan met hint, dan zelf typen. Wat goed gaat komt later terug (gespreide herhaling), wat fout gaat meteen weer.
3. **Precies nakijken**: lidwoord vergeten, accent of umlaut vergeten, hoofdletter of tikfout telt als *bijna goed*, met uitleg.
4. **Toetsdatum**: de app verdeelt de woorden over de dagen tot de toets en zegt hoeveel minuten per dag nodig is.
5. **Proefoverhoring** met cijfer, zoals op school.

## Gratis en met abonnement

| | Zonder account | Met Woordjes in het Op Niveau-abonnement |
| --- | --- | --- |
| Woordenlijsten | 1 tegelijk | onbeperkt |
| Foto lezen | in de browser (Tesseract) | slimme tekstherkenning (Claude) op de server, foto wordt niet bewaard |
| Bewaren | op dit apparaat | ook in de ouderomgeving, op meerdere apparaten |
| Ouder ziet voortgang | nee | ja, in het ouderportaal |

Prijs: €1,50 per maand of €12 per jaar per kind, los of als extra bij Rekenen of Taal op Niveau (met gezinskorting). De server en de prijzen staan in de repo RekenenopNiveau (`platform/`).

## Techniek

Gewone HTML, CSS en JavaScript-modules, geen bouwstap. Alles werkt offline (service worker), de leerstaat staat in `localStorage` (`won-v1`).

| Bestand | Inhoud |
| --- | --- |
| `js/kern.js` | Tekst lezen, nakijken per taal, herhaalschema, dagplan tot de toets, cijfer, samenvoegen |
| `js/hulp.js` | Opslaan, koppelen en synchroniseren met de ouderomgeving, foto verkleinen en lezen, voorlezen |
| `js/app.js` | Schermen en knoppen |
| `huisstijl/` | Op Niveau-huisstijl (lettertypen, kleuren, logo's) |

## Testen

```
node tests/kerntest.mjs
python3 -m http.server 8790 --bind 127.0.0.1 &   # in deze map
node tests/apptest.mjs                           # Playwright
```

© 2026 Op Niveau. Alle rechten voorbehouden.
