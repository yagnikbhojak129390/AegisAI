import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

import WebGlBackground from './components/WebGlBackground';
import { Candidate, CandidateAnalysis, SystemSettings } from './types';
import LandingView from './components/LandingView';
import DashboardView from './components/DashboardView';
import LoginView from './components/LoginView';
import { useAuth } from './context/AuthContext';
import UploadView from './components/UploadView';
import CandidateView from './components/CandidateView';
import TrustScoreView from './components/TrustScoreView';
import EvidenceGraphView from './components/EvidenceGraphView';
import GithubVerifyView from './components/GithubVerifyView';
import SettingsView from './components/SettingsView';
import CandidatePortalView from './components/CandidatePortalView';
import AdvancedVerificationView from './components/AdvancedVerificationView';
import AdaptiveQuestionsView from './components/AdaptiveQuestionsView';
import RecruiterBenchmarkView from './components/RecruiterBenchmarkView';
import CandidateFeedbackView from './components/CandidateFeedbackView';
import AnalyticsView from './components/AnalyticsView';
import {
  Shield, LayoutDashboard, Upload, Sliders, User, Percent, Network, Github,
  LogOut, Activity, BookOpen, BarChart2, Sparkles, ChevronLeft, Sun, Moon,
  Bell, ChevronDown
} from 'lucide-react';

type MainView = 'landing' | 'dashboard' | 'upload' | 'candidate' | 'settings' | 'candidate_portal' | 'analytics';
type SubView  = 'audit' | 'trust' | 'graph' | 'github' | 'advanced' | 'adaptive' | 'benchmark' | 'feedback';

// Helper to get initials from a name
function getInitials(name: string): string {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '?';
  return ((parts[0][0] ?? '') + (parts[parts.length - 1][0] ?? '')).toUpperCase();
}

