# ENGEL SPA – erster Projektstand

Eigenständige SPA-Website für Hotel Engel am See. GitHub Pages dient als Hosting, Firebase/Firestore speichert Inhalte und Anfragen, Firebase Authentication schützt den Team-Bereich und EmailJS benachrichtigt die Rezeption.

## 1. GitHub

1. Neues Repository `engel-spa` erstellen.
2. Alle Dateien und Ordner aus diesem Paket hochladen.
3. Unter **Settings → Pages** `Deploy from a branch` wählen, Branch `main`, Ordner `/root`.
4. Die Website ist anschließend unter `https://DEIN-USERNAME.github.io/engel-spa/` erreichbar.

## 2. Firebase

1. Ein eigenes Firebase-Projekt für ENGEL SPA erstellen (empfohlen, damit die Gästemappe getrennt bleibt).
2. Eine Web-App registrieren und die Konfiguration aus **Projekteinstellungen → Allgemein** in `js/firebase.js` eintragen.
3. Authentication → Sign-in method → **E-Mail/Passwort** aktivieren.
4. Unter Authentication einen Team-Benutzer anlegen.
5. Firestore Database erstellen.
6. Den Inhalt aus `firestore.rules` unter Firestore → Rules veröffentlichen.

Die Firebase-Web-Konfiguration ist im Browser sichtbar. Das ist normal; Zugriffsschutz erfolgt durch Authentication und Firestore Security Rules. Die Regeln vor Livegang mit Firebase Emulator/Rules Playground testen und auf die tatsächlichen Teamrollen einschränken.

## 3. EmailJS

In `js/app.js` eintragen:
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID`
- `RECEPTION_EMAIL`

Das EmailJS-Template sollte mindestens diese Variablen verwenden:
`{{to_email}}`, `{{request_id}}`, `{{treatment}}`, `{{requested_date}}`, `{{time_preference}}`, `{{alternative}}`, `{{guest_name}}`, `{{room}}`, `{{message}}`.

Wichtig: Im EmailJS-Dashboard Empfänger/To-Feld fest auf die offizielle Rezeptionsadresse setzen und nicht ungeprüft vom Browser übergebene Empfänger akzeptieren. Die Platzhalter in `app.js` vor dem Livegang ersetzen.

## 4. Vor Veröffentlichung zwingend erledigen

- Beispiel-Treatments, Bilder, Texte, Dauer und Preise durch freigegebene Hotelinhalte ersetzen.
- Datenschutzhinweis und Einwilligungstext mit dem Hotel/Datenschutzverantwortlichen abstimmen.
- Firebase Rules und EmailJS-Versand testen.
- Spam-/Missbrauchsschutz ergänzen (z. B. Firebase App Check, Rate Limiting oder serverseitige Vermittlung). Öffentliche Firestore-Create-Regeln allein sind kein vollständiger Spam-Schutz.
- Keine Gesundheitsdetails oder sensiblen Angaben im Freitext abfragen.
- E-Mail-Fehlerbehandlung: Eine Anfrage wird zuerst in Firestore gespeichert. Falls EmailJS anschließend fehlschlägt, bleibt sie im Team-Dashboard sichtbar.

## 5. Aktueller Funktionsumfang

- Eigenständige responsive SPA-Landingpage.
- Treatment-Anfrage mit Wunschdatum, Tageszeit, Gastname, Zimmernummer und Nachricht.
- Speicherung jeder Anfrage als eigener Firestore-Datensatz in `spaRequests`.
- EmailJS-Benachrichtigung, sobald konfiguriert.
- Teamzugang ausschließlich über URL-Parameter `?team`, Login via Firebase Authentication.
- Team-Dashboard mit Anfrageliste und kleinem Editor für den Einleitungstext.

Der Admin-Link `?team` ist nur eine Zugangsnavigation, keine Sicherheitsmaßnahme. Die eigentliche Sicherheit muss durch Firebase Authentication und Firestore Security Rules gewährleistet sein.

Alle Treatments, Preise und Bilder im ersten Stand sind ausdrücklich Platzhalter.
