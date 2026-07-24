import React, { useState, useEffect } from 'react';
import { Candidate, RecruiterBenchmark } from '../types';
import { Award, Shield, RefreshCw, BarChart2, Star, CheckCircle, ArrowUpRight } from 'lucide-react';

interface RecruiterBenchmarkViewProps {
  candidate: Candidate;
}

export default function RecruiterBenchmarkView({ candidate }: RecruiterBenchmarkViewProps) {
  const [benchmark, setBenchmark] = useState<RecruiterBenchmark | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchBenchmark = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/benchmark`);
      const data = await res.json();
      if (data.success && data.benchmark) {
        setBenchmark(data.benchmark);
      }
    } catch (err) {
      console.error('Failed to load candidate benchmarks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBenchmark();
  }, [candidate.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-3">
        <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
        <p className="text-xs font-mono text-[var(--text-muted)] font-light">Comparing candidate characteristics against elite vetted benchmark averages...</p>
      </div>
    );
  }

  if (!benchmark) {
    return <p className="text-xs text-[var(--text-muted)] font-mono italic">Failed to calculate benchmarks.</p>;
  }

  const axes = [
    { label: 'Timeline Integrity', key: 'timelineIntegrity', desc: 'Framework releases dates congruency' },
    { label: 'GitHub Code Quality', key: 'githubQuality', desc: 'Repo originalities and active history' },
    { label: 'Skills Consistency', key: 'skillsConsistency', desc: 'Resume project and experience backup' },
    { label: 'Coding Rigor & Originality', key: 'codingRigor', desc: 'Code completeness and execution speed' },
    { label: 'Technical Communication', key: 'communication', desc: 'Depth & correctness of oral/descriptive replies' }
  ];

  return (
    <div className="space-y-8 fade-in text-[var(--text-color)]">
      
      {/* 1. Metric Comparison Charts */}
      <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-blue-400" />
              Recruiter Benchmark Comparison
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Visual evaluation comparing 5 core characteristics against AegisAI vetted top 15% talent thresholds.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[var(--bg-color)] border border-[var(--card-border)] px-4 py-2 rounded-xl">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500/10" />
            <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">COHORT RANK:</span>
            <span className="text-sm font-display font-bold text-[var(--text-color)]">{benchmark.percentile}th Percentile</span>
          </div>
        </div>

        {/* Vertical/Horizontal bars comparison */}
        <div className="space-y-6">
          {axes.map(axis => {
            const candVal = (benchmark.candidateScores as any)[axis.key] || 0;
            const benchVal = (benchmark.benchmarkScores as any)[axis.key] || 0;

            return (
              <div key={axis.key} className="space-y-2">
                <div className="flex flex-col sm:flex-row justify-between sm:items-baseline gap-1">
                  <div>
                    <span className="text-xs font-semibold text-[var(--text-color)] block">{axis.label}</span>
                    <span className="text-[10px] text-[var(--text-muted)] font-sans block">{axis.desc}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-blue-400 font-semibold">Candidate: {candVal}%</span>
                    <span className="text-[var(--text-muted)]">|</span>
                    <span className="text-[var(--text-muted)]">Benchmark target: {benchVal}%</span>
                  </div>
                </div>

                {/* Progress-bar slider */}
                <div className="h-2.5 bg-[var(--bg-color)] rounded-full border border-[var(--card-border)] overflow-hidden relative">
                  {/* Candidate progress */}
                  <div 
                    className="h-full bg-blue-500 rounded-full transition-all duration-1000 absolute left-0 top-0 z-10 opacity-90"
                    style={{ width: `${candVal}%` }}
                  />
                  {/* Benchmark indicator flag line */}
                  <div 
                    className="absolute h-full w-0.5 bg-yellow-500 z-20"
                    style={{ left: `${benchVal}%` }}
                    title={`Vetted standard bar: ${benchVal}%`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Qualitative Recruiter Insights & Recommendations */}
      <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6">
        <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <Award className="w-4 h-4 text-yellow-500" />
          Hiring Intelligence & Qualitative Recommendations
        </h3>

        <div className="space-y-3">
          {benchmark.insights.map((insight, idx) => (
            <div key={idx} className="flex items-start gap-2.5 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-4">
              <div className="p-1 bg-yellow-500/10 text-yellow-500 rounded-lg shrink-0 mt-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
              <p className="text-xs text-[var(--text-color)] font-sans leading-relaxed">{insight}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
