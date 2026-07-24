import React from 'react';
import { Candidate, CandidateAnalysis, GithubSignals } from '../types';
import { Shield, Github, Calendar, AlertTriangle, CheckCircle2, Award, Terminal, RefreshCw, FileCode, Users } from 'lucide-react';

interface GithubVerifyViewProps {
  candidate: Candidate;
  analysis?: CandidateAnalysis;
}

export default function GithubVerifyView({ candidate, analysis }: GithubVerifyViewProps) {
  const github: GithubSignals = analysis?.githubSignals || {
    username: candidate.githubUrl?.split('github.com/')[1] || "",
    exists: false,
    suspiciousSignals: []
  };

  const hasGithub = !!candidate.githubUrl;

  return (
    <div className="space-y-6 fade-in" id="github-verify-container">
      {/* Title */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-color)] flex items-center gap-2">
          GitHub Profile Auditor <Github className="w-5 h-5 text-blue-500" />
        </h1>
        <p className="text-[var(--text-muted)] text-sm">
          AegisAI audits public social histories, repository languages, contribution consistency, and account age relative to experience timelines.
        </p>
      </div>

      {!hasGithub ? (
        <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-10 text-center space-y-3">
          <Github className="w-12 h-12 text-[var(--text-muted)] mx-auto" />
          <h3 className="font-display text-[var(--text-color)] font-bold text-lg">No GitHub Profile URL Provided</h3>
          <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
            This candidate did not list a GitHub link on their resume. High-integrity developer auditing is disabled for social verification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* GitHub Telemetry Panel (5 cols) */}
          <div className="lg:col-span-5 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl" />
            
            <div className="flex items-center space-x-3.5">
              <div className="p-3 bg-indigo-600/15 text-indigo-400 border border-indigo-500/20 rounded-xl">
                <Github className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-[var(--text-color)] text-base">@{github.username}</h3>
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest block">
                  PUBLIC EVIDENCE KEY
                </span>
              </div>
            </div>

            {/* Profile Status Banner */}
            {github.exists ? (
              <div className="bg-green-950/15 border border-green-500/20 px-4 py-3 rounded-xl flex items-center gap-2 text-xs text-green-400 font-mono">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>GITHUB IDENTITY REGISTERED</span>
              </div>
            ) : (
              <div className="bg-red-950/15 border border-red-500/20 px-4 py-3 rounded-xl flex items-center gap-2 text-xs text-red-400 font-mono">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>IDENTITY NOT REGISTERED (404 ERROR)</span>
              </div>
            )}

            {/* Telemetry Grid */}
            {github.exists && (
              <div className="grid grid-cols-2 gap-4 border-t border-[var(--card-border)] pt-5 text-xs font-mono">
                <div className="bg-[var(--card-bg-solid)] p-3.5 border border-[var(--card-border)] rounded-xl space-y-1">
                  <span className="text-[var(--text-muted)] text-[9px] uppercase tracking-widest block">CREATED ON</span>
                  <span className="text-[var(--text-color)] font-semibold">
                    {github.createdAt ? new Date(github.createdAt).toLocaleDateString() : "Unknown"}
                  </span>
                </div>
                <div className="bg-[var(--card-bg-solid)] p-3.5 border border-[var(--card-border)] rounded-xl space-y-1">
                  <span className="text-[var(--text-muted)] text-[9px] uppercase tracking-widest block">COMMIT ACTIVITY</span>
                  <span className="text-[var(--text-color)] font-semibold">{github.commitFrequency || "Low"}</span>
                </div>
                <div className="bg-[var(--card-bg-solid)] p-3.5 border border-[var(--card-border)] rounded-xl space-y-1">
                  <span className="text-[var(--text-muted)] text-[9px] uppercase tracking-widest block flex items-center gap-1">
                    <FileCode className="w-3.5 h-3.5 text-[var(--text-muted)]" /> REPOS
                  </span>
                  <span className="text-[var(--text-color)] font-semibold text-lg">{github.publicRepos || 0}</span>
                </div>
                <div className="bg-[var(--card-bg-solid)] p-3.5 border border-[var(--card-border)] rounded-xl space-y-1">
                  <span className="text-[var(--text-muted)] text-[9px] uppercase tracking-widest block flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[var(--text-muted)]" /> FOLLOWERS
                  </span>
                  <span className="text-[var(--text-color)] font-semibold text-lg">{github.followers || 0}</span>
                </div>
              </div>
            )}
          </div>

          {/* GitHub Suspicious Signal Alerts (7 cols) */}
          <div className="lg:col-span-7 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-5">
            <h3 className="font-display font-semibold text-[var(--text-color)] text-md flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-indigo-400" />
              <span>Identity Fraud Indicators</span>
            </h3>

            {github.suspiciousSignals && github.suspiciousSignals.length > 0 ? (
              <div className="space-y-3" id="github-warnings-list">
                {github.suspiciousSignals.map((signal, idx) => (
                  <div 
                    key={idx} 
                    className="bg-red-950/10 border border-red-500/20 p-4 rounded-xl flex items-start gap-3 text-xs"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <span className="font-mono font-bold text-red-400 uppercase tracking-widest block text-[9px] mb-0.5">
                        DISCREPANCY ALERT #{idx + 1}
                      </span>
                      <p className="text-[var(--text-color)] leading-relaxed font-sans">{signal}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-green-950/10 border border-green-500/20 rounded-xl p-6 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-green-400 mx-auto" />
                <h4 className="font-display font-semibold text-[var(--text-color)] text-sm">Perfect Social Alignments</h4>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
                  No asymmetrical accounts, deleted handles, or recent empty profiles detected. The profile was established historically matching claims.
                </p>
              </div>
            )}

            {/* Explainer card on Profile Age vs Experience Tenure */}
            <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-xl space-y-2 text-xs">
              <h4 className="font-display font-semibold text-[var(--text-color)] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                <span>Chronological Alignment Policy</span>
              </h4>
              <p className="text-[var(--text-muted)] leading-relaxed font-sans">
                It is a major indicator of recruitment impersonation when an applicant claiming to be a "Senior Technical Architect" since 2011 registers their first GitHub account in 2023 and lists an empty portfolio. AegisAI compares the account registration date with the applicant's claimed tenure to flag high-risk accounts.
              </p>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}
