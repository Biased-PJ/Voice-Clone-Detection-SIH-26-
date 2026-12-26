import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export const Footer: React.FC = () => {
  const [activeModal, setActiveModal] = useState<'terms' | 'privacy' | 'compliance' | null>(null);

  return (
    <>
      <footer className="relative z-10 w-full mt-10 border-t bg-[#05090d]/95 backdrop-blur-md text-slate-400 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-8 py-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] font-mono">
                <span className="text-emerald-400">RAVERS</span>
                <span className="opacity-40">/</span>
                <span>Recorded analysis</span>
              </div>
              <p className="mt-2 text-[11px] opacity-70">
                Acoustic evidence, kept clear and reviewable.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setActiveModal('compliance')}
                className="hover:text-cyan-300 transition-colors cursor-pointer"
              >
                Security & Compliance
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('terms')}
                className="hover:text-teal-300 transition-colors cursor-pointer"
              >
                Terms of Use
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('privacy')}
                className="hover:text-teal-300 transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[10.5px] font-mono opacity-70">
            <span>© 2027 Ravers. All rights reserved.</span>
            <span>Analysis location is approximate.</span>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border bg-[#0d161d] border-slate-800 text-slate-200 shadow-[0_25px_60px_rgba(0,0,0,0.85)] relative">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <ShieldCheck className="w-5 h-5 text-teal-400" />
              <h3 className="text-lg font-bold text-white font-['Space_Grotesk']">
                {activeModal === 'terms' && 'Terms of Use'}
                {activeModal === 'privacy' && 'Privacy & Data Governance'}
                {activeModal === 'compliance' && 'Security & Forensic Compliance'}
              </h3>
            </div>

            <div className="text-xs space-y-3 max-h-[60vh] overflow-y-auto pr-2 leading-relaxed text-slate-300 font-mono">
              {activeModal === 'terms' && (
                <>
                  <p>
                    Voice Guardian provides real-time acoustic forensics and synthetic voice clone detection. By uploading or streaming audio, you certify you have legal authorization to analyze the telephony metadata and voice biometrics.
                  </p>
                  <p>
                    Authenticated users have their risk evaluations stored securely in their account audit log. Guest analysis results are evaluated ephemerally in-memory and discarded upon session completion.
                  </p>
                </>
              )}

              {activeModal === 'privacy' && (
                <>
                  <p>
                    Your voice data and biometric privacy are protected under strict enterprise standards. Uploaded audio is processed purely to extract acoustic features (spectral centroid, micro-jitter, vocoder artifacts) and semantic threat cues.
                  </p>
                  <p>
                    Audio files are never sold, exposed to third parties, or used for training commercial foundation speech models.
                  </p>
                </>
              )}

              {activeModal === 'compliance' && (
                <>
                  <p>
                    <strong>FIPS-140-2 Compatible:</strong> Cryptographic SHA-256 hashes seal every analysis output to guarantee forensic chain-of-custody for enterprise fraud reporting.
                  </p>
                  <p>
                    <strong>Geographic Telemetry Notice:</strong> Location shown may be inaccurate and is intended for reference only. Carrier trunks are geocoded based on SIP signaling points and public telecom circle boundaries.
                  </p>
                  <p>
                    <strong>Zero Model Retention:</strong> Transient raw audio buffers are purged post-feature extraction; only the mathematical acoustic signature and conversational risk indicators are retained for audit history.
                  </p>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-2 rounded-xl text-xs font-semibold font-mono transition-colors shadow-sm cursor-pointer bg-teal-400 text-slate-950 hover:bg-teal-300 shadow-[0_0_15px_rgba(45,212,191,0.3)]"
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
