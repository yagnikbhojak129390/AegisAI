import React from 'react';
import { Candidate, CandidateAnalysis } from '../types';
import { Shield, Percent, Info, AlertTriangle, CheckCircle2, TrendingUp, Award, Flame } from 'lucide-react';

interface TrustScoreViewProps {
  candidate: Candidate;
  analysis?: CandidateAnalysis;
}

export default function TrustScoreView({ candidate, analysis }: TrustScoreViewProps) {
  const breakdown = analysis?.trustScore || {
    overall: 100,
    timelineIntegrity: 100,
    githubAuthenticity: 100,
    skillsConsistency: 100,
    identityVerification: 100
  };

  const score = breakdown.overall;

  // Gauge colors
  let dialColorClass = "stroke-green-500";
  let textColorClass = "text-green-400";
  let bgClass = "bg-green-500/5 border-green-500/10 text-green-400";
  let statusText = "SECURE (PASSED AUDIT)";

  if (score < 50) {
    dialColorClass = "stroke-red-500";
    textColorClass = "text-red-400";
    bgClass = "bg-red-500/5 border-red-500/10 text-red-400";
    statusText = "HIGH RISK (SUSPECT)";
  } else if (score < 80) {
    dialColorClass = "stroke-yellow-500";
    textColorClass = "text-yellow-500";
    bgClass = "bg-yellow-500/5 border-yellow-500/10 text-yellow-500";
    statusText = "EVALUATION REQUIRED (VETTING)";
  }

  // Circular gauge calculations
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="space-y-8 fade-in" id="trust-score-breakdown-container">
      {/* Title */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-color)] flex items-center gap-2">
          Candidate Trust Assessment <Shield className="w-5 h-5 text-blue-500" />
        </h1>
        <p className="text-[var(--text-muted)] text-sm">
          AegisAI employs multi-dimensional chronology auditing, social evidence graphs, and AI models to calculate applicant integrity ratings.
        </p>
      </div>

      {/* Main Score & Central Dial Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* Score Dial: SVG Circular Representation (3 lg cols) */}
        <div className="lg:col-span-5 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl" />
          
          <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest block mb-4">
            INTEGRITY AUDIT RATING
          </span>

          {/* Glowing Circle */}
          <div className="relative w-44 h-44 flex items-center justify-center mb-4">
            <svg className="w-full h-full transform -rotate-90">
              {/* Outer circle background */}
              <circle
                cx="88"
                cy="88"
                r={radius}
                className="stroke-gray-800"
                strokeWidth="10"
                fill="transparent"
              />
              {/* Colored active stroke */}
              <circle
                cx="88"
                cy="88"
                r={radius}
                className={`transition-all duration-1000 ease-out ${dialColorClass}`}
                strokeWidth="10"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-4xl font-display font-bold text-[var(--text-color)] leading-none">
                {score}<span className="text-xl text-[var(--text-muted)]">%</span>
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1">TRUST SCORE</span>
            </div>
          </div>

          <div className={`px-4 py-2 rounded-xl text-xs font-mono font-bold border ${bgClass}`}>
            {statusText}
          </div>

          <p className="text-[11px] text-[var(--text-muted)] font-sans leading-relaxed max-w-xs mt-4">
            Overall score is calculated using four heavily weighted technical screening metrics. Risk threshold is currently set at 70%.
          </p>
        </div>

        {/* Breakdown Metric Bars (7 lg cols) */}
        <div className="lg:col-span-7 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-6 flex flex-col justify-between">
          <h3 className="font-display font-semibold text-[var(--text-color)] text-md">
            Integrity Dimensional Breakdown
          </h3>

          <div className="space-y-4">
            {/* 1. Timeline Integrity */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-[var(--text-color)]">Timeline Integrity (Chronological Accuracy)</span>
                <span className="text-[var(--text-muted)] font-semibold">{breakdown.timelineIntegrity}% (Weight: 40%)</span>
              </div>
              <div className="w-full h-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 rounded-full transition-all duration-500" 
                  style={{ width: `${breakdown.timelineIntegrity}%` }}
                />
              </div>
            </div>

            {/* 2. GitHub Authenticity */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-[var(--text-color)]">GitHub Profile Authenticity</span>
                <span className="text-[var(--text-muted)] font-semibold">{breakdown.githubAuthenticity}% (Weight: 25%)</span>
              </div>
              <div className="w-full h-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500" 
                  style={{ width: `${breakdown.githubAuthenticity}%` }}
                />
              </div>
            </div>

            {/* 3. Skills Consistency */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-[var(--text-color)]">Stated-to-Project Skills Consistency</span>
                <span className="text-[var(--text-muted)] font-semibold">{breakdown.skillsConsistency}% (Weight: 20%)</span>
              </div>
              <div className="w-full h-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-yellow-500 rounded-full transition-all duration-500" 
                  style={{ width: `${breakdown.skillsConsistency}%` }}
                />
              </div>
            </div>

            {/* 4. Identity Verification */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-[var(--text-color)]">Identity Integrity & Anti-Plagiarism</span>
                <span className="text-[var(--text-muted)] font-semibold">{breakdown.identityVerification}% (Weight: 15%)</span>
              </div>
              <div className="w-full h-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-500 rounded-full transition-all duration-500" 
                  style={{ width: `${breakdown.identityVerification}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-xl flex items-start gap-2.5 text-xs">
            <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-[var(--text-muted)] leading-relaxed font-sans">
              <strong className="text-[var(--text-color)] block mb-1">AegisAI Evaluation Policy:</strong>
              If a candidate throws an anachronistic timeline flag (e.g. claims of using SwiftUI in 2011), the Timeline Integrity score drops automatically by 30 points. If GitHub logs do not match claimed years of senior activity, Authenticity is heavily penalized.
            </p>
          </div>
        </div>
      </div>

      {/* Formula & Calculation Policy */}
      <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-4" id="scoring-formula-card">
        <h3 className="font-display font-semibold text-[var(--text-color)] text-md flex items-center gap-1.5">
          <Award className="w-4 h-4 text-yellow-400" />
          <span>Integrity Calculation Methodology</span>
        </h3>
        
        <p className="text-xs text-[var(--text-muted)] leading-relaxed font-sans">
          The recruitment fraud screening is backed by an automated verification matrix. Dimensional metrics are weighted as follows to determine the final Candidate Trust Rating:
        </p>

        {/* Formula Representation */}
        <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-xl p-5 text-center font-mono text-sm tracking-tight text-[var(--text-color)] leading-relaxed overflow-x-auto">
          <span className="text-[var(--text-muted)] uppercase text-[9px] block mb-2 tracking-widest font-mono">MATHEMATICAL FORMULA WEIGHT</span>
          <span className="text-blue-400">Score</span> = 
          (<span className="text-blue-300">TimelineIntegrity</span> &times; <span className="text-green-400">0.40</span>) + 
          (<span className="text-indigo-300">GitHubAuthenticity</span> &times; <span className="text-green-400">0.25</span>) + 
          (<span className="text-yellow-300">SkillsConsistency</span> &times; <span className="text-green-400">0.20</span>) + 
          (<span className="text-green-300">IdentityIntegrity</span> &times; <span className="text-green-400">0.15</span>)
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs" id="weighted-breakdown-details">
          <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-xl space-y-1">
            <h5 className="font-display font-semibold text-[var(--text-color)]">40% Timeline Integrity</h5>
            <p className="text-[var(--text-muted)] leading-relaxed font-sans">
              Critical chronological screening. Cross-checks candidates' claimed start dates for programming languages/frameworks with their official release events in open source.
            </p>
          </div>
          <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-xl space-y-1">
            <h5 className="font-display font-semibold text-[var(--text-color)]">25% GitHub Authenticity</h5>
            <p className="text-[var(--text-muted)] leading-relaxed font-sans">
              Corroborates developers' public portfolio credentials. Traces account creation histories, public commit logs, repo languages, and active days.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
