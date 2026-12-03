# Dekking: wat Woordjes op Niveau oefent en hoe

Woordjes op Niveau heeft geen eigen vragenbank. Het kind oefent de woordenlijst die het van school krijgt (foto of geplakte tekst). Dit overzicht laat zien welke talen en welke vaardigheden de app dekt, en hoe het nakijken en herhalen werkt. De regels staan in `js/kern.js` en worden getest in `tests/kerntest.mjs`.

## Voor wie

Leerlingen in de onderbouw van het voortgezet onderwijs die woordjes leren voor een overhoring. Het past bij het leerdoel woordenschat van de moderne vreemde talen: woorden herkennen en zelf goed (op)schrijven.

## Talen

| Taal | Voorlezen | Lidwoord telt mee | Accenten en tekens | Hoofdletters |
|---|---|---|---|---|
| Engels | Britse stem (en-GB) | nee (the, a, an mag weg) | n.v.t. | nee |
| Duits | de-DE | ja (der, die, das), met kleurtip voor het geslacht | ä, ö, ü en ß | ja: zelfstandig naamwoord met hoofdletter |
| Frans | fr-FR | ja (le, la, l', les, un, une) | é, è, ê, ç enzovoort | nee |
| Spaans | es-ES | ja (el, la, los, las, un, una) | á, é, ñ enzovoort | nee |

## Nakijken

- **Goed**: precies goed, of een andere vorm die in de lijst staat (gescheiden met `/`, `;` of een komma; wat tussen haakjes staat, mag je weglaten).
- **Bijna goed** (telt niet als fout, wel nog een keer oefenen): het lidwoord ontbreekt of is anders, een accent of umlaut ontbreekt, een Duits zelfstandig naamwoord zonder hoofdletter, of één letter verschil bij woorden van zes letters of meer. De app zegt erbij wat er mis is.
- **Fout**: al het andere. Het goede antwoord staat er meteen bij.
- In de instellingen kies je of een vergeten accent of een verkeerd lidwoord als bijna goed of als fout telt.
- Bij Duits, Frans en Spaans staan knoppen voor de speciale tekens onder het invulveld.

## Oefenstappen per woord

| Stap | Vorm | Wat het kind doet |
|---|---|---|
| 1 | Kennismaken | woord en vertaling bekijken en horen |
| 2 | Herkennen | meerkeuze uit vier woorden van dezelfde lijst |
| 3 | Met hint | zelf typen, met het lidwoord en de eerste letter(s) als hulp |
| 4 | Zelf typen | zelf typen zonder hulp |
| 5 | Zeker | op twee verschillende dagen goed getypt |

Didactiek: eerst herkennen, dan zelf ophalen (retrieval practice), en gespreid herhalen. Een fout zet het woord één stap terug en het komt binnen een minuut terug. Een woord in stap 4 komt pas terug na 1, 2, 4 en daarna 8 dagen. Elke ronde heeft hooguit 12 woorden, waarvan hooguit 6 nieuwe.

## Toetsplanning

- De leerling zet de toetsdatum. De app verdeelt de nieuwe woorden zo dat alles uiterlijk twee dagen voor de toets gezien is, en zegt hoeveel minuten per dag nodig is.
- De laatste dag is voor de **proefoverhoring** met een cijfer zoals op school (1 tot 10, bijna goed telt half), met advies: vanaf 8 "klaar voor de toets".

## Wat (nog) niet

- Geen eigen woordenlijsten per methode: de app gebruikt de lijst van het kind.
- Geen uitspraak inspreken of beoordelen.
- Geen grammatica (vervoegingen, naamvallen): daarvoor is Engels op Niveau bedoeld, of later aparte apps.
