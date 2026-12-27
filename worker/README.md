# Push-Mitteilungen einrichten

Der Worker verschickt Mitteilungen, die auch bei geschlossener App ankommen:
neue Bestellungen an die Bar, „fertig“ an den Gast. Firebase bleibt im kostenlosen Spark-Tarif.
Die Firestore-Regeln müssen nicht geändert werden.

## Einrichten (einmalig, im Browser)
Die Namen der Menüpunkte können bei Cloudflare leicht abweichen.

1. Konto auf https://dash.cloudflare.com anlegen, Tarif „Free“.
2. **Storage & Databases → KV**: Namespace `hausbar-push` anlegen.
3. **Workers & Pages → Create → Worker**: Name `hausbar-push`, „Deploy“.
4. **Edit code**: Inhalt durch `push-worker.js` ersetzen, „Deploy“.
5. Im Worker unter **Bindings**: KV-Namespace hinzufügen, Variable name `PUSH`, Namespace `hausbar-push`.
6. Im Worker unter **Settings → Variables and Secrets**: Variable `BAR_MAIL` mit der E-Mail des Bar-Kontos.
7. `https://hausbar-push.DEIN-NAME.workers.dev/key` einmal öffnen. Es muss `{"key":"B…"}` erscheinen.
8. Die Adresse ohne `/key` in `index.html` **und** `bar.html` bei `PUSH_URL` eintragen.

## Geräte
- **iPad/iPhone** (ab iOS 16.4): Seite über Teilen → „Zum Home-Bildschirm“ hinzufügen, von dort öffnen,
  auf der Bar einloggen und „🔔 Benachrichtigungen einschalten“ tippen. In Safari allein geht es nicht.
- **Android/Computer**: im Browser „🔔 Benachrichtigungen einschalten“ tippen.
- Ein Bar-Gerät bleibt 90 Tage angemeldet, jedes Öffnen der App verlängert das.

## Gut zu wissen
- Den KV-Eintrag `vapid` nicht löschen: Er ist der Absenderschlüssel. Ohne ihn muss `/key` neu geöffnet
  werden, und jedes Gerät bekommt erst nach dem nächsten Öffnen der App wieder Mitteilungen.
- Kommt nichts an: im Worker unter **Logs** nachsehen, Fehler der Push-Dienste stehen dort.
