# 📋 Projekt To-Do Liste: Puppy Clicker Optimierung

Diese Liste enthält alle aktuell identifizierten Fehler, notwendigen Verbesserungen und geplanten Features.

---

## 🛠 Prio 1: Kritische Bugfixes & Stabilität (Erledigt)

- [x] **Import-Fehler in `ScoreDisplay.tsx` beheben.**
- [x] **Single-Session Sperre (Multi-Device Prevention):**
- [x] **Anti-Bot System:** (Entschieden: Deaktiviert, um Power-User mit Multi-Touch nicht zu behindern)
- [x] **Performance-Optimierung:**
- [x] **Live-Level in Admin-Liste:** Korrekte Berechnung der Level für alle User.
- [x] **Echter Online-Status:** Heartbeat-System (lastActive) für präzise Anzeige im Admin-Dashboard.

---

## 🚀 Prio 2: Feature-Vervollständigung & Balancing (In Arbeit)

- [x] **Kekslager (Anzeige verfeinert):**
    - [x] Fortschrittsbalken für das Lager im `ScoreDisplay`.
- [x] **Zahlenformate vereinheitlicht:**
- [x] **Golden Cookie Balancing:** (Magnet-Upgrade hinzugefügt)
- [x] **Schwarzmarkt-Öffnung:** Die Zeitprüfung `getHourInCET` im Live-Betrieb geprüft und verifiziert.
- [x] **Buff-Cleanup:** Den `useEffect` für den Buff-Cleanup in `GameClient.tsx` optimiert.

---

## 🎨 Prio 3: UI/UX & Feedback (Erledigt)

- [x] **Visuelles Feedback bei Upgrades:**
    - [x] Animation/Effekt (Toast & Haptik) hinzugefügt.
- [x] **Easter Egg Verfeinerung:** (Zittern eingebaut, Fortschrittskreis auf Wunsch entfernt)
- [x] **Daily Rewards Wheel:** Labels und Farben in `DailyRewards.tsx` verfeinert und diversifiziert.

---

## 👑 Prio 4: Admin-Tools & Sicherheit (Erledigt)

- [x] **Buff-Management im Dashboard:** Aktive Buffs anzeigen und löschbar machen.
- [x] **Action Logging:** `admin_logs` Collection für Transparenz.
