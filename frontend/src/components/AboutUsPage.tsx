import React, { useState } from 'react';
import { Menu, ShieldCheck, Radio, FileAudio, BrainCircuit, ArrowLeft, Sun, Moon } from 'lucide-react';
import { AppSidebar } from './common/AppSidebar';
import { Footer } from './Footer';
import { useTheme } from '../context/ThemeContext';
import { UserProfile } from '../types';

interface AboutUsPageProps {
  user: UserProfile | null;
  authToken?: string | null;
  onNavigate: (
    view: 'dashboard' | 'live-analysis' | 'recorded-analysis' | 'call-intelligence' | 'landing' | 'about',
    tab?: string
  ) => void;
  onBackToHome: () => void;
}

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  user,
  authToken,
  onNavigate,
  onBackToHome,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { isDoomDark, toggleTheme } = useTheme();

  return (
    <div
      className={`${
        isDoomDark
          ? 'doom-dashboard-theme text-emerald-50'
          : 'doom-cream-theme bg-[#f6efe0] text-[#2b2113]'
      } min-h-screen flex flex-col font-['Plus_Jakarta_Sans',sans-serif] relative overflow-x-hidden transition-colors duration-300`}
    >
      <AppSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activePage="about"
        onNavigate={onNavigate}
        user={user}
        authToken={authToken}
      />

      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between border-b">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 border border-slate-700 hover:border-teal-400 transition-colors cursor-pointer"
            title="Open navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div>
            <div className="font-['Space_Grotesk'] font-bold tracking-widest text-sm uppercase">
              About Us
            </div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Ravers · D.O.O.M. Voice Threat Intelligence
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-700 text-xs font-mono cursor-pointer transition-colors"
            title="Toggle Doom Dark / Cream mode"
          >
            {isDoomDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDoomDark ? 'Cream Mode' : 'Doom Dark'}</span>
          </button>
          <button
            type="button"
            onClick={onBackToHome}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-700 text-xs font-mono cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <section className="p-6 sm:p-8 border space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-teal-400">
            Smart India Hackathon 2026
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-['Space_Grotesk'] tracking-tight">
            Built to detect synthetic voice clones before they cause harm.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
            Ravers (D.O.O.M. Voice Threat Intelligence) is an acoustic forensics and real-time call
            defense platform designed to identify AI-generated voices, deepfake impersonations, and
            social-engineering scams across live streams and recorded audio.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 border space-y-2">
            <Radio className="w-5 h-5 text-teal-400" />
            <h2 className="text-base font-bold font-['Space_Grotesk']">Live Call Analysis</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Streams microphone audio in real time to monitor pitch stability, formant resonance,
              biometric consistency, and live transcript risk signals.
            </p>
          </div>
          <div className="p-5 border space-y-2">
            <FileAudio className="w-5 h-5 text-teal-400" />
            <h2 className="text-base font-bold font-['Space_Grotesk']">Recorded Audio Forensics</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Accepts WAV, MP3, M4A, FLAC, and OGG files to run deepfake scoring, acoustic artifact
              inspection, and exportable forensic PDF dossiers.
            </p>
          </div>
          <div className="p-5 border space-y-2">
            <BrainCircuit className="w-5 h-5 text-teal-400" />
            <h2 className="text-base font-bold font-['Space_Grotesk']">Call Intelligence</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Correlates transcript cues, urgency indicators, and session history to surface scam
              intent and caller spoofing patterns.
            </p>
          </div>
          <div className="p-5 border space-y-2">
            <ShieldCheck className="w-5 h-5 text-teal-400" />
            <h2 className="text-base font-bold font-['Space_Grotesk']">Tactical Threat Monitoring</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Provides centralized oversight through the Dashboard Overview, India Threat Map, Call
              History, and configurable analyst Settings.
            </p>
          </div>
        </section>
      </main>

      <Footer onNavigate={(section) => (section === 'home' ? onBackToHome() : onNavigate('dashboard'))} />
    </div>
  );
};
