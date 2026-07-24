import React, { useState, useEffect } from 'react';
import { Candidate, CandidateAnalysis, TrustHistoryEntry, ContradictionFlag, BranchEvidence } from '../types';
import { Shield, AlertTriangle, CheckCircle2, RefreshCw, Layers, Award, Scale, HelpCircle, Activity } from 'lucide-react';

interface AdvancedVerificationViewProps {
  candidate: Candidate;
  analysis: CandidateAnalysis;
}

export default function AdvancedVerificationView({ candidate, analysis }: AdvancedVerificationViewProps) {
  const [trustHistory, setTrustHistory] = useState<TrustHistoryEntry[]>([]);
  const [contradictions, setContradictions] = useState<ContradictionFlag[]>([]);
  const [branchEvidence, setBranchEvidence] = useState<BranchEvidence[]>([]);
  const [biasScore, setBiasScore] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAdvancedData = async () => {
    setIsLoading(true);
    try {
      const [historyRes, contraRes, branchRes, biasRes] = await Promise.all([
        fetch(`/api/candidates/${candidate.id}/trust-history`),
        fetch(`/api/candidates/${candidate.id}/contradictions`),
        fetch(`/api/candidates/${candidate.id}/branch-evidence`),
        fetch(`/api/candidates/${candidate.id}/bias-aware-score`)
      ]);

      const [historyData, contraData, branchData, biasData] = await Promise.all([
        historyRes.json(),
        contraRes.json(),
        branchRes.json(),
        biasRes.json()
      ]);

      if (historyData.success) setTrustHistory(historyData.history);
      if (contraData.success) setContradictions(contraData.contradictions);
      if (branchData.success) setBranchEvidence(branchData.evidence);
      if (biasData.success) setBiasScore(biasData);
    } catch (err) {
      console.error('Failed to load advanced verification metrics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvancedData();
  }, [candidate.id]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-3">
        <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
        <p className="text-xs font-mono text-[var(--text-muted)]">Querying advanced SQLite verification registers...</p>
      </div>
    );
  }

  // Find overall branch
  const activeBranch = branchEvidence[0]?.branch || 'CSE';

  return (
    <div className="space-y-8 fade-in text-[var(--text-color)]">
      
      {/* 1. Continuous Trust Audit Timeline */}
      <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-400" />
              Continuous Trust Score Timeline
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">Incremental trust adjustments calculated dynamically across each recruiting stage.</p>
          </div>
          <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--card-bg-solid)] border border-[var(--card-border)] px-2 py-0.5 rounded">
            Live Database Logging
          </span>
        </div>

        {trustHistory.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] font-mono italic">No trust history registered. Complete stages to generate increments.</p>
        ) : (
          <div className="relative pl-6 border-l border-[var(--card-border)] space-y-6 py-2">
            {trustHistory.map((h, idx) => {
              let scoreColor = "text-green-400 border-green-500/35";
              if (h.score < 50) scoreColor = "text-red-400 border-red-500/35";
              else if (h.score < 80) scoreColor = "text-yellow-500 border-yellow-500/35";

              return (
                <div key={h.id} className="relative group">
                  {/* Timeline bullet */}
                  <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-[var(--bg-color)] border-2 ${
                    h.score >= 80 ? 'border-green-500' : h.score >= 50 ? 'border-yellow-500' : 'border-red-500'
                  } flex items-center justify-center`} />
                  
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[var(--text-color)] bg-[var(--card-bg-solid)] px-2 py-0.5 border border-[var(--card-border)] rounded">
                          {h.stage} Assessment
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">
                          {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] font-sans mt-1.5 max-w-2xl leading-relaxed">{h.reason}</p>
                    </div>
                    
                    <div className="flex items-center gap-1.5 md:self-center">
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">TRUST SCORE:</span>
                      <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold bg-[var(--card-bg-solid)] border ${scoreColor}`}>
                        {h.score}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Double-Source Contradictions & 3. Branch Specific Evidence Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Contradictions Panel */}
        <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  Double-Source Contradiction Flags
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">AI-cross-referencing checks between profile claims and official data stores.</p>
              </div>
              <span className="text-[10px] font-mono text-red-400 bg-red-500/5 border border-red-500/10 px-2 py-0.5 rounded">
                {contradictions.length} Flagged
              </span>
            </div>

            {contradictions.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-[var(--card-border)] rounded-xl space-y-2">
                <CheckCircle2 className="w-6 h-6 text-green-400 mx-auto" />
                <p className="text-xs font-mono text-[var(--text-muted)]">Perfect Profile Congruence</p>
                <p className="text-[10px] text-[var(--text-muted)] max-w-xs mx-auto">No timeline, experience duration, or GitHub account contradictions detected.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                {contradictions.map(c => (
                  <div key={c.id} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-4 space-y-2 relative">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-mono font-bold text-red-400 uppercase tracking-wider">{c.field}</span>
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        c.severity === 'high' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-500'
                      }`}>
                        {c.severity.toUpperCase()} RISK
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono py-1 bg-[var(--bg-color)] px-2 rounded border border-[var(--card-border)]">
                      <div>
                        <span className="text-[var(--text-muted)] block">SOURCE A:</span>
                        <span className="text-[var(--text-color)]">{c.sourceA}</span>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)] block">SOURCE B:</span>
                        <span className="text-[var(--text-color)]">{c.sourceB}</span>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] leading-relaxed font-sans">{c.evidence}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Branch Evidence Panel */}
        <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-400" />
                  Branch-Specific Evidence Support
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">Screening parameters tailored explicitly to the candidate's academic stream.</p>
              </div>
              <span className="text-[10px] font-mono text-blue-400 bg-blue-500/5 border border-blue-500/10 px-2 py-0.5 rounded">
                Stream: {activeBranch}
              </span>
            </div>

            <div className="space-y-4">
              {branchEvidence.map(b => (
                <div key={b.id} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-mono font-bold text-[var(--text-color)] uppercase">{b.metricName}</h4>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      b.status === 'Verified' ? 'text-green-400 bg-green-500/5 border-green-500/15' : 'text-yellow-500 bg-yellow-500/5 border-yellow-500/15'
                    }`}>
                      {b.status === 'Verified' ? <CheckCircle2 className="w-3 h-3" /> : <HelpCircle className="w-3 h-3" />}
                      {b.status}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed font-sans">{b.evidenceText}</p>
                </div>
              ))}
            </div>
          </div>
          
          <div className="text-[10px] font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--card-border)]">
            * Note: System filters engineering disciplines automatically into ECE (Embedded circuits), Mechanical (CAD & FEA load calculations), or CSE (modular code, algorithms, Git contributions).
          </div>
        </div>

      </div>

      {/* 4. Bias-Aware Adjusted Scoring weights */}
      {biasScore && (
        <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider flex items-center gap-2">
                <Scale className="w-4 h-4 text-yellow-500" />
                Bias-Aware Scoring Weights Adjustment
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Recalibrates metric weights dynamically to avoid systemic scoring disadvantages for freshers and career switchers.</p>
            </div>
          </div>

          <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <span className="text-xs font-mono font-bold text-[var(--text-color)] uppercase tracking-wide block">ACTIVE MODE:</span>
                <span className="text-xs text-blue-400 font-sans mt-0.5 block">{biasScore.label}</span>
              </div>
              <div className="flex items-baseline gap-1 bg-[var(--bg-color)] border border-[var(--card-border)] px-3 py-1.5 rounded-xl">
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">ADJUSTED OVERALL SCORE:</span>
                <span className="text-lg font-display font-bold text-[var(--text-color)]">{biasScore.overall}%</span>
              </div>
            </div>

            {/* Weights bar comparison */}
            <div className="space-y-3 pt-2">
              <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">REWEIGHTED METRICS SENSITIVITIES:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] p-3 rounded-lg text-center">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">TIMELINE WEIGHT</span>
                  <span className="text-sm font-mono font-bold text-[var(--text-color)]">{biasScore.weights.timeline}%</span>
                </div>
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] p-3 rounded-lg text-center">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">GITHUB PORTFOLIO</span>
                  <span className="text-sm font-mono font-bold text-[var(--text-color)]">{biasScore.weights.github}%</span>
                </div>
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] p-3 rounded-lg text-center">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">SKILLS CONSISTENCY</span>
                  <span className="text-sm font-mono font-bold text-[var(--text-color)]">{biasScore.weights.skills}%</span>
                </div>
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] p-3 rounded-lg text-center">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">IDENTITY ACCURACY</span>
                  <span className="text-sm font-mono font-bold text-[var(--text-color)]">{biasScore.weights.identity}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
