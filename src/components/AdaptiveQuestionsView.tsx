import React, { useState, useEffect, useCallback } from 'react';
import { Candidate, QuestionHistoryEntry } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Shield, Sparkles, MessageSquare, Send, RefreshCw,
  AlertCircle, CheckCircle2, User, RotateCcw, ChevronRight
} from 'lucide-react';

interface AdaptiveQuestionsViewProps {
  candidate: Candidate;
}

export default function AdaptiveQuestionsView({ candidate }: AdaptiveQuestionsViewProps) {
  const { token } = useAuth();
  const [questions, setQuestions] = useState<QuestionHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<Record<string, boolean>>({});

  // Plagiarism checks
  const [similarityResult, setSimilarityResult] = useState<Record<string, { isSuspicious: boolean; similarityScore: number; reason: string } | null>>({});
  const [checkingSimilarity, setCheckingSimilarity] = useState<Record<string, boolean>>({});

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/adaptive-questions`, {
        headers: authHeaders,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error ${res.status}`);
      }
      const data = await res.json();
      if (data.success && data.questions) {
        setQuestions(data.questions);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate vetting questions. Please try again.');
      console.error('Failed to load adaptive questions:', err);
    } finally {
      setLoading(false);
    }
  }, [candidate.id, token]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError('');
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/adaptive-questions/regenerate`, {
        method: 'POST',
        headers: authHeaders,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error ${res.status}`);
      }
      const data = await res.json();
      if (data.success && data.questions) {
        setQuestions(data.questions);
        setAnswers({});
        setSimilarityResult({});
      }
    } catch (err: any) {
      setError(err.message || 'Failed to regenerate interview questions.');
    } finally {
      setRegenerating(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [candidate.id]);

  const handleTextChange = (qId: string, val: string) => {
    setAnswers(prev => ({ ...prev, [qId]: val }));
  };

  const checkSimilarity = async (qId: string, text: string) => {
    if (!text || text.trim() === '') return;
    setCheckingSimilarity(prev => ({ ...prev, [qId]: true }));
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/response-similarity`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ answerText: text }),
      });
      const data = await res.json();
      if (data.success) {
        setSimilarityResult(prev => ({
          ...prev,
          [qId]: { isSuspicious: data.isSuspicious, similarityScore: data.similarityScore, reason: data.reason },
        }));
      }
    } catch (err) {
      console.error('Error running similarity check:', err);
    } finally {
      setCheckingSimilarity(prev => ({ ...prev, [qId]: false }));
    }
  };

  const handleSubmitAnswer = async (qId: string) => {
    const text = answers[qId];
    if (!text || text.trim() === '') return;

    setIsSubmitting(prev => ({ ...prev, [qId]: true }));
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/adaptive-questions/submit`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ questionId: qId, answerText: text }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Submission failed.');
      }
      const data = await res.json();
      if (data.success) {
        setQuestions(data.questions);
        setAnswers(prev => {
          const copy = { ...prev };
          delete copy[qId];
          return copy;
        });
      }
    } catch (err: any) {
      setError(err.message || 'Error submitting answer.');
    } finally {
      setIsSubmitting(prev => ({ ...prev, [qId]: false }));
    }
  };

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: 'var(--accent-color)', borderTopColor: 'transparent' }} />
          <Sparkles className="w-5 h-5 absolute inset-0 m-auto" style={{ color: 'var(--accent-color)' }} />
        </div>
        <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          Generating adaptive interview questions from resume…
        </p>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="px-10 py-8">
        <div className="glass-card rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto"
            style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <AlertCircle className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg mb-1" style={{ color: 'var(--text-color)' }}>
              Question Generation Failed
            </h3>
            <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>{error}</p>
          </div>
          <button
            onClick={loadQuestions}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-mono text-sm font-bold cursor-pointer transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (questions.length === 0) {
    return (
      <div className="px-10 py-8">
        <div className="glass-card rounded-2xl p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
            style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)' }}>
            <MessageSquare className="w-7 h-7 text-[var(--text-color)]" />
          </div>
          <div>
            <h3 className="font-display font-bold text-xl mb-2" style={{ color: 'var(--text-color)' }}>
              No Questions Generated Yet
            </h3>
            <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
              Click below to generate AI-powered interview questions tailored to this candidate's skills.
            </p>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl font-mono text-sm font-bold cursor-pointer transition-all hover:opacity-90 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
          >
            {regenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Questions
          </button>
        </div>
      </div>
    );
  }

  // ── Main view ──────────────────────────────────────────────────────────────
  const rootQuestions = questions.filter(q => !q.isFollowUp);

  return (
    <div className="space-y-6 fade-in min-h-full px-10 py-8" style={{ color: 'var(--text-color)' }}>

      {/* Header */}
      <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.08), transparent)' }} />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)' }}>
              <Sparkles className="w-5 h-5 text-[var(--text-color)]" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-color)' }}>
                Adaptive Verification Sandbox
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {rootQuestions.length} questions · Submitting weak answers triggers AI follow-up probing
              </p>
            </div>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            title="Regenerate questions"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-xs cursor-pointer transition-all hover:opacity-80 disabled:opacity-40"
            style={{ border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
          >
            {regenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            Regenerate
          </button>
        </div>
      </div>

      {/* Questions thread */}
      <div className="space-y-6">
        {rootQuestions.map((q, idx) => {
          const isAnswered = !!q.response;
          const userAns = answers[q.id] || '';
          const isPending = !!isSubmitting[q.id];
          const isChecking = !!checkingSimilarity[q.id];
          const similarity = similarityResult[q.id];
          const childQuestions = questions
            .filter(c => c.parentQuestionId === q.id)
            .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

          const scoreColor =
            (q.score ?? 0) >= 80 ? 'var(--success-color)' :
            (q.score ?? 0) >= 50 ? 'var(--warning-color)' :
            'var(--danger-color)';

          return (
            <div key={q.id} className="glass-card rounded-2xl p-6 space-y-5">
              {/* Question header */}
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl flex items-center justify-center text-[10px] font-mono font-bold shrink-0 mt-0.5 text-[var(--text-color)]"
                  style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)' }}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="badge badge-accent">{q.skillOrProject}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: q.difficulty === 'Hard' ? 'rgba(239,68,68,0.1)' : q.difficulty === 'Medium' ? 'rgba(245,158,11,0.1)' : 'rgba(34,197,94,0.1)',
                        color: q.difficulty === 'Hard' ? 'var(--danger-color)' : q.difficulty === 'Medium' ? 'var(--warning-color)' : 'var(--success-color)',
                        border: `1px solid ${q.difficulty === 'Hard' ? 'rgba(239,68,68,0.2)' : q.difficulty === 'Medium' ? 'rgba(245,158,11,0.2)' : 'rgba(34,197,94,0.2)'}`,
                      }}>
                      {q.difficulty}
                    </span>
                  </div>
                  <p className="text-sm font-sans leading-relaxed" style={{ color: 'var(--text-color)' }}>{q.question}</p>
                </div>
              </div>

              {/* Answer area */}
              {isAnswered ? (
                <div className="space-y-3 pl-10">
                  {/* Submitted answer */}
                  <div className="p-4 rounded-xl" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-mono flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                        <User className="w-3 h-3" style={{ color: 'var(--accent-color)' }} />
                        SUBMITTED ANSWER
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded"
                        style={{ color: scoreColor, backgroundColor: `${scoreColor}18`, border: `1px solid ${scoreColor}30` }}>
                        SCORE: {q.score}/100
                      </span>
                    </div>
                    <p className="text-xs font-sans italic leading-relaxed" style={{ color: 'var(--text-muted)' }}>"{q.response}"</p>
                  </div>

                  {/* AI Feedback */}
                  {q.feedback && (
                    <div className="p-3 rounded-xl"
                      style={{ backgroundColor: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
                      <span className="text-[10px] font-mono font-bold block mb-1" style={{ color: 'var(--accent-color)' }}>
                        GEMINI EVALUATION:
                      </span>
                      <p className="text-xs font-sans leading-relaxed" style={{ color: 'var(--text-muted)' }}>{q.feedback}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="pl-10 space-y-3">
                  <textarea
                    rows={3}
                    placeholder="Type your mock response here to evaluate your answer…"
                    value={userAns}
                    onChange={e => handleTextChange(q.id, e.target.value)}
                    className="w-full rounded-xl p-3.5 text-xs font-sans focus:outline-none transition-colors resize-y"
                    style={{
                      backgroundColor: 'var(--card-bg)',
                      border: '1px solid var(--card-border)',
                      color: 'var(--text-color)',
                    }}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => checkSimilarity(q.id, userAns)}
                        disabled={isChecking || !userAns.trim()}
                        className="px-3 py-1.5 rounded-lg text-[10px] font-mono flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition-colors"
                        style={{ border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                      >
                        {isChecking
                          ? <RefreshCw className="w-3 h-3 animate-spin" />
                          : <Shield className="w-3 h-3" style={{ color: 'var(--warning-color)' }} />}
                        Originality Guard
                      </button>

                      {similarity && (
                        <span className={`text-[10px] font-mono flex items-center gap-1 font-bold ${similarity.isSuspicious ? 'animate-pulse' : ''}`}
                          style={{ color: similarity.isSuspicious ? 'var(--danger-color)' : 'var(--success-color)' }}>
                          {similarity.isSuspicious
                            ? <AlertCircle className="w-3.5 h-3.5" />
                            : <CheckCircle2 className="w-3.5 h-3.5" />}
                          {similarity.isSuspicious
                            ? `Suspicious (${similarity.similarityScore}%)`
                            : `Human-Verified (${similarity.similarityScore}%)`}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleSubmitAnswer(q.id)}
                      disabled={isPending || !userAns.trim()}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl font-mono text-xs font-bold cursor-pointer transition-all disabled:opacity-40 hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
                    >
                      {isPending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Submit Answer
                    </button>
                  </div>

                  {similarity?.isSuspicious && (
                    <p className="text-[10px] font-mono p-2.5 rounded-lg leading-relaxed"
                      style={{ backgroundColor: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', color: 'var(--danger-color)' }}>
                      ⚠ {similarity.reason}
                    </p>
                  )}
                </div>
              )}

              {/* Follow-up questions thread */}
              {childQuestions.length > 0 && (
                <div className="pl-6 border-l-2 space-y-5 pt-2"
                  style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                  {childQuestions.map(cf => {
                    const isCfAnswered = !!cf.response;
                    const cfAns = answers[cf.id] || '';
                    const isCfPending = !!isSubmitting[cf.id];
                    const isCfChecking = !!checkingSimilarity[cf.id];
                    const cfSimilarity = similarityResult[cf.id];
                    const cfScoreColor =
                      (cf.score ?? 0) >= 80 ? 'var(--success-color)' :
                      (cf.score ?? 0) >= 50 ? 'var(--warning-color)' :
                      'var(--danger-color)';

                    return (
                      <div key={cf.id} className="space-y-3 fade-in">
                        <div className="flex items-start gap-2.5">
                          <div className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold shrink-0 mt-0.5"
                            style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--danger-color)', border: '1px solid rgba(239,68,68,0.2)' }}>
                            F
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-bold uppercase" style={{ color: 'var(--danger-color)' }}>
                              AUTO-TRIGGERED FOLLOW-UP
                            </span>
                            <p className="text-xs font-sans leading-relaxed mt-1" style={{ color: 'var(--text-color)' }}>{cf.question}</p>
                          </div>
                        </div>

                        {isCfAnswered ? (
                          <div className="space-y-2 pl-8">
                            <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
                              <div className="flex justify-between items-center mb-1.5">
                                <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>FOLLOW-UP ANSWER</span>
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded"
                                  style={{ color: cfScoreColor, backgroundColor: `${cfScoreColor}18`, border: `1px solid ${cfScoreColor}30` }}>
                                  SCORE: {cf.score}/100
                                </span>
                              </div>
                              <p className="text-xs italic font-sans leading-relaxed" style={{ color: 'var(--text-muted)' }}>"{cf.response}"</p>
                            </div>
                            {cf.feedback && (
                              <p className="text-xs font-sans leading-relaxed p-2.5 rounded-lg"
                                style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}>
                                {cf.feedback}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="pl-8 space-y-2">
                            <textarea
                              rows={2}
                              placeholder="Address the follow-up question here…"
                              value={cfAns}
                              onChange={e => handleTextChange(cf.id, e.target.value)}
                              className="w-full rounded-xl p-3 text-xs font-sans focus:outline-none transition-colors resize-y"
                              style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)', color: 'var(--text-color)' }}
                            />
                            <div className="flex justify-between items-center">
                              <button
                                onClick={() => checkSimilarity(cf.id, cfAns)}
                                disabled={isCfChecking || !cfAns.trim()}
                                className="px-3 py-1.5 rounded-lg text-[10px] font-mono flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                                style={{ border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                              >
                                {isCfChecking ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Shield className="w-3 h-3" style={{ color: 'var(--warning-color)' }} />}
                                Check Plagiarism
                              </button>
                              <button
                                onClick={() => handleSubmitAnswer(cf.id)}
                                disabled={isCfPending || !cfAns.trim()}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-mono text-xs font-bold cursor-pointer transition-all disabled:opacity-40 hover:opacity-90"
                                style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
                              >
                                {isCfPending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                Submit
                              </button>
                            </div>
                            {cfSimilarity?.isSuspicious && (
                              <p className="text-[10px] font-mono p-2 rounded-lg"
                                style={{ backgroundColor: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', color: 'var(--danger-color)' }}>
                                ⚠ {cfSimilarity.reason}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
