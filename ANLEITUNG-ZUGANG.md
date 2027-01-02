# Party-Code einrichten

Gäste kommen nur noch mit dem Party-Code hinein. Er steckt im QR-Code, eintippen geht auch.
Technisch ist er das Passwort eines gemeinsamen Gäste-Kontos (`gast@example.com`), das die Bar-App selbst anlegt.

## Einmalig, in dieser Reihenfolge
1. Firebase → Firestore Database → **Regeln**: Inhalt von `firestore.rules` einfügen, `DEINE@MAIL.de`
   durch die E-Mail des Bar-Kontos ersetzen, **Veröffentlichen**.
2. Bar-App → **QR-Code** → „Code festlegen“. Danach erscheint der neue QR-Code.
3. Firebase → Authentication → Einstellungen → **Nutzeraktionen**: Registrierung („Erstellen“) abschalten.
   Erst nach Schritt 2, sonst kann die Bar-App das Gäste-Konto nicht anlegen.

## Danach
- **Stornieren**: Gäste können offene Bestellungen stornieren, sobald die Regeln aus `firestore.rules` mit der Zeile
  „Gäste dürfen stornieren“ veröffentlicht sind. Da sich alle Gäste ein Konto teilen, prüft Firebase nicht,
  wem die Bestellung gehört; die App zeigt den Knopf nur bei eigenen.
- **Neuer Code**, z. B. nach einer Party: Bar-App → QR-Code → „Code ändern“. Alte QR-Codes gelten dann nicht mehr,
  schon angemeldete Handys spätestens nach etwa einer Stunde.
- **iPhone-App vom Home-Bildschirm**: Dort einmal „QR-Code scannen“ antippen oder den Code eintippen, iOS trennt sie von Safari.
- **Grenze**: Wer den Code hat, kann ihn weitergeben und mit Fachwissen auch das Passwort des Gäste-Kontos ändern.
  Dann in Firebase unter Authentication das Konto `gast@example.com` löschen, die Registrierung kurz
  einschalten und in der Bar-App den Code neu festlegen.
