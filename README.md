[README.txt](https://github.com/user-attachments/files/35578446/README.txt)
# ENGEL SPA – Website + Team-Editor

## Dateien
- `index.html` – öffentliche SPA-Seite und Team-Dashboard
- `app.js` – Firebase-Anbindung, Inhalte-Editor, Treatment-Anfragen
- `firebase.js` – Verbindung zum bestehenden Firebase-Projekt

## Einbau
1. Im GitHub-Repository `engel-am-See-SPA` die drei Dateien `index.html`, `app.js` und `firebase.js` durch diese Version ersetzen.
2. Committen und warten, bis GitHub Pages deployed hat.
3. Team-Login öffnen: `https://df42kn2gsg-hue.github.io/engel-am-See-SPA/?team=1`
4. Mit dem bestehenden Firebase-Auth-Teamkonto anmelden.

## Was im Team-Bereich bearbeitbar ist
- Startseite: Hero, Einleitung, Abschnittsüberschriften, Concierge-Text, Footer
- SPA-Bereiche: hinzufügen, bearbeiten, entfernen
- Treatments: Namen, Kategorie, Beschreibung, Dauer und Preis
- FAQ & Informationen: hinzufügen, bearbeiten, entfernen
- Concierge-Anfragen: ansehen und Status ändern

## Firebase
Die SPA verwendet dasselbe Firebase-Projekt wie die Gästemappe (`hotel-engel-am-see-gaestemappe`). Die Inhalte liegen unter `spa/content`, Anfragen unter `spaRequests`.

### Firestore Rules – vor Livegang prüfen
Die folgenden Regeln sind ein Beispiel für die benötigte Zugriffstrennung. Bestehende Regeln der Gästemappe NICHT blind überschreiben. Diese Regeln müssen in die vorhandenen Regeln integriert werden, ohne bestehende Funktionen zu brechen:

```javascript
match /spa/{document} {
  allow read: if true;
  allow write: if request.auth != null;
}
match /spaRequests/{requestId} {
  allow create: if request.resource.data.keys().hasAll([
    'treatment','requestedDate','guestName','room','privacyAccepted','status','createdAt'
  ]) && request.resource.data.privacyAccepted == true;
  allow read, update: if request.auth != null;
  allow delete: if false;
}
```

Wichtig: Das obige Beispiel erlaubt jedem angemeldeten Firebase-Nutzer, SPA-Inhalte zu ändern. Für ein produktives Setup sollte der Zugriff auf eine dedizierte Admin-E-Mail oder ein Admin-Claim begrenzt werden. Falls eure bestehenden Regeln restriktiver sind, müssen sie entsprechend ergänzt werden.

## Hinweis
Der SPA Concierge speichert Anfragen in Firestore. Es wird in dieser Version KEINE automatische ASA- oder SHORE-Buchung ausgelöst. Die Rezeption prüft die Verfügbarkeit manuell und übernimmt bestätigte Termine in ASA.
