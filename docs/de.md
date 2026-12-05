# Zwift Sensor

Zwift-Aktivität: online, Leistung, Herzfrequenz, Tempo, Höhe und Fortschritt.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche **Zwift Sensor** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Zwift hat keine öffentliche API. Wie die Home-Assistant-Integration [zwift_hass](https://github.com/snicker/zwift_hass) meldet sich diese Integration mit einem Zwift-Konto an und liest den Live-Status eines Fahrers über die Zwift-Cloud (Internetzugang nötig, kein lokaler Kanal). Ein eigenes Zwift-Konto wird empfohlen.

Fülle den Tab **Konfiguration** aus:

- **Zwift-E-Mail** und **Zwift-Passwort**: das Zwift-Konto (das Passwort speichert Gladys als Geheimnis).
- **Spieler-ID**: die ID des Fahrers, die Zahl in der Profil-URL von Zwift.
- **Aktualisierungsintervall**: wie oft Zwift gelesen wird (mindestens 60 Sekunden).

Mit **Zwift-Verbindung testen** prüfst du die Einstellungen. Öffne dann den Tab **Erkennung** und füge den Fahrer hinzu.

## Verwendung

Das Fahrergerät liefert: online, Leistung (W), Herzfrequenz, Trittfrequenz, Tempo (km/h), Höhe (m), Strecke (km) und Zwift-Level. Ist der Fahrer nicht im Spiel, sind „online“ und die Live-Werte 0.

## Szenen und Dashboards

- **Auslöser**: _Fahrer ist auf Zwift_, _Fahrer hat Zwift verlassen_ (Variable `distance`) und _Fahrer steigt ein Level auf_ (Variable `level`). Jeder löst einmal pro Änderung aus, nie beim ersten Lesen nach dem Start.
- **Aktion**: _Fahrer jetzt lesen_ liest Zwift sofort und gibt `online`, `power`, `heart_rate` und `speed` an die nächsten Aktionen weiter.
- **Widget**: _Zwift-Fahrer_ zeigt Live-Leistung, Puls und Tempo, den Online-Status, Level und Strecke sowie eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Frage im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-zwift-sensor/issues).
