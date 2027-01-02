# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Gäste bei privaten Runden mit Familie und Freunden. Sie stehen oder sitzen mit dem Handy in der Hand, suchen einen Drink aus, bestellen und warten.
Die Person an der Bar. Sie mixt zu Hause, schaut aus Armlänge auf ein iPad und hat oft nasse oder volle Hände.

## Product Purpose
Gäste bestellen Cocktails und Mocktails vom Handy, die Bar sieht die Bestellungen sofort und meldet sie fertig. Erfolg heißt: Niemand fragt „Was gibt es?“ oder „Ist meiner fertig?“, und die Bar verliert keine Bestellung.

## Positioning
Keine Gastronomie-Software, sondern die eigene Bar zu Hause: eigene Rezepte und Fotos, Lieblingsdrinks mit Namen, Bewertungen und ein gemeinsamer Verlauf unter Leuten, die sich kennen.

## Operating Context
Abends im Wohnzimmer bei gedämpftem Licht, im Sommer draußen bei Tageslicht, an Festen wie Weihnachten. Gäste kommen über einen QR-Code mit Party-Code hinein. Handy zuerst, Bar auf dem iPad quer und hochkant.

## Capabilities and Constraints
- Karte mit rund 40 Rezepten plus eigenen, Cocktail und Mocktail, Filter nach Spirituose, Suche, Sortierung
- Status offen, fertig, abgeholt; stornieren, bewerten, Lieblingsdrink, Verlauf
- Bar: Bestellungen mit Wartezeit, zusammen mixen, Ausverkauft, Rezepte, Einkauf, QR-Code, Einstellungen
- Eine statische Vorlage ohne Framework, gehostet auf GitHub Pages, Daten in Firebase. Keine fremden Server für Schriften oder Bibliotheken
- Oberfläche vollständig auf Deutsch, Umlaute und „ç“ in Drinknamen
- Das neue Aussehen kommt als zusätzlicher Style. Standard, Tannengrün, Winternacht, Zuckerstange und Speakeasy 1920 bleiben wählbar

## Brand Commitments
Name „Hausbar“. Freundlicher, knapper Ton mit Du. Wuchtige Plakatschrift (Caprasimo) wurde ausdrücklich abgelehnt, ebenso gezeichnete Gläser in Drinkfarbe.

## Evidence on Hand
Echte Rezepte in `src/rezepte.json`. Nicht jeder Drink hat ein Foto, die Karte muss ohne Fotos funktionieren. Keine Preise, keine Werbung, keine erfundenen Angaben.

## Product Principles
1. Bestellen in zwei Tipps, der Stand der eigenen Bestellung steht immer oben.
2. An der Bar zählt Lesbarkeit aus Armlänge vor Dekoration.
3. Persönlich statt professionell: Namen und Lieblinge gehören dazu.
4. Nichts blockiert den nächsten Drink.

## Accessibility & Inclusion
Kontrast mindestens 4,5 : 1, Tippflächen ab 44 Pixel, Bedienung per Tastatur und Screenreader, „Bewegung reduzieren“ wird beachtet.
