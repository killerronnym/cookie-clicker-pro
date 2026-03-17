'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface PrivacyModalProps {
  isOpen: boolean;
  onAccept: () => void;
}

export const PrivacyModal = ({ isOpen, onAccept }: PrivacyModalProps) => {
  const [checked, setChecked] = useState(false);

  return (
    <Dialog open={isOpen}>
      <DialogContent 
        className="bg-secondary border-primary/40 rounded-3xl sm:max-w-md text-foreground z-[201] max-h-[90vh] flex flex-col p-6 overflow-hidden pointer-events-auto shadow-2xl ring-2 ring-primary/20 [&>button]:hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader className="mb-4">
          <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-center text-primary">
            Datenschutzerklärung
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar scroll-smooth bg-black/20 rounded-2xl p-4 border border-white/5">
          <div className="space-y-6 text-xs leading-relaxed pb-4 break-words">
            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">1. Datenerhebung</h3>
              <p>Wir speichern deine Telegram User-ID, deinen Vornamen und (falls vorhanden) deinen Benutzernamen, um deinen Spielstand zu speichern und dich in der Bestenliste anzuzeigen.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">2. Verwendungszweck</h3>
              <p>Die Daten dienen ausschließlich dem Spielbetrieb, der Personalisierung deines Accounts und der Sicherheit (Anti-Cheat-Prüfung).</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">3. Sichtbarkeit</h3>
              <p>Dein Benutzername und dein Profilbild (sofern freigegeben) sind für andere Spieler in der Bestenliste und im Handelssystem sichtbar.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">4. Speicherdauer</h3>
              <p>Deine Daten bleiben gespeichert, solange dein Account aktiv ist. Inaktive Accounts können nach 12 Monaten gelöscht werden.</p>
            </section>

            <section>
              <h3 className="font-bold text-primary mb-2 uppercase text-sm">5. Rechte</h3>
              <p>Du kannst jederzeit die Löschung deines Spielstands beantragen. Wende dich dazu an den Support oder lösche den Bot in Telegram.</p>
            </section>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex items-start space-x-3 bg-primary/5 p-4 rounded-2xl border border-primary/20">
            <Checkbox 
              id="privacy-check" 
              checked={checked} 
              onCheckedChange={(val) => setChecked(!!val)}
              className="mt-1 border-primary data-[state=checked]:bg-primary data-[state=checked]:text-black"
            />
            <Label htmlFor="privacy-check" className="text-[10px] leading-snug cursor-pointer select-none">
              Ich stimme der Verarbeitung meiner Daten gemäß dieser Datenschutzerklärung zu. 
            </Label>
          </div>

          <Button 
            disabled={!checked}
            onClick={onAccept}
            className="w-full h-14 bg-primary text-black font-black uppercase italic rounded-2xl text-lg hover:scale-[1.02] transition-transform disabled:opacity-50 disabled:scale-100"
          >
            Akzeptieren & Weiter
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
