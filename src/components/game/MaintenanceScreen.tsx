'use client';

import React from 'react';

export default function MaintenanceScreen() {
    return (
        <div className="fixed inset-0 z-[10000] bg-[#09090b] text-white flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden touch-none font-sans">
            {/* Subtiler Ofen-Glow im Hintergrund */}
            <div
                className="absolute inset-0 z-1"
                style={{ background: 'radial-gradient(circle at center, rgba(194, 65, 12, 0.15) 0%, rgba(9, 9, 11, 1) 60%)' }}
            />

            <div className="relative z-[200] flex flex-col items-center justify-center h-full max-w-sm">
                {/* Icon Wrapper */}
                <div className="relative mb-8 flex justify-center items-center w-32 h-32">
                    <svg
                        className="absolute text-[#f97316] w-full h-full opacity-80 animate-[spin_12s_linear_infinite]"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                    </svg>

                    <div className="relative z-10 text-4xl animate-[pulse_2.5s_ease-in-out_infinite]">
                        🍪
                    </div>
                </div>

                <h1 className="text-4xl font-black italic uppercase text-white mb-6 leading-[1.1] tracking-tight drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]">
                    DIE ÖFEN<br />LAUFEN HEIß!
                </h1>

                <div className="mb-16 relative">
                    <div className="w-12 h-[3px] bg-[#c2410c]/60 mx-auto mb-6" />
                    <p className="text-[#e4e4e7] font-bold text-sm leading-relaxed mb-4">
                        Wow! Der Ansturm auf unseren Cookie Clicker war so riesig, dass unsere Server kurz eine Pause brauchen.
                    </p>
                    <p className="text-[#e4e4e7] font-bold text-sm leading-relaxed mb-4">
                        Wir erweitern gerade die Backstube und machen wichtige Serverarbeiten, damit das Spiel reibungslos weitergeht.
                    </p>
                    <p className="text-[#71717a] text-[11px] italic font-black uppercase mt-6 leading-relaxed">
                        HABT NOCH EIN WENIG GEDULD.<br />
                        EUER SPIELSTAND BLEIBT NATÜRLICH ERHALTEN.
                    </p>
                </div>

                <button
                    className="bg-[#431407]/40 text-[#f97316] border border-[#f97316]/30 font-black text-[11px] tracking-widest uppercase h-14 px-8 rounded-2xl w-full flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.15)] cursor-not-allowed"
                    disabled
                >
                    Wir sind gleich zurück ...
                </button>
            </div>

            <style>{`
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.15); }
          100% { transform: scale(1); }
        }
      `}</style>
        </div>
    );
}
