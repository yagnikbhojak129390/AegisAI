import React, { useState, useEffect } from 'react';
import { SystemSettings } from '../types';
import { Shield, Save, CheckCircle2, AlertCircle, Info, Sliders, ToggleLeft, ToggleRight, Sparkles, AlertTriangle } from 'lucide-react';

interface SettingsViewProps {
  onSave: (settings: SystemSettings) => Promise<void>;
  isLoading: boolean;
}

export default function SettingsView({ onSave, isLoading }: SettingsViewProps) {
  const [settings, setSettings] = useState<SystemSettings>({
    strictMode: true,
    alertThreshold: 70,
    enabledRules: {
      technologyTimelines: true,
      githubAuthenticity: true,
      semanticSkillSimilarity: true,
      identityAnomalies: true
    }
  });

  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    // Load settings from backend
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(err => console.error('Failed to load settings:', err));
  }, []);

  const handleToggleRule = (key: keyof SystemSettings['enabledRules']) => {
    setSettings(prev => ({
      ...prev,
      enabledRules: {
        ...prev.enabledRules,
        [key]: !prev.enabledRules[key]
      }
    }));
  };

  const handleSave = async () => {
    setSaveSuccess(false);
    try {
      await onSave(settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-full fade-in" id="settings-container">
      
      {/* Full-width Page Header */}
      <div className="px-10 py-8 border-b" style={{ borderColor: 'var(--card-border)' }}>
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] opacity-40 mb-2" style={{ color: 'var(--text-color)' }}>// System Configurations</p>
        <h1 className="font-display text-5xl font-bold uppercase tracking-tighter leading-none mb-3" style={{ color: 'var(--text-color)' }}>
          Settings
        </h1>
        <p className="font-mono text-sm opacity-60 max-w-xl" style={{ color: 'var(--text-color)' }}>
          Fine-tune chronological audit parameters, adjust minimum trust score alert boundaries, and check API connection structures.
        </p>
      </div>

      <div className="px-10 py-8">
        <div className="rounded-2xl p-8 space-y-8" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)' }} id="settings-panel">
        
        {/* Core Rules Toggles */}
        <div className="space-y-6">
          <h3 className="font-display font-semibold text-lg" style={{ color: 'var(--text-color)' }}>
            Active Verification Rules
          </h3>

          <div className="space-y-4">
            {/* Rule 1: Tech timelines */}
            <div className="flex items-start justify-between gap-4 p-3 hover:bg-[var(--card-bg-solid)] rounded-xl transition-colors">
              <div className="space-y-0.5">
                <h4 className="text-xs font-semibold font-mono uppercase tracking-wide" style={{ color: 'var(--text-color)' }}>
                  1. Technology Release Dates Integrity
                </h4>
                <p className="text-[11px] opacity-60 font-sans leading-relaxed" style={{ color: 'var(--text-color)' }}>
                  Cross-check candidate claims of experience with the release of tech frameworks (e.g. React prior to 2013).
                </p>
              </div>
              <button 
                onClick={() => handleToggleRule('technologyTimelines')}
                className="transition-colors cursor-pointer flex-shrink-0"
                style={{ color: settings.enabledRules.technologyTimelines ? 'var(--accent-color)' : 'var(--card-border)' }}
              >
                {settings.enabledRules.technologyTimelines ? (
                  <ToggleRight className="w-8 h-8" />
                ) : (
                  <ToggleLeft className="w-8 h-8" />
                )}
              </button>
            </div>

            {/* Rule 2: GitHub verification */}
            <div className="flex items-start justify-between gap-4 p-3 hover:bg-[var(--card-bg-solid)] rounded-xl transition-colors">
              <div className="space-y-0.5">
                <h4 className="text-xs font-semibold font-mono uppercase tracking-wide" style={{ color: 'var(--text-color)' }}>
                  2. GitHub Authenticity Auditing
                </h4>
                <p className="text-[11px] opacity-60 font-sans leading-relaxed" style={{ color: 'var(--text-color)' }}>
                  Analyze public repo details, followers, and profile registration years relative to experience records.
                </p>
              </div>
              <button 
                onClick={() => handleToggleRule('githubAuthenticity')}
                className="transition-colors cursor-pointer flex-shrink-0"
                style={{ color: settings.enabledRules.githubAuthenticity ? 'var(--accent-color)' : 'var(--card-border)' }}
              >
                {settings.enabledRules.githubAuthenticity ? (
                  <ToggleRight className="w-8 h-8" />
                ) : (
                  <ToggleLeft className="w-8 h-8" />
                )}
              </button>
            </div>

            {/* Rule 3: Semantic skills similarity */}
            <div className="flex items-start justify-between gap-4 p-3 hover:bg-[var(--card-bg-solid)] rounded-xl transition-colors">
              <div className="space-y-0.5">
                <h4 className="text-xs font-semibold font-mono uppercase tracking-wide" style={{ color: 'var(--text-color)' }}>
                  3. Semantic Skills Cohesion
                </h4>
                <p className="text-[11px] opacity-60 font-sans leading-relaxed" style={{ color: 'var(--text-color)' }}>
                  Flag keywords stated in header skills that lack supporting documentation in work or project descriptions.
                </p>
              </div>
              <button 
                onClick={() => handleToggleRule('semanticSkillSimilarity')}
                className="transition-colors cursor-pointer flex-shrink-0"
                style={{ color: settings.enabledRules.semanticSkillSimilarity ? 'var(--accent-color)' : 'var(--card-border)' }}
              >
                {settings.enabledRules.semanticSkillSimilarity ? (
                  <ToggleRight className="w-8 h-8" />
                ) : (
                  <ToggleLeft className="w-8 h-8" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Risk Thresholds slider */}
        <div className="space-y-6 pt-8 mt-8 border-t" style={{ borderColor: 'var(--card-border)' }}>
          <h3 className="font-display font-semibold text-lg pb-1" style={{ color: 'var(--text-color)' }}>
            System Risk Thresholds
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-mono" style={{ color: 'var(--text-color)' }}>
              <span className="opacity-70">Minimum Trust Score Threshold</span>
              <span className="font-bold opacity-100">{settings.alertThreshold}%</span>
            </div>
            <input 
              type="range" 
              min="30" 
              max="90" 
              value={settings.alertThreshold}
              onChange={(e) => setSettings(prev => ({ ...prev, alertThreshold: parseInt(e.target.value, 10) }))}
              className="w-full h-1 rounded-lg appearance-none cursor-pointer"
              style={{ backgroundColor: 'var(--card-border)', accentColor: 'var(--accent-color)' }}
            />
            <p className="text-[11px] leading-relaxed font-sans opacity-60" style={{ color: 'var(--text-color)' }}>
              Candidates whose Overall Trust rating falls below this boundary will be automatically tagged with a "CRITICAL RISK (ALERT)" flag.
            </p>
          </div>
        </div>

        {/* API Credentials and Secrets Note */}
        <div className="space-y-4 pt-8 mt-8 border-t" style={{ borderColor: 'var(--card-border)' }}>
          <h3 className="font-display font-semibold text-lg" style={{ color: 'var(--text-color)' }}>
            API Integrations & Keys
          </h3>
          
          <div className="rounded-2xl p-6 space-y-3" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest" style={{ color: 'var(--text-color)' }}>
              <Sparkles className="w-4 h-4 animate-pulse opacity-70" />
              <span>GEMINI SECURE API SERVICE: ACTIVE</span>
            </div>
            <p className="text-xs leading-relaxed font-sans opacity-60" style={{ color: 'var(--text-color)' }}>
              AegisAI utilizes server-side Gemini 3.5 Flash models. Your API key is retrieved securely at runtime from the system's Secrets panel. No manual configuration or exposed client key input is necessary.
            </p>
          </div>
        </div>

        {/* Error & Success Feedback lines */}
        {saveSuccess && (
          <div className="text-xs text-green-400 bg-green-950/20 border border-green-500/20 p-3.5 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Settings saved and updated successfully.</span>
          </div>
        )}

        {/* Action Save Button */}
        <button
          onClick={handleSave}
          disabled={isLoading}
          className="w-full mt-4 inline-flex items-center justify-center gap-3 font-mono text-sm uppercase tracking-widest font-bold py-4 px-6 rounded-2xl cursor-pointer transition-all hover:opacity-90 hover:scale-[1.02] disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
          id="btn-save-settings"
        >
          <Save className="w-4 h-4" />
          <span>{isLoading ? 'Saving Configurations...' : 'Save System Configurations →'}</span>
        </button>

        </div>
      </div>
    </div>
  );
}
