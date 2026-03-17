'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface AGBModalProps {
  isOpen: boolean;
  onAccept: () => void;
}

export const AGBModal = ({ isOpen, onAccept }: AGBModalProps) => {
  const [checked, setChecked] = useState(false);

  return (
    <Dialog open={isOpen}>
      <DialogContent 
        className="bg-secondary border-primary/40 rounded-3xl sm:max-w-md text-foreground z-[200] max-h-[90vh] flex flex-col p-6 overflow-hidden pointer-events-auto shadow-2xl ring-2 ring-primary/20 [&>button]:hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader className="mb-4">
          <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-center text-primary">
            Allgemeine Geschäftsbedingungen
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar scroll-smooth bg-black/20 rounded-2xl p-4 border border-white/5">
          <div className="space-y-6 text-xs leading-relaxed pb-4 break-words">
            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">1. Einleitung</h3>
              <p>Durch die Nutzung dieses Spiels erklärst du dich mit den folgenden Bedingungen einverstanden. Dieses Spiel dient der Unterhaltung.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">2. Anti-Cheat & Fairplay</h3>
              <p className="font-bold text-red-400">Jegliche Form von Manipulation, Automatisierung (Bots), Ausnutzung von Bugs oder sonstiges schädliches Verhalten ("Cheating") ist streng untersagt.</p>
              <p className="mt-2">Wir setzen automatisierte und manuelle Prüfsysteme ein, um die Integrität des Spiels zu schützen.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">3. Account-Löschung & Sperrung</h3>
              <p>Der Entwickler behält sich das Recht vor, Accounts nach eigenem Ermessen zu sperren oder unwiderruflich zu löschen, insbesondere bei:</p>
              <ul className="list-disc pl-4 mt-1 space-y-1">
                <li>Verstößen gegen die Anti-Cheat-Regeln.</li>
                <li>Beleidigendem Verhalten gegenüber anderen Spielern oder dem Team.</li>
                <li>Längerer Inaktivität (über 12 Monate).</li>
                <li>Technischen Notwendigkeiten oder Einstellung des Projekts.</li>
              </ul>
              <p className="mt-2 italic">Ein Anspruch auf Wiederherstellung gelöschter Spielstände besteht nicht.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">4. Kein Echtgeldwert & Virtuelle Güter</h3>
              <p>Alle im Spiel verwendeten Währungen (Cookies, Goldene Cookies) und Gegenstände sind rein virtuelle Güter ohne realen Gegenwert. Es besteht **kein Anspruch auf Auszahlung** in echten Währungen (Euro, Krypto etc.) oder sonstige materielle Entschädigungen.</p>
              <p className="mt-2 text-red-300">Sollte das Spiel dauerhaft oder vorübergehend offline genommen werden, verfallen alle Spielstände und virtuellen Währungen ersatzlos.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">5. Projektbeendigung & Verfügbarkeit</h3>
              <p>Wir behalten uns das Recht vor, den Betrieb des Spiels jederzeit ohne Angabe von Gründen einzustellen, zu ändern oder den Zugriff einzuschränken. Die Entscheidung über Online- und Offline-Zeiten liegt allein beim Entwickler.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">6. Haftungsausschluss</h3>
              <p>Wir behalten uns vor, diese Bedingungen jederzeit anzupassen. Die weitere Nutzung des Spiels gilt als Zustimmung zu den neuen Bedingungen.</p>
            </section>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex items-start space-x-3 bg-primary/5 p-4 rounded-2xl border border-primary/20">
            <Checkbox 
              id="agb-check" 
              checked={checked} 
              onCheckedChange={(val) => setChecked(!!val)}
              className="mt-1 border-primary data-[state=checked]:bg-primary data-[state=checked]:text-black"
            />
            <Label htmlFor="agb-check" className="text-[10px] leading-snug cursor-pointer select-none">
              Ich habe die AGB gelesen und akzeptiere die Regeln zum Fairplay sowie die Bestimmungen zur Account-Löschung.
            </Label>
          </div>

          <Button 
            disabled={!checked}
            onClick={onAccept}
            className="w-full h-14 bg-primary text-black font-black uppercase italic rounded-2xl text-lg hover:scale-[1.02] transition-transform disabled:opacity-50 disabled:scale-100"
          >
            Jetzt Bestätigen & Spielen
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
