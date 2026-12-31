import React, { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { AnalysisModal } from './components/AnalysisModal';
import { AuthModal } from './components/AuthModal';
import { LiveAnalysisPage } from './components/LiveAnalysisPage';
import { RecordedAnalysisPage } from './components/RecordedAnalysisPage';
import { CallIntelligencePage } from './components/CallIntelligencePage';
import { AboutUsPage } from './components/AboutUsPage';
import { Footer } from './components/Footer';
import { ThemeProvider } from './context/ThemeContext';
import { UserProfile } from './types';
import { supabase } from './utils/supabase';
import { loginWithSupabase, getMe } from './utils/api';

const DOOM_URL =
  (import.meta as any).env?.VITE_DOOM_URL ||
  ((import.meta as any).env?.PROD ? '/?skipIntro=1' : 'http://localhost:5173/?skipIntro=1');

const getNormalizedPath = () => {
  const stripped = window.location.pathname.replace(/^\/app(?=\/|$)/, '') || '/';
  return stripped.replace(/\/+$/, '') || '/';
};

function AppContent() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'mic' | 'upload' | 'demo'>('mic');
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('voiceguardian_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authToken, setAuthToken] = useState<string | null>(() => sessionStorage.getItem('voiceguardian_token'));

  const [currentView, setCurrentView] = useState<'dashboard' | 'landing' | 'live-analysis' | 'recorded-analysis' | 'call-intelligence' | 'about'>(() => {
    const path = getNormalizedPath();
    return path === '/' ? 'recorded-analysis' : 'landing';
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [dashboardTab, setDashboardTab] = useState<string>('Overview');

  React.useEffect(() => {
    if (user && !authToken) {
      localStorage.removeItem('voiceguardian_user');
      setUser(null);
      setCurrentView('landing');
    }

  }, []);

  React.useEffect(() => {
    const path = getNormalizedPath();
    const hasOAuthHash =
      window.location.hash.includes('access_token') ||
      window.location.search.includes('code=');
    if (hasOAuthHash) {
      return;
    }
    if (path === '/oauth' || path === '/auth') {
      if (!user) {
        setAuthMode('login');
        setAuthModalOpen(true);
      } else {
        setCurrentView('dashboard');
        window.history.replaceState({}, document.title, window.location.pathname.replace(/\/(oauth|auth)\/?$/, '/'));
      }
    } else if (path === '/') {
      setCurrentView('recorded-analysis');
      if (!user) {
        setAuthMode('login');
        setAuthReason(null);
        setAuthModalOpen(true);
      }
    }
  }, [user]);

  const handleNavigate = (view: 'dashboard' | 'live-analysis' | 'recorded-analysis' | 'call-intelligence' | 'landing' | 'about', tab?: string) => {
    if (view === 'landing') {
      window.location.assign(DOOM_URL);
      return;
    }
    if (!user || !authToken) {
      setAuthReason('Authentication is required to access this workspace.');
      setAuthMode('login');
      setAuthModalOpen(true);
      return;
    }
    if (tab) {
      setDashboardTab(tab);
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  React.useEffect(() => {
    const onFooterNavigate = (e: Event) => {
      const detail = (e as CustomEvent<{ view?: any; tab?: string }>).detail;
      if (detail?.view) {
        handleNavigate(detail.view, detail.tab);
      }
    };
    window.addEventListener('doom-navigate', onFooterNavigate);
    return () => window.removeEventListener('doom-navigate', onFooterNavigate);
  });

  const [pendingAnalysis, setPendingAnalysis] = useState<{
    mode: 'mic' | 'upload' | 'demo';
    checkpointId?: string | null;
  } | null>(null);

  const handleOpenAuth = (mode: 'login' | 'signup') => {
    setAuthReason(null);
    setPendingAnalysis(null);
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  React.useEffect(() => {
    if (!supabase) return;
    let active = true;

    const exchangeSupabaseSession = async (sbAccessToken: string, sbUserMeta?: any) => {
      try {
        const { access_token } = await loginWithSupabase(sbAccessToken);
        const me = await getMe(access_token);
        if (!active) return;

        const authenticatedUser: UserProfile = {
          id: me.user_id,
          name: me.name,
          email: me.email,
          avatar: sbUserMeta?.avatar_url || sbUserMeta?.picture,
          provider: 'google',
          role: me.role,
          isAdmin: me.role === 'admin',
        };
        handleAuthSuccess(authenticatedUser, access_token);

        if (window.location.hash || window.location.search.includes('code=') || /\/(oauth|auth)\/?$/.test(window.location.pathname)) {
          const cleanPath = window.location.pathname.replace(/\/(oauth|auth)\/?$/, '/') || '/';
          window.history.replaceState({}, document.title, cleanPath);
        }
      } catch (err: any) {
        if (!active) return;
        setAuthReason(err?.message || 'Supabase OAuth sign-in failed. Please try again.');
        setAuthMode('login');
        setAuthModalOpen(true);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.access_token && !sessionStorage.getItem('voiceguardian_token')) {
        exchangeSupabaseSession(data.session.access_token, data.session.user?.user_metadata);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.access_token) {
        if (!sessionStorage.getItem('voiceguardian_token')) {
          exchangeSupabaseSession(session.access_token, session.user?.user_metadata);
        }
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = () => {
    supabase?.auth.signOut().catch(() => {});
    localStorage.removeItem('voiceguardian_user');
    sessionStorage.removeItem('voiceguardian_token');
    setUser(null);
    setAuthToken(null);
    setCurrentView('landing');
    setPendingAnalysis(null);
    setAuthReason(null);
  };

  const handleAuthSuccess = (authenticatedUser: UserProfile, token: string) => {
    setUser(authenticatedUser);
    setAuthToken(token);
    sessionStorage.setItem('voiceguardian_token', token);
    localStorage.setItem('voiceguardian_user', JSON.stringify(authenticatedUser));

    if (pendingAnalysis?.mode === 'mic') {
      setCurrentView('live-analysis');
      setPendingAnalysis(null);
      setAuthReason(null);
    } else if (pendingAnalysis) {
      setCurrentView('recorded-analysis');
      setModalMode(pendingAnalysis.mode);
      setSelectedCheckpoint(pendingAnalysis.checkpointId || null);
      setIsModalOpen(true);
      setPendingAnalysis(null);
      setAuthReason(null);
    } else {
      const path = getNormalizedPath();
      setCurrentView(path === '/'
        ? 'recorded-analysis'
        : path === '/oauth'
          ? 'recorded-analysis'
          : 'dashboard');
    }
  };

  const handleOpenAnalysis = (mode: 'mic' | 'upload' | 'demo') => {
    if (mode === 'mic') {
      if (!user) {
        setPendingAnalysis({ mode: 'mic', checkpointId: null });
        setAuthReason('Sign in or create an account with Google to start real-time live voice analysis.');
        setAuthMode('login');
        setAuthModalOpen(true);
        return;
      }
      setCurrentView('live-analysis');
      return;
    }

    if (!user) {
      setPendingAnalysis({ mode, checkpointId: null });
      setAuthReason('Sign in or create an account with Google to upload and analyze audio recordings.');
      setAuthMode('login');
      setAuthModalOpen(true);
      return;
    }

    setModalMode(mode);
    setSelectedCheckpoint(null);
    setIsModalOpen(true);
  };

  const handleCheckpointClick = (checkpointId: string) => {
    if (!user) {
      setPendingAnalysis({ mode: 'upload', checkpointId });
      setAuthReason('Sign in or create an account with Google to inspect acoustic checkpoints.');
      setAuthMode('login');
      setAuthModalOpen(true);
      return;
    }

    setSelectedCheckpoint(checkpointId);
    setModalMode('upload');
    setIsModalOpen(true);
  };

  const isAuthenticated = Boolean(user && authToken);

  return (
    <>
      {!isAuthenticated ? (
        <div className="doom-dashboard-theme min-h-screen flex items-center justify-center bg-[#04100a] text-emerald-50 font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="text-center space-y-3 p-8">
            <h1 className="text-3xl font-black tracking-[0.2em]">D.O.O.M.</h1>
            <p className="text-xs font-mono uppercase tracking-widest text-emerald-300/80">
              Authentication Required
            </p>
          </div>
        </div>
      ) : currentView === 'live-analysis' ? (
        <LiveAnalysisPage
          user={user}
          authToken={authToken}
          initialSource="mic"
          onBackToDashboard={() => handleNavigate('dashboard')}
          onViewLanding={() => handleNavigate('landing')}
          onNavigate={handleNavigate}
        />
      ) : currentView === 'recorded-analysis' ? (
        <RecordedAnalysisPage
          user={user}
          authToken={authToken}
          onBackToDashboard={() => window.location.assign(DOOM_URL)}
          onViewLanding={() => window.location.assign(DOOM_URL)}
          onNavigate={handleNavigate}
        />
      ) : currentView === 'call-intelligence' ? (
        <CallIntelligencePage
          user={user}
          authToken={authToken}
          onBackToDashboard={() => handleNavigate('dashboard')}
          onViewLanding={() => handleNavigate('landing')}
          onNavigate={handleNavigate}
        />
      ) : currentView === 'about' ? (
        <AboutUsPage
          user={user}
          authToken={authToken}
          onNavigate={handleNavigate}
          onBackToHome={() => window.location.assign(DOOM_URL)}
        />
      ) : currentView === 'dashboard' ? (
        <Dashboard
          user={user || { id: 'guest', name: 'Guest Analyst', email: 'guest@ravers.local', role: 'Guest Threat Analyst', provider: 'local' }}
          authToken={authToken}
          initialTab={dashboardTab}
          onSignOut={handleSignOut}
          onOpenAnalysis={handleOpenAnalysis}
          onViewLanding={() => handleNavigate('landing')}
          onNavigateLiveAnalysis={() => handleNavigate('live-analysis')}
          onNavigateRecordedAnalysis={() => handleNavigate('recorded-analysis')}
          onNavigateCallIntelligence={() => handleNavigate('call-intelligence')}
        />
      ) : (
        <div className="min-h-screen flex items-center justify-center bg-[#f7f1df] text-[#342919] font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="text-center space-y-4 p-8">
            <h1 className="text-3xl font-black tracking-[0.2em]">D.O.O.M.</h1>
            <button
              type="button"
              onClick={() => window.location.assign(DOOM_URL)}
              className="px-6 py-2.5 border border-[#9a7429] text-[#342919] font-semibold tracking-wider uppercase text-xs hover:bg-[#9a7429] hover:text-white transition-colors cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      )}

      <AnalysisModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialMode={modalMode}
        initialCheckpoint={selectedCheckpoint}
        authToken={authToken}
      />

      <AuthModal
        isOpen={!isAuthenticated || authModalOpen}
        initialMode={authMode}
        reason={authReason}
        mandatory={!isAuthenticated}
        onBackToHome={() => window.location.assign(DOOM_URL)}
        onClose={() => {
          if (!isAuthenticated) return;
          setAuthModalOpen(false);
          setAuthReason(null);
        }}
        onSuccess={handleAuthSuccess}
      />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
