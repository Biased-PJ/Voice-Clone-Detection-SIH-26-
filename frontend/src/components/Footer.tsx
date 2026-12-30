import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface FooterProps {
  onNavigate?: (target: string) => void;
}

const DOOM_URL =
  (import.meta as any).env?.VITE_DOOM_URL ||
  ((import.meta as any).env?.PROD ? '/?skipIntro=1' : 'http://localhost:5173/?skipIntro=1');

export const Footer: React.FC<FooterProps> = () => {
  const [activeModal, setActiveModal] = useState<'terms' | 'privacy' | 'compliance' | null>(null);

  const goTo = (
    view: 'dashboard' | 'live-analysis' | 'recorded-analysis' | 'call-intelligence' | 'about' | 'landing',
    tab?: string
  ) => {
    if (view === 'landing') {
      window.location.assign(DOOM_URL);
      return;
    }
    window.dispatchEvent(new CustomEvent('doom-navigate', { detail: { view, tab } }));
  };

  return (
    <>
      <footer className="relative z-10 w-full mt-10 border-t bg-[#04100a] text-slate-400 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-7">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-800/70">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-mono">
                <span className="text-emerald-400 font-bold">D.O.O.M.</span>
                <span className="opacity-40">/</span>
                <span>RAVERS</span>
              </div>
              <p className="text-xs opacity-75">
                Voice Clone Detection &amp; Threat Intelligence
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[10.5px] uppercase tracking-[0.18em] font-mono text-emerald-400/90 font-semibold">
                Pages
              </div>
              <nav aria-label="Footer Page Links" className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono">
                <button type="button" onClick={() => goTo('landing')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Home
                </button>
                <button type="button" onClick={() => goTo('dashboard', 'Overview')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Dashboard
                </button>
                <button type="button" onClick={() => goTo('live-analysis')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Live Analysis
                </button>
                <button type="button" onClick={() => goTo('recorded-analysis')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Recorded Analysis
                </button>
                <button type="button" onClick={() => goTo('call-intelligence')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Call Intelligence
                </button>
                <button type="button" onClick={() => goTo('dashboard', 'Threat Map')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Threat Map
                </button>
                <button type="button" onClick={() => goTo('dashboard', 'History')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  Call History
                </button>
                <button type="button" onClick={() => goTo('about')} className="text-left hover:text-emerald-300 transition-colors cursor-pointer">
                  About Us
                </button>
              </nav>
            </div>

            <div className="space-y-2 sm:text-right">
              <div className="text-[10.5px] uppercase tracking-[0.18em] font-mono text-emerald-400/90 font-semibold">
                Legal
              </div>
              <div className="flex flex-col sm:items-end gap-1.5 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setActiveModal('privacy')}
                  className="hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('terms')}
                  className="hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  Terms of Use
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('compliance')}
                  className="hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  Security &amp; Compliance
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] font-mono opacity-75">
            <span>© 2027 D.O.O.M. · Team Ravers</span>
            <span>All rights reserved.</span>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full p-6 sm:p-7 border bg-[#081e13] border-slate-800 text-slate-200 relative"
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h3 className="text-lg font-bold text-white font-['Space_Grotesk']">
                {activeModal === 'terms' && 'Terms of Use'}
                {activeModal === 'privacy' && 'Privacy Policy'}
                {activeModal === 'compliance' && 'Security & Compliance'}
              </h3>
            </div>

            <div className="text-xs space-y-3 max-h-[60vh] overflow-y-auto pr-2 leading-relaxed text-slate-300 font-mono">
              {activeModal === 'terms' && (
                <p>
                  D.O.O.M. (Team Ravers) provides real-time acoustic forensics and synthetic voice
                  clone detection. By uploading or streaming audio, you certify you have legal
                  authorization to analyze the audio.
                </p>
              )}

              {activeModal === 'privacy' && (
                <p>
                  Uploaded audio is processed solely to extract acoustic features and semantic
                  threat cues. Audio files are never sold, exposed to third parties, or used to
                  train commercial speech models.
                </p>
              )}

              {activeModal === 'compliance' && (
                <p>
                  Transient raw audio buffers are purged after feature extraction; only risk
                  metadata and transcripts are retained for authenticated audit logs.
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-2 text-xs font-semibold font-mono transition-colors cursor-pointer bg-emerald-500 text-slate-950 hover:bg-emerald-400"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
