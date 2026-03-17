# 📝 Finale To-Do Liste & Ausstehende Schritte

Dies ist die Zusammenfassung aller verbleibenden Schritte, die für den Live-Betrieb auf deinem Synology-NAS noch durchgeführt werden müssen.

---

## 🚀 Features & Logik (ERLEDIGT)
- [x] **Referral-Provision (50%)**: Der Werber erhält nun automatisch 50% Provision auf die CPS-Einkünfte seiner Freunde.
- [x] **Heartbeat Score Sync**: Dein Spielstand wird nun alle 5 Sekunden automatisch gespeichert, damit keine Kekse verloren gehen.
- [ ] **Schwarzmarkt Live-Test**: Verifizieren der Uhrzeit (03:00 - 04:00 Uhr MEZ) in der Live-Umgebung.

## 📦 Deployment auf Firebase Hosting
Da Synology ohne SSL für Telegram WebApps nicht funktioniert, hosten wir die App einfach bequem auf **Firebase Hosting**.

Schritte für den Live-Betrieb:
1.  **Firebase CLI installieren:** Öffne ein Terminal und gib ein: `npm install -g firebase-tools`
2.  **Einloggen:** Gib ein: `firebase login` und melde dich mit deinem Google-Konto an.
3.  **Projekt verknüpfen:** Gib ein: `firebase use cookietaptycoon-xyz` (Ersetze dies mit deiner echten Firebase Project ID).
4.  **WebFrameworks aktivieren:** Gib ein: `firebase experiments:enable webframeworks` (Dadurch wird Next.js automatisch von Firebase erkannt).
5.  **Deployment starten:** Gib ein: `firebase deploy --only hosting`
Firebase baut deine App nun automatisch und lädt sie mitsamt kostenlosem SSL-Zertifikat hoch!

## 🛡 Sonstiges
- [ ] **Domain-Setup:** In der Firebase Console kannst du unter "Hosting" auf "Benutzerdefinierte Domain hinzufügen" klicken und deine eigene Domain (z.B. `cookietaptycoon.de`) hinterlegen. Firebase kümmert sich automatisch um das SSL-Zertifikat.
- [ ] **Telegram Bot Token:** Stelle sicher, dass auf Firebase deine Server-Umgebungsvariablen hinterlegt sind.

---
**Hinweis:** Alle gemeldeten Bugs (Glücksrad, Freundeslinks, Dashboard-Stabilität, Offline-Bonus) wurden bereits erfolgreich behoben. Der Code ist jetzt typsicher und optimiert. 🚀🍪