export default function App() {
  const [view, setView]       = useState<MainView>(() => {
    return localStorage.getItem('aegis_token') ? 'dashboard' : 'landing';
  });
  const [subView, setSubView] = useState<SubView>('audit');
  const [theme, setTheme]     = useState<'dark' | 'light'>('dark');

  const [candidates, setCandidates]               = useState<Candidate[]>([]);
  const [analyses, setAnalyses]                   = useState<Record<string, CandidateAnalysis>>({});
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded]                   = useState(false);
  const [isActionPending, setIsActionPending]     = useState(false);
  const [userMenuOpen, setUserMenuOpen]           = useState(false);

  const { isAuthenticated, logout, user, authLoading } = useAuth();

  // ── Data loading ─────────────────────────────────────────────
  const loadData = async () => {
    try {
      const candRes = await fetch('/api/candidates');
      if (!candRes.ok) throw new Error(`Failed to load candidates: ${candRes.status}`);
      const ct = candRes.headers.get('content-type');
      if (!ct?.includes('application/json')) throw new Error(`Invalid content-type: ${ct}`);
      const candData = await candRes.json();

      if (candData.success && candData.candidates) {
        setCandidates(candData.candidates);

        const analysisPromises = candData.candidates.map(async (c: Candidate) => {
          try {
            const anRes = await fetch(`/api/candidates/${c.id}/analysis`);
            if (!anRes.ok) return null;
            const anCt = anRes.headers.get('content-type');
            if (!anCt?.includes('application/json')) return null;
            const anData = await anRes.json();
            if (anData.success && anData.analysis) return { id: c.id, analysis: anData.analysis };
          } catch (err) {
            console.error(`Failed to load analysis for candidate ${c.id}:`, err);
          }
          return null;
        });

        const resolved = await Promise.all(analysisPromises);
        const newAnalyses: Record<string, CandidateAnalysis> = {};
        resolved.forEach(item => { if (item) newAnalyses[item.id] = item.analysis; });
        setAnalyses(newAnalyses);
      }
    } catch (e) {
      console.error('Failed to pre-fetch workspace records:', e);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    if (isAuthenticated) loadData();
  }, [isAuthenticated]);

  // ── Native scroll used for dashboard layout ──────────────────

  // ── Theme ─────────────────────────────────────────────────────
  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  // ── Candidate actions ─────────────────────────────────────────
  const handleSelectCandidate = (id: string) => {
    setSelectedCandidateId(id);
    setView('candidate');
    setSubView('audit');
  };

  const handleDeleteCandidate = async (id: string) => {
    try {
      const res = await fetch(`/api/candidates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setCandidates(prev => prev.filter(c => c.id !== id));
        setAnalyses(prev => { const u = { ...prev }; delete u[id]; return u; });
        if (selectedCandidateId === id) { setSelectedCandidateId(null); setView('dashboard'); }
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to delete candidate: ${errData.error || res.statusText}`);
      }
    } catch (e: any) {
      alert(`Error deleting candidate: ${e.message}`);
    }
  };

  const handleReauditCandidate = async () => {
    if (!selectedCandidateId) return;
    setIsActionPending(true);
    try {
      const res = await fetch(`/api/candidates/${selectedCandidateId}/analyze`, { method: 'POST' });
      const data = await res.json();
      if (data.success && data.analysis) {
        setAnalyses(prev => ({ ...prev, [selectedCandidateId]: data.analysis }));
      }
    } catch (e) {
      console.error('Re-audit request failed:', e);
    } finally {
      setIsActionPending(false);
    }
  };

  const handleSaveSettings = async (settings: SystemSettings) => {
    setIsActionPending(true);
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
    } catch (e) {
      console.error('Failed to preserve system configurations:', e);
    } finally {
      setIsActionPending(false);
    }
  };

  const handleUploadSuccess = (candidate: Candidate, analysis: CandidateAnalysis) => {
    setCandidates(prev => [candidate, ...prev]);
    setAnalyses(prev => ({ ...prev, [candidate.id]: analysis }));
    setSelectedCandidateId(candidate.id);
    setView('candidate');
    setSubView('audit');
  };

  const activeCandidate = candidates.find(c => c.id === selectedCandidateId);
  const activeAnalysis  = selectedCandidateId ? analyses[selectedCandidateId] : undefined;

  // ── Page title for header ─────────────────────────────────────
  const getPageTitle = () => {
    if (view === 'dashboard') return 'Workspace';
    if (view === 'upload')    return 'Upload Resume';
    if (view === 'settings')  return 'Settings';
    if (view === 'analytics') return 'Analytics';
    if (view === 'candidate') return activeCandidate?.name ?? 'Candidate Audit';
    return '';
  };

  // ── Renders the back button for nested pages ──────────────────
  const renderBackBtn = (label: string, onClick: () => void) => (
    <button
      onClick={onClick}
      className="back-btn"
      aria-label={`Go back to ${label}`}
    >
      <ChevronLeft className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );

  // ── Tab navigation for candidate sub-views ────────────────────
  const CANDIDATE_TABS: { id: SubView; label: string; Icon: React.ElementType }[] = [
    { id: 'audit',     label: 'Resume Audit',         Icon: User        },
    { id: 'trust',     label: 'Score Breakdown',      Icon: Percent     },
    { id: 'graph',     label: 'Fraud Graph',           Icon: Network     },
    { id: 'github',    label: 'GitHub Verify',        Icon: Github      },
    { id: 'advanced',  label: 'Advanced',             Icon: Activity    },
    { id: 'adaptive',  label: 'Screening QA',         Icon: Sparkles    },
    { id: 'benchmark', label: 'Benchmarks',           Icon: BarChart2   },
    { id: 'feedback',  label: 'Pathways',             Icon: BookOpen    },
  ];

  // ── Sub-view content ──────────────────────────────────────────
  const renderViewContent = () => {
    switch (view) {
      case 'dashboard':
        return (
          <DashboardView
            candidates={candidates}
            analyses={analyses}
            onSelectCandidate={handleSelectCandidate}
            onNavigateToUpload={() => setView('upload')}
            onDeleteCandidate={handleDeleteCandidate}
            onReloadData={loadData}
          />
        );
      case 'analytics':
        return (
          <div>
            <div className="px-8 pt-6 pb-2">
              {renderBackBtn('Workspace', () => setView('dashboard'))}
            </div>
            <AnalyticsView candidates={candidates} analyses={analyses} />
          </div>
        );
      case 'upload':
        return (
          <div>
            <div className="px-8 pt-6 pb-2">
              {renderBackBtn('Workspace', () => setView('dashboard'))}
            </div>
            <UploadView onUploadSuccess={handleUploadSuccess} />
          </div>
        );
      case 'candidate':
        if (!activeCandidate) return <p className="p-8" style={{ color: 'var(--text-muted)' }}>Loading candidate…</p>;
        return (
          <div className="space-y-0">
            {/* Candidate header bar */}
            <div
              className="px-8 pt-5 pb-4 border-b flex items-center gap-4 flex-wrap"
              style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', backdropFilter: 'blur(12px)' }}
            >
              {renderBackBtn('Workspace', () => setView('dashboard'))}

              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                  style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
                >
                  {getInitials(activeCandidate.name)}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-color)' }}>{activeCandidate.name}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{activeCandidate.email}</p>
                </div>
              </div>
            </div>

            {/* Tab bar — scrollable on small screens */}
            <div
              className="px-8 py-2 flex gap-1 overflow-x-auto border-b"
              style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', backdropFilter: 'blur(12px)' }}
              data-lenis-prevent
            >
              {CANDIDATE_TABS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setSubView(id)}
                  className={`sub-tab${subView === id ? ' active' : ''}`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              ))}
            </div>

            {/* Sub-view body */}
            <div className="py-6 px-8">
              {subView === 'audit'     && <CandidateView     candidate={activeCandidate} analysis={activeAnalysis} onBack={() => setView('dashboard')} onReaudit={handleReauditCandidate} isReauditing={isActionPending} />}
              {subView === 'trust'     && <TrustScoreView     candidate={activeCandidate} analysis={activeAnalysis} />}
              {subView === 'graph'     && <EvidenceGraphView  candidate={activeCandidate} analysis={activeAnalysis} />}
              {subView === 'github'    && <GithubVerifyView   candidate={activeCandidate} analysis={activeAnalysis} />}
              {subView === 'advanced'  && <AdvancedVerificationView candidate={activeCandidate} analysis={activeAnalysis} />}
              {subView === 'adaptive'  && <AdaptiveQuestionsView    candidate={activeCandidate} />}
              {subView === 'benchmark' && <RecruiterBenchmarkView   candidate={activeCandidate} />}
              {subView === 'feedback'  && <CandidateFeedbackView    candidate={activeCandidate} />}
            </div>
          </div>
        );
      case 'settings':
        return (
          <div>
            <div className="px-8 pt-6 pb-2">
              {renderBackBtn('Workspace', () => setView('dashboard'))}
            </div>
            <SettingsView onSave={handleSaveSettings} isLoading={isActionPending} />
          </div>
        );
      default:
        return null;
    }
  };

  // ── Auth resolving — show spinner so token check finishes before any redirect ──
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-color)' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[var(--accent-color)] border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-xs uppercase tracking-widest opacity-40" style={{ color: 'var(--text-color)' }}>Authenticating...</span>
        </div>
      </div>
    );
  }

  // ── Landing page ──────────────────────────────────────────────
  if (view === 'landing') {
    return (
      <LandingView
        onEnter={() => setView('dashboard')}
        onEnterCandidatePortal={() => setView('candidate_portal')}
      />
    );
  }

  // ── Login ─────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={() => loadData()} onBack={() => setView('landing')} />;
  }

  // ── Wait for User Profile ─────────────────────────────────────
  if (isAuthenticated && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-sm opacity-50" style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}>
        Authenticating session...
      </div>
    );
  }

  // ── Candidate authenticated shell ───────────────────────────────
  if (user?.role === 'candidate') {
    return (
      <div className="min-h-screen flex flex-col relative" style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}>
        <div className="relative z-10 flex-1 p-8 max-w-7xl mx-auto w-full">
          <div className="mb-8 flex justify-between items-center border-b pb-4" style={{ borderColor: 'var(--card-border)' }}>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setView('landing')}
                className="flex items-center gap-2 text-xs font-mono font-bold transition-colors mr-2 hover:opacity-80"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Go back to Home"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <div className="bg-indigo-600 text-white p-2.5 rounded-xl shadow-sm">
                <Shield className="w-5 h-5" />
              </div>
              <h1 className="font-display font-bold text-xl uppercase tracking-tight" style={{ color: 'var(--text-color)' }}>AegisAI Assessment</h1>
            </div>
            <button
              onClick={() => { logout(); setView('landing'); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-colors hover:bg-red-500/10 hover:text-red-500 border border-transparent"
              style={{ color: 'var(--text-muted)' }}
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
          <CandidatePortalView onBack={() => {}} candidates={candidates} currentUserEmail={user.email} />
        </div>
      </div>
    );
  }

  // ── Display name logic ────────────────────────────────────────
  const displayName = user?.full_name || user?.email?.split('@')[0] || 'Recruiter';
  const displayRole = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : 'Recruiter';
  const initials = getInitials(displayName);

  // ── Main authenticated shell ──────────────────────────────────
  return (
    <>
      <WebGlBackground theme={theme} />
      <div
        className="h-[100dvh] w-full flex relative z-10 transition-colors duration-500 overflow-hidden"
        style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}
      >
        {/* ── SIDEBAR ── */}
        <aside
          className="w-64 shrink-0 h-full flex flex-col z-40 border-r"
          style={{ backgroundColor: 'var(--nav-bg)', borderColor: 'var(--card-border)', backdropFilter: 'blur(24px)' }}
        >
          {/* Logo */}
          <button
            className="px-5 py-4 border-b flex items-center gap-3 w-full text-left hover:opacity-80 transition-opacity"
            style={{ borderColor: 'var(--card-border)' }}
            onClick={() => setView('landing')}
            aria-label="Go to landing page"
          >
            <div
              className="p-2 rounded-xl shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
            >
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm uppercase tracking-tight block" style={{ color: 'var(--text-color)' }}>AegisAI</span>
              <span className="font-mono text-[9px] uppercase tracking-[0.15em] block" style={{ color: 'var(--text-muted)' }}>Recruitment Shield</span>
            </div>
          </button>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            <p className="px-3 py-2 text-[9px] font-mono uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>Navigation</p>
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Workspace' },
              { id: 'analytics', icon: BarChart2,       label: 'Analytics' },
              { id: 'upload',    icon: Upload,          label: 'Upload Resume' },
              { id: 'settings',  icon: Sliders,         label: 'Settings' },
            ].map(({ id, icon: Icon, label }) => {
              const isActive = view === id;
              return (
                <button
                  key={id}
                  id={`nav-${id}`}
                  onClick={() => setView(id as MainView)}
                  className={`nav-item${isActive ? ' active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}

            {/* Candidate shortcut (visible when viewing a candidate) */}
            {activeCandidate && (
              <>
                <p className="px-3 py-2 pt-4 text-[9px] font-mono uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>Current Audit</p>
                <div
                  className="px-3 py-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer"
                  style={{
                    backgroundColor: view === 'candidate' ? 'var(--accent-soft)' : 'transparent',
                    borderColor: view === 'candidate' ? 'var(--tag-border)' : 'transparent',
                  }}
                  onClick={() => setView('candidate')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && setView('candidate')}
                  aria-label={`View candidate: ${activeCandidate.name}`}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                    style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
                  >
                    {getInitials(activeCandidate.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-color)' }}>{activeCandidate.name}</p>
                    <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>In review</p>
                  </div>
                </div>
              </>
            )}
          </nav>

          {/* Sidebar footer — User profile */}
          <div className="border-t" style={{ borderColor: 'var(--card-border)' }}>
            {/* Theme toggle */}
            <div className="px-3 pt-3 pb-1">
              <button
                onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
                className="nav-item w-full"
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark'
                  ? <Sun className="w-4 h-4 shrink-0" />
                  : <Moon className="w-4 h-4 shrink-0" />}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>

            {/* User card */}
            <div className="p-3">
              <div
                className="flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all hover:border-[var(--card-border-hover)]"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
                onClick={() => setUserMenuOpen(o => !o)}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && setUserMenuOpen(o => !o)}
                aria-expanded={userMenuOpen}
                aria-label="User menu"
              >
                <div className="user-avatar">{initials}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-color)' }}>{displayName}</p>
                  <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>{displayRole}</p>
                </div>
                <ChevronDown
                  className="w-3.5 h-3.5 shrink-0 transition-transform"
                  style={{ color: 'var(--text-muted)', transform: userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </div>

              {/* Dropdown */}
              {userMenuOpen && (
                <div
                  className="mt-1 p-1 rounded-xl border"
                  style={{ backgroundColor: 'var(--card-bg-solid)', borderColor: 'var(--card-border)', boxShadow: 'var(--shadow-elevated)' }}
                >
                  <p className="px-3 py-1.5 text-[10px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                  <button
                    onClick={() => { logout(); setView('landing'); setUserMenuOpen(false); }}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium transition-all hover:bg-red-500/10 hover:text-red-500"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <div className="flex-1 flex flex-col h-full overflow-hidden relative">
          {/* Top header bar */}
          <header
            className="h-16 border-b shrink-0 px-8 flex items-center justify-between sticky top-0 z-30"
            style={{ backgroundColor: 'var(--nav-bg)', borderColor: 'var(--card-border)', backdropFilter: 'blur(24px)' }}
          >
            {/* Left: breadcrumb */}
            <div className="flex items-center gap-3">
              {view === 'dashboard' && (
                <button
                  onClick={() => setView('landing')}
                  className="back-btn mr-1"
                  aria-label="Go back to Home"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              {(view === 'upload' || view === 'settings' || view === 'analytics') && (
                <button
                  onClick={() => setView('dashboard')}
                  className="back-btn mr-1"
                  aria-label="Go back to Workspace"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              {view === 'candidate' && (
                <button
                  onClick={() => setView('dashboard')}
                  className="back-btn mr-1"
                  aria-label="Go back to Workspace"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>//</span>
                <span className="font-semibold text-sm" style={{ color: 'var(--text-color)' }}>
                  {getPageTitle()}
                </span>
              </div>
            </div>

            {/* Right: user greeting + online indicator */}
            <div className="flex items-center gap-3">
              {/* Online badge */}
              <span
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-widest"
                style={{ backgroundColor: 'rgba(52,211,153,0.1)', color: 'var(--success-color)', border: '1px solid rgba(52,211,153,0.2)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Online
              </span>

              {/* User greeting chip */}
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-full border cursor-pointer hover:border-[var(--card-border-hover)] transition-all"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
                onClick={() => setUserMenuOpen(o => !o)}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && setUserMenuOpen(o => !o)}
                aria-label="User menu"
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
                >
                  {initials}
                </div>
                <span className="text-xs font-medium hidden md:block" style={{ color: 'var(--text-color)' }}>
                  {displayName}
                </span>
              </div>
            </div>
          </header>

          {/* Scrollable content */}
          <main className="flex-1 overflow-y-auto" id="main-content">
            {!isLoaded ? (
              /* Loading skeleton */
              <div className="p-8 space-y-5">
                <div className="flex justify-between items-end">
                  <div className="space-y-3 w-1/3">
                    <div className="skeleton h-8 rounded-xl" />
                    <div className="skeleton h-4 rounded-xl w-1/2" />
                  </div>
                  <div className="skeleton h-10 rounded-xl w-36" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}
                </div>
                <div className="skeleton h-64 rounded-2xl" />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={view + subView}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {renderViewContent()}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
