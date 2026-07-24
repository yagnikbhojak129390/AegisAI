import React, { useState, useEffect } from 'react';
import { Candidate, CandidateFeedback } from '../types';
import { RefreshCw, BookOpen, ExternalLink, Sparkles, AlertTriangle, ShieldCheck } from 'lucide-react';

interface CandidateFeedbackViewProps {
  candidate: Candidate;
}

export default function CandidateFeedbackView({ candidate }: CandidateFeedbackViewProps) {
  const [feedbackList, setFeedbackList] = useState<CandidateFeedback[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFeedback = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/feedback`);
      const data = await res.json();
      if (data.success && data.feedback) {
        setFeedbackList(data.feedback);
      }
    } catch (err) {
      console.error('Failed to load candidate feedback:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, [candidate.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-3">
        <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
        <p className="text-xs font-mono text-[var(--text-muted)] font-light">Compiling customized learning recommendations and practice topics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in text-[var(--text-color)] min-h-full px-10 py-8">
      
      {/* Overview Card */}
      <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-[var(--text-color)] text-base">Candidate Practice & Vetting Pathways</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
              Provides candidate feedback. Recommended learning topics and reference resources are mapped to the detected technical profile contradictions and discrepancies.
            </p>
          </div>
        </div>
      </div>

      {/* Feedback list */}
      <div className="space-y-5">
        {feedbackList.length === 0 ? (
          <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-8 text-center rounded-2xl space-y-2">
            <ShieldCheck className="w-8 h-8 text-green-400 mx-auto" />
            <p className="text-sm font-semibold text-[var(--text-color)]">No Areas of Concern Detected</p>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
              Candidate profile exhibits perfect scores and release date timeline alignments across all metrics.
            </p>
          </div>
        ) : (
          feedbackList.map(f => (
            <div key={f.id} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-6 space-y-5">
              
              {/* Header: Area + Severity */}
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-2">
                  <AlertTriangle className={`w-4.5 h-4.5 shrink-0 mt-0.5 ${
                    f.severity === 'high' ? 'text-red-400' : f.severity === 'medium' ? 'text-yellow-500' : 'text-blue-400'
                  }`} />
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text-color)]">{f.weakArea}</h4>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono block mt-0.5 uppercase">FLAGGED SECTOR</span>
                  </div>
                </div>

                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                  f.severity === 'high' ? 'text-red-400 bg-red-500/5 border-red-500/15' :
                  f.severity === 'medium' ? 'text-yellow-500 bg-yellow-500/5 border-yellow-500/15' :
                  'text-blue-400 bg-blue-500/5 border-blue-500/15'
                }`}>
                  {f.severity} SEVERITY
                </span>
              </div>

              {/* Explanatory notes */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block">IMPROVEMENT OPPORTUNITY:</span>
                <p className="text-xs text-[var(--text-muted)] font-sans leading-relaxed">{f.explanation}</p>
              </div>

              {/* Topics Grid */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block">RECOMMENDED CORE TOPICS TO MASTER:</span>
                <div className="flex flex-wrap gap-1.5">
                  {f.suggestedTopics.map((topic, i) => (
                    <span key={i} className="text-[10px] font-mono text-[var(--text-color)] bg-[var(--bg-color)] border border-[var(--card-border)] px-2 py-1 rounded">
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {/* Resources list */}
              {f.resources && f.resources.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--card-border)]">
                  <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block">VETTED PRACTICAL STUDY RESOURCES:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {f.resources.map((res, i) => (
                      <a
                        key={i}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-3 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-xl hover:border-blue-500/40 hover:bg-[var(--bg-color)] transition-all cursor-pointer group"
                      >
                        <div className="space-y-0.5 pr-2">
                          <span className="text-xs font-semibold text-[var(--text-color)] group-hover:text-blue-400 transition-colors block line-clamp-1">{res.title}</span>
                          <span className="text-[9px] text-[var(--text-muted)] font-mono block line-clamp-1">{res.url}</span>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-color)] shrink-0 transition-colors" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

            </div>
          ))
        )}
      </div>

    </div>
  );
}
