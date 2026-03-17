'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export const LegalModals = ({ onClick }: { onClick?: () => void }) => {
  return (
    <div className="flex gap-4 items-center">
      {/* Impressum */}
      <Dialog>
        <DialogTrigger asChild>
          <button 
            onClick={onClick}
            className="uppercase font-black hover:text-primary transition-colors pointer-events-auto cursor-pointer"
          >
            Impressum
          </button>
        </DialogTrigger>
        <DialogContent className="bg-secondary border-primary/20 rounded-3xl sm:max-w-md text-foreground z-[100] max-h-[80vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-black uppercase italic tracking-tighter text-center">Impressum</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar scroll-smooth">
            <div className="space-y-4 text-xs leading-relaxed pb-6 break-words">
              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">Angaben gemäß § 5 TMG</h3>
                <p>Ronny Müller<br />Sonnenhang 26<br />53721 Siegburg<br />Deutschland</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">Kontakt</h3>
                <p>E-Mail: info@rinno.info<br />Website: www.rinno.info</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
                <p>Ronny Müller<br />Sonnenhang 26<br />53721 Siegburg<br />Deutschland</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">EU-Streitschlichtung</h3>
                <p>Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit: <a href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer" className="text-primary underline break-all">https://ec.europa.eu/consumers/odr/</a>.</p>
                <p className="mt-1">Unsere E-Mail-Adresse findest du oben im Impressum.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">Verbraucherstreitbeilegung/Universalschlichtungsstelle</h3>
                <p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
              </section>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <span className="opacity-20">|</span>

      {/* Datenschutz */}
      <Dialog>
        <DialogTrigger asChild>
          <button 
            onClick={onClick}
            className="uppercase font-black hover:text-primary transition-colors pointer-events-auto cursor-pointer"
          >
            Datenschutz
          </button>
        </DialogTrigger>
        <DialogContent className="bg-secondary border-primary/20 rounded-3xl sm:max-w-md text-foreground z-[100] max-h-[80vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-black uppercase italic tracking-tighter text-center">Datenschutzerklärung</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar scroll-smooth">
            <div className="space-y-4 text-xs leading-relaxed pb-6 break-words">
              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">1. Datenschutz auf einen Blick</h3>
                <p>Diese Datenschutzerklärung informiert dich darüber, wie wir deine personenbezogenen Daten verarbeiten, wenn du unser Telegram-Spiel nutzt.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">2. Verantwortliche Stelle</h3>
                <p>Verantwortlich für die Datenverarbeitung ist:<br />Ronny Müller<br />Sonnenhang 26, 53721 Siegburg<br />info@rinno.info</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">3. Welche Daten wir erheben</h3>
                <p>Wir verarbeiten Daten, die du uns über die Telegram-Schnittstelle zur Verfügung stellst oder die während der Nutzung generiert werden:</p>
                <ul className="list-disc pl-4 mt-1 space-y-1">
                  <li>Öffentliche Telegram-Profilinformationen (User-ID, Vorname, Nutzername, Profilbild).</li>
                  <li>Von dir manuell hochgeladene Avatare.</li>
                  <li>Spielstand-Daten (Kekse, Upgrades, Level, Klick-Statistiken).</li>
                  <li>Soziale Daten (Freundesliste, Referral-Verknüpfungen, Handelsverlauf).</li>
                  <li>Technische Daten (Session-IDs, IP-Adressen zur Missbrauchsprävention, Zeitstempel der Aktivität).</li>
                </ul>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">4. Zweck und Rechtsgrundlage</h3>
                <p>Die Verarbeitung erfolgt zur Bereitstellung des Spiels, Durchführung des Leaderboards und zur Vermeidung von Betrug (Anti-Cheat). Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung) sowie unser berechtigtes Interesse an einem fairen Wettbewerb (Art. 6 Abs. 1 lit. f DSGVO).</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">5. Werbung und Drittanbieter</h3>
                <p>Auch wenn derzeit keine direkte Werbung geschaltet wird, weisen wir darauf hin, dass zukünftig Werbepartner eingebunden werden könnten. In diesem Fall können technische Identifikatoren (z.B. Werbe-IDs) verarbeitet werden, um relevante Werbung anzuzeigen. Wir werden dich über Änderungen der Partner gesondert informieren.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">6. Deine Rechte & Account-Löschung</h3>
                <p>Du hast das Recht auf Auskunft, Berichtigung und Löschung deiner Daten. Du kannst jederzeit die <strong>Löschung deines Accounts</strong> beantragen. Wende dich hierzu bitte an die oben genannte Kontakt-E-Mail oder nutze (sofern verfügbar) die bot-eigenen Befehle zur Abmeldung. Deine Daten werden daraufhin innerhalb der gesetzlichen Fristen entfernt.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">7. Cookies & Web-Storage</h3>
                <p>Wir verwenden LocalStorage und SessionStorage deines Browsers (bzw. des Telegram Webview), um Spielstände lokal zwischenzuspeichern und deine Sitzung aufrechtzuerhalten. Diese Daten sind technisch für den Betrieb des Spiels erforderlich.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase">8. Speicherdauer</h3>
                <p>Wir speichern deine Daten so lange, wie dein Account aktiv ist oder es für die Bereitstellung des Spiels erforderlich ist. Bei Inaktivität von mehr als 12 Monaten behalten wir uns vor, den Account nach einer Vorwarnung zu löschen.</p>
              </section>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <span className="opacity-20">|</span>

      {/* AGB */}
      <Dialog>
        <DialogTrigger asChild>
          <button 
            onClick={onClick}
            className="uppercase font-black hover:text-primary transition-colors pointer-events-auto cursor-pointer"
          >
            AGB
          </button>
        </DialogTrigger>
        <DialogContent className="bg-secondary border-primary/20 rounded-3xl sm:max-w-md text-foreground z-[100] max-h-[80vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-black uppercase italic tracking-tighter text-center">AGB</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar scroll-smooth">
            <div className="space-y-4 text-xs leading-relaxed pb-6 break-words">
              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">1. Einleitung</h3>
                <p>Durch die Nutzung dieses Spiels erklärst du dich mit den folgenden Bedingungen einverstanden. Dieses Spiel dient der Unterhaltung.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">2. Anti-Cheat & Fairplay</h3>
                <p className="font-bold text-red-400 uppercase">Jegliche Form von Manipulation, Automatisierung (Bots), Ausnutzung von Bugs oder sonstiges schädliches Verhalten ("Cheating") ist streng untersagt.</p>
                <p className="mt-2 text-primary/80">Wir setzen automatisierte und manuelle Prüfsysteme ein, um die Integrität des Spiels zu schützen.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">3. Account-Löschung & Sperrung</h3>
                <p>Der Entwickler behält sich das Recht vor, Accounts nach eigenem Ermessen zu sperren oder unwiderruflich zu löschen, insbesondere bei:</p>
                <ul className="list-disc pl-4 mt-2 space-y-1 text-primary/80">
                  <li>Verstößen gegen die Anti-Cheat-Regeln.</li>
                  <li>Beleidigendem Verhalten gegenüber anderen Spielern oder dem Team.</li>
                  <li>Längerer Inaktivität (über 12 Monate).</li>
                  <li>Technischen Notwendigkeiten oder Einstellung des Projekts.</li>
                </ul>
                <p className="mt-2 italic opacity-60">Ein Anspruch auf Wiederherstellung gelöschter Spielstände besteht nicht.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">4. Kein Echtgeldwert & Virtuelle Güter</h3>
                <p className="text-primary/80">Alle im Spiel verwendeten Währungen (Cookies, Goldene Cookies) und Gegenstände sind rein virtuelle Güter ohne realen Gegenwert. Es besteht **kein Anspruch auf Auszahlung** in echten Währungen oder sonstige Entschädigungen.</p>
                <p className="mt-2 text-red-400 font-bold uppercase italic text-[9px]">Sollte das Spiel offline genommen werden, verfallen alle Spielstände ersatzlos.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">5. Projektbeendigung & Verfügbarkeit</h3>
                <p className="text-primary/80">Wir behalten uns das Recht vor, den Betrieb des Spiels jederzeit ohne Angabe von Gründen einzustellen, zu ändern oder den Zugriff einzuschränken. Die Entscheidung über Online- und Offline-Zeiten liegt allein beim Entwickler.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">6. Haftungsausschluss</h3>
                <p className="text-primary/80">Das Spiel wird "wie besehen" bereitgestellt. Wir übernehmen keine Haftung für Datenverlust, Ausfälle oder sonstige Schäden, die durch die Nutzung entstehen könnten.</p>
              </section>

              <section>
                <h3 className="font-bold text-primary mb-1 uppercase text-sm">7. Änderungen der AGB</h3>
                <p className="text-primary/80">Wir behalten uns vor, diese Bedingungen jederzeit anzupassen. Die weitere Nutzung des Spiels gilt als Zustimmung zu den neuen Bedingungen.</p>
              </section>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
