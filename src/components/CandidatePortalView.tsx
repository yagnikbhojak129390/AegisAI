import React, { useState, useEffect, useRef } from 'react';
import { Candidate, CodingQuestion, CodingTestEvaluation } from '../types';
import { 
  Shield, Code, Play, Terminal, HelpCircle, ArrowLeft, CheckCircle, 
  AlertTriangle, Clock, RefreshCw, Cpu, Award, Monitor, AlertCircle, Check, X
} from 'lucide-react';

interface CandidatePortalViewProps {
  onBack: () => void;
  candidates: Candidate[];
  currentUserEmail?: string;
}

export default function CandidatePortalView({ onBack, candidates, currentUserEmail }: CandidatePortalViewProps) {
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'coding_sandbox' | 'secure_assessment'>('secure_assessment');

  // --- TAB 1: CODING SANDBOX STATE (ORIGINAL) ---
  const [assignedQuestion, setAssignedQuestion] = useState<CodingQuestion | null>(null);
  const [code, setCode] = useState<string>('');
  const [isSubmittingSandbox, setIsSubmittingSandbox] = useState(false);
  const [evaluation, setEvaluation] = useState<CodingTestEvaluation | null>(null);
  const [sandboxTimer, setSandboxTimer] = useState(0);
  const copyPasteCount = useRef(0);
  const totalCharsTyped = useRef(0);
  const startTime = useRef<number>(0);
  const sandboxTimerInterval = useRef<any>(null);

  // --- TAB 2: SECURE ASSESSMENT STATE ---
  const [questions, setQuestions] = useState<any[]>([]);
  const [assessmentSubmission, setAssessmentSubmission] = useState<any | null>(null);
  const [assessmentStatus, setAssessmentStatus] = useState<'welcome' | 'active' | 'completed'>('welcome');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, any>>({});
  const [assessmentTimer, setAssessmentTimer] = useState(0);
  const [isSubmittingAssessment, setIsSubmittingAssessment] = useState(false);
  
  // Proctoring/Violations State
  const [violations, setViolations] = useState<any[]>([]);
  const [showViolationOverlay, setShowViolationOverlay] = useState(false);
  const [latestViolationReason, setLatestViolationReason] = useState('');
  const [isEnteringFullscreen, setIsEnteringFullscreen] = useState(false);
  
  const assessmentTimerInterval = useRef<any>(null);

  // Auto-select candidate if logged in as one
  useEffect(() => {
    if (currentUserEmail && candidates.length > 0) {
      const me = candidates.find(c => c.email.toLowerCase() === currentUserEmail.toLowerCase());
      if (me) {
        setSelectedCandidateId(me.id);
      }
    }
  }, [currentUserEmail, candidates]);

  // Load candidate's Assigned Question for Sandbox (Original logic)
  useEffect(() => {
    if (!selectedCandidateId) {
      setAssignedQuestion(null);
      setEvaluation(null);
      return;
    }

    const candidate = candidates.find(c => c.id === selectedCandidateId);
    if (candidate && candidate.assignedQuestionId) {
      fetch(`/api/coding-questions/${candidate.assignedQuestionId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.question) {
            setAssignedQuestion(data.question);
            setCode(data.question.templateCode);
            setEvaluation(null);
            
            setSandboxTimer(0);
            copyPasteCount.current = 0;
            totalCharsTyped.current = 0;
            startTime.current = Date.now();
            
            if (sandboxTimerInterval.current) clearInterval(sandboxTimerInterval.current);
            sandboxTimerInterval.current = setInterval(() => {
              setSandboxTimer(t => t + 1);
            }, 1000);
          }
        })
        .catch(err => console.error('Failed to load coding question:', err));
    } else {
      setAssignedQuestion(null);
      setCode('');
    }

    // Check if they already have a sandbox submission
    fetch(`/api/candidates/${selectedCandidateId}/analysis`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.analysis && data.analysis.codingTestResult) {
          setEvaluation(data.analysis.codingTestResult);
          if (sandboxTimerInterval.current) {
            clearInterval(sandboxTimerInterval.current);
            sandboxTimerInterval.current = null;
          }
        }
      })
      .catch(err => console.error('Failed to load candidate analysis:', err));

    return () => {
      if (sandboxTimerInterval.current) clearInterval(sandboxTimerInterval.current);
    };
  }, [selectedCandidateId, candidates]);

  // Load Candidate's Secure Assessment questions & submissions
  useEffect(() => {
    if (!selectedCandidateId || activeTab !== 'secure_assessment') return;

    fetch(`/api/assessment/${selectedCandidateId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setQuestions(data.questions || []);
          setViolations(data.violations || []);
          
          if (data.submission) {
            setAssessmentSubmission(data.submission);
            if (data.submission.status === 'completed') {
              setAssessmentStatus('completed');
              // Restore answers if submitted
              if (data.submission.answers && data.submission.answers.answers) {
                setAssessmentAnswers(data.submission.answers.answers);
              }
            } else {
              setAssessmentStatus('welcome');
              setAssessmentAnswers({});
            }
          } else {
            setAssessmentSubmission(null);
            setAssessmentStatus('welcome');
            setAssessmentAnswers({});
          }
        }
      })
      .catch(err => console.error('Failed to load candidate assessment:', err));
  }, [selectedCandidateId, activeTab]);

  // Assessment Timer management
  useEffect(() => {
    if (assessmentStatus === 'active') {
      setAssessmentTimer(0);
      if (assessmentTimerInterval.current) clearInterval(assessmentTimerInterval.current);
      assessmentTimerInterval.current = setInterval(() => {
        setAssessmentTimer(t => t + 1);
      }, 1000);
    } else {
      if (assessmentTimerInterval.current) {
        clearInterval(assessmentTimerInterval.current);
        assessmentTimerInterval.current = null;
      }
    }

    return () => {
      if (assessmentTimerInterval.current) clearInterval(assessmentTimerInterval.current);
    };
  }, [assessmentStatus]);

  // --- PROCTORING/VIOLATION EVENT LISTENERS ---
  useEffect(() => {
    if (activeTab !== 'secure_assessment' || assessmentStatus !== 'active' || showViolationOverlay) return;

    const activeQuestion = questions[currentQuestionIndex];
    const questionContext = activeQuestion 
      ? `Q${currentQuestionIndex + 1}: ${activeQuestion.topic}` 
      : 'General Assessment';

    const triggerViolation = async (type: 'blur' | 'visibilitychange' | 'fullscreen_exit', details: string) => {
      try {
        const res = await fetch(`/api/assessment/${selectedCandidateId}/violation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            violationType: type,
            questionContext,
            details
          })
        });
        const data = await res.json();
        if (data.success && data.violation) {
          setViolations(prev => [...prev, data.violation]);
          setLatestViolationReason(details);
          setShowViolationOverlay(true);
        }
      } catch (err) {
        console.error('Failed to log focus violation:', err);
      }
    };

    const handleBlur = () => {
      triggerViolation('blur', 'Window lost focus (switched screen or app)');
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerViolation('visibilitychange', 'Switched browser tab');
      }
    };

    const handleFullscreenChange = () => {
      // Ignore if we are currently requesting fullscreen programmatically to avoid false positives
      if (!isEnteringFullscreen && !document.fullscreenElement) {
        triggerViolation('fullscreen_exit', 'Exited secure full-screen workspace');
      }
    };

    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [activeTab, assessmentStatus, currentQuestionIndex, questions, selectedCandidateId, showViolationOverlay, isEnteringFullscreen]);

  // --- ACTION HANDLERS ---
  const handleStartAssessment = async () => {
    if (!selectedCandidateId) return;

    // Try entering full-screen mode for secure containment
    setIsEnteringFullscreen(true);
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen request bypassed/rejected by browser context:', err);
    } finally {
      setIsEnteringFullscreen(false);
    }

    try {
      const res = await fetch(`/api/assessment/${selectedCandidateId}/start`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        setAssessmentStatus('active');
        setCurrentQuestionIndex(0);
        setAssessmentAnswers({});
      }
    } catch (err) {
      console.error('Failed to start assessment:', err);
    }
  };

  const handleAcknowledgeViolation = async () => {
    setIsEnteringFullscreen(true);
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn('Re-entering fullscreen failed:', err);
    } finally {
      setIsEnteringFullscreen(false);
      setShowViolationOverlay(false);
    }
  };

  const handleMCQSelect = (questionId: string, option: string) => {
    setAssessmentAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const handleMSQToggle = (questionId: string, option: string) => {
    const currentSelections = Array.isArray(assessmentAnswers[questionId])
      ? assessmentAnswers[questionId]
      : [];
    
    let nextSelections: string[];
    if (currentSelections.includes(option)) {
      nextSelections = currentSelections.filter((v: string) => v !== option);
    } else {
      nextSelections = [...currentSelections, option];
    }

    setAssessmentAnswers(prev => ({
      ...prev,
      [questionId]: nextSelections
    }));
  };

  const handleTextAnswerChange = (questionId: string, text: string) => {
    setAssessmentAnswers(prev => ({
      ...prev,
      [questionId]: text
    }));
  };

  const handleSubmitAssessment = async () => {
    if (isSubmittingAssessment) return;
    setIsSubmittingAssessment(true);

    try {
      const res = await fetch(`/api/assessment/${selectedCandidateId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: assessmentAnswers
        })
      });

      const data = await res.json();
      if (data.success) {
        // Exit fullscreen on completion
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(err => console.log('Fullscreen exit bypassed:', err));
        }

        // Fetch final status
        const refreshRes = await fetch(`/api/assessment/${selectedCandidateId}`);
        const refreshData = await refreshRes.json();
        if (refreshData.success) {
          setQuestions(refreshData.questions || []);
          setViolations(refreshData.violations || []);
          setAssessmentSubmission(refreshData.submission);
        }
        setAssessmentStatus('completed');
      } else {
        alert(data.error || 'Failed to submit secure assessment.');
      }
    } catch (err) {
      console.error('Error submitting assessment:', err);
      alert('Network error occurred during submission.');
    } finally {
      setIsSubmittingAssessment(false);
    }
  };

  // --- CODING SANDBOX SUBMIT (ORIGINAL) ---
  const handleSandboxSubmit = async () => {
    if (!selectedCandidateId || !assignedQuestion) return;
    setIsSubmittingSandbox(true);
    
    if (sandboxTimerInterval.current) {
      clearInterval(sandboxTimerInterval.current);
      sandboxTimerInterval.current = null;
    }

    const durationSeconds = Math.max(1, Math.round((Date.now() - startTime.current) / 1000));
    const wordsTyped = Math.round(totalCharsTyped.current / 5);
    const typingSpeedWPM = Math.round(wordsTyped / (durationSeconds / 60)) || 35;

    const telemetry = {
      timeTakenSeconds: durationSeconds,
      copyPasteCount: copyPasteCount.current,
      typingSpeedWPM: Math.min(250, typingSpeedWPM)
    };

    try {
      const res = await fetch(`/api/candidates/${selectedCandidateId}/submit-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          questionId: assignedQuestion.id,
          telemetry
        })
      });

      const data = await res.json();
      if (data.success && data.evaluation) {
        setEvaluation(data.evaluation);
      } else {
        alert(data.error || 'Failed to submit coding test');
      }
    } catch (err) {
      console.error('Error submitting coding test:', err);
      alert('Network error submitting coding test');
    } finally {
      setIsSubmittingSandbox(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const selectedCandidate = candidates.find(c => c.id === selectedCandidateId);

  return (
    <div className="space-y-6 fade-in min-h-full px-10 py-8" id="candidate-portal-container">
      {/* Real-time Proctor violation blocking alert */}
      {showViolationOverlay && (
        <div className="fixed inset-0 bg-[var(--card-bg-solid)] backdrop-blur-md z-50 flex items-center justify-center p-6" id="violation-overlay">
          <div className="bg-[var(--card-bg-solid)] border border-red-200 max-w-xl w-full rounded-2xl p-8 space-y-6 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto text-red-600 border border-red-200 animate-bounce">
              <AlertTriangle className="w-8 h-8" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-display font-black text-red-600 tracking-tight uppercase">PROCTOR PROTOCOL BREACH</h2>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed font-mono">
                The secure containment environment lost interface focus. This incident was logged to the recruiter database.
              </p>
            </div>

            <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-left space-y-2">
              <div className="text-xs text-red-800 font-mono">INCIDENT ANALYSIS:</div>
              <p className="text-xs text-red-900 leading-relaxed font-mono font-medium">
                {latestViolationReason || "Unauthorized navigation detected."}
              </p>
              <div className="flex justify-between items-center text-[10px] font-mono text-red-700 pt-2 border-t border-red-200">
                <span>TOTAL LOGGED VIOLATIONS:</span>
                <span className="font-bold text-sm bg-red-200 px-2 py-0.5 rounded border border-red-300">{violations.length}</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleAcknowledgeViolation}
                className="w-full bg-red-600 hover:bg-red-500 text-[var(--text-color)] font-mono text-xs font-bold py-3.5 px-6 rounded-xl transition-all cursor-pointer shadow-lg shadow-red-900/10"
              >
                ACKNOWLEDGE PROTOCOL & RE-ENTER TEST
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--card-border)] pb-5">
        <div className="flex items-center space-x-3">
          <button 
            onClick={onBack}
            className="p-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] text-[var(--text-muted)] hover:text-[var(--text-color)] hover:bg-[var(--card-bg)] rounded-xl transition-all cursor-pointer shadow-sm"
            id="btn-back-portal"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-color)] flex items-center gap-2">
              Candidate Portal <Shield className="w-5 h-5 text-indigo-600" />
            </h1>
            <p className="text-[var(--text-muted)] text-xs">
              Demonstrate your engineering and project domain mastery in our monitored exam container.
            </p>
          </div>
        </div>

        {/* Candidate Selector (Hidden for actual candidates) */}
        {!currentUserEmail && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] font-mono">IDENTIFIER:</span>
            <select
              value={selectedCandidateId}
              onChange={(e) => {
                setSelectedCandidateId(e.target.value);
                // Reset state
                setQuestions([]);
                setViolations([]);
                setAssessmentStatus('welcome');
                setCurrentQuestionIndex(0);
                setAssessmentAnswers({});
              }}
              className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] text-[var(--text-color)] text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 font-mono outline-none shadow-sm"
            >
              <option value="">-- SELECT TARGET --</option>
              {candidates.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.id.substring(0,8)})</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {selectedCandidateId && (
        <div className="flex space-x-1 bg-[var(--card-bg)] p-1 rounded-xl w-fit border border-[var(--card-border)]">
          <button
            onClick={() => setActiveTab('secure_assessment')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === 'secure_assessment'
                ? 'bg-[var(--card-bg-solid)] text-indigo-700 shadow border border-[var(--card-border)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-color)] hover:bg-[var(--card-bg-solid)]'
            }`}
          >
            <Shield className={`w-3.5 h-3.5 inline mr-1.5 -mt-0.5 ${activeTab === 'secure_assessment' ? 'text-indigo-600' : 'text-[var(--text-muted)]'}`} />
            Comprehensive Assessment
          </button>
          <button
            onClick={() => setActiveTab('coding_sandbox')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === 'coding_sandbox'
                ? 'bg-[var(--card-bg-solid)] text-indigo-700 shadow border border-[var(--card-border)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-color)] hover:bg-[var(--card-bg-solid)]'
            }`}
          >
            <Code className={`w-3.5 h-3.5 inline mr-1.5 -mt-0.5 ${activeTab === 'coding_sandbox' ? 'text-indigo-600' : 'text-[var(--text-muted)]'}`} />
            Original Coding Sandbox
          </button>
        </div>
      )}

      {/* Main Sandbox Layout */}
      {!selectedCandidateId ? (
        <div className="py-20 text-center border border-dashed border-[var(--card-border)] rounded-2xl bg-[var(--card-bg-solid)] space-y-4 shadow-sm">
          <Shield className="w-12 h-12 text-indigo-500/40 mx-auto animate-pulse" />
          <h2 className="text-[var(--text-color)] font-display font-semibold text-lg">Identity Verification Required</h2>
          <p className="text-[var(--text-muted)] text-sm max-w-md mx-auto">
            Please select your candidate identification name from the dropdown menu above to begin your active assigned coding assessment.
          </p>
        </div>
      ) : activeTab === 'coding_sandbox' ? (
        // ----------------------------------------------------
        // --- TAB 1: ORIGINAL CODING SANDBOX VIEW ---
        // ----------------------------------------------------
        selectedCandidate && !selectedCandidate.assignedQuestionId ? (
          <div className="py-20 text-center border border-dashed border-[var(--card-border)] rounded-2xl bg-[var(--card-bg-solid)] space-y-4 shadow-sm">
            <HelpCircle className="w-12 h-12 text-yellow-500/40 mx-auto" />
            <h2 className="text-[var(--text-color)] font-display font-semibold text-lg">No Test Assigned Yet</h2>
            <p className="text-[var(--text-muted)] text-sm max-w-md mx-auto">
              Your recruiter has not assigned any coding challenge to your profile yet. Please contact them or use the recruiter workspace to assign a test!
            </p>
          </div>
        ) : !assignedQuestion ? (
          <div className="py-20 text-center border border-dashed border-[var(--card-border)] rounded-2xl bg-[var(--card-bg-solid)] space-y-4 shadow-sm">
            <RefreshCw className="w-10 h-10 text-indigo-500 mx-auto animate-spin" />
            <h2 className="text-[var(--text-color)] font-display font-semibold text-lg">Loading Challenge...</h2>
            <p className="text-[var(--text-muted)] text-sm max-w-sm mx-auto">
              Retrieving assignment instructions and preparing secure workspace.
            </p>
          </div>
        ) : assignedQuestion && evaluation ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm p-6 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider block">ASSESSMENT RESULT</span>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                    evaluation.score >= 80 ? 'bg-green-100 text-green-700 border border-green-200' :
                    evaluation.score >= 50 ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                    'bg-red-100 text-red-700 border border-red-200'
                  }`}>
                    {evaluation.score}/100 SCORE
                  </span>
                </div>

                <div className="pt-4 border-t border-[var(--card-border)] space-y-3">
                  <h3 className="font-display font-bold text-lg text-[var(--text-color)]">Evaluation complete</h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed font-sans">{evaluation.summary}</p>
                </div>

                {evaluation.originalityScore < 60 && (
                  <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-start space-x-3 text-red-700">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600" />
                    <div className="space-y-1">
                      <span className="block text-xs font-mono font-bold">CRITICAL INTEGRITY ALARM</span>
                      <p className="text-xs text-red-600 leading-relaxed">{evaluation.plagiarismDetails}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm p-6 rounded-2xl space-y-5">
                <span className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider block">METRIC METADATA</span>
                
                <div className="space-y-4 font-mono text-xs">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Code Quality & Correctness:</span>
                      <span className="text-[var(--text-color)] font-bold">{evaluation.qualityScore}%</span>
                    </div>
                    <div className="w-full bg-[var(--card-bg)] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${evaluation.qualityScore}%` }} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Originality Rating:</span>
                      <span className="text-[var(--text-color)] font-bold">{evaluation.originalityScore}%</span>
                    </div>
                    <div className="w-full bg-[var(--card-bg)] h-1.5 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${evaluation.originalityScore >= 80 ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${evaluation.originalityScore}%` }} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Reference Template Congruence:</span>
                      <span className="text-[var(--text-color)] font-bold">{evaluation.similarityWithSolution}%</span>
                    </div>
                    <div className="w-full bg-[var(--card-bg)] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-yellow-500 h-full rounded-full" style={{ width: `${evaluation.similarityWithSolution}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm p-6 rounded-2xl space-y-4">
                <span className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider block">SANDBOX SIGNAL LOGS</span>
                
                {evaluation.suspiciousBehavior && evaluation.suspiciousBehavior.length > 0 ? (
                  <div className="space-y-2.5">
                    {evaluation.suspiciousBehavior.map((sig, i) => (
                      <div key={i} className="flex items-start space-x-2 text-xs text-yellow-800 bg-yellow-50 border border-yellow-200 p-2.5 rounded-xl font-mono">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-yellow-600" />
                        <span>{sig}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 text-xs text-green-800 bg-green-50 border border-green-200 p-2.5 rounded-xl font-mono">
                    <CheckCircle className="w-4 h-4 flex-shrink-0 text-green-600" />
                    <span>No suspicious behaviors detected during the coding session.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm rounded-2xl overflow-hidden flex flex-col h-[520px]">
              <div className="bg-[var(--card-bg)] px-5 py-3.5 border-b border-[var(--card-border)] flex justify-between items-center">
                <div className="flex items-center space-x-2.5">
                  <Terminal className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-mono text-[var(--text-color)]">SUBMITTED_CODE.JS</span>
                </div>
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">ReadOnly</span>
              </div>
              
              <pre className="p-6 overflow-auto text-xs font-mono text-[var(--text-color)] leading-relaxed flex-grow whitespace-pre bg-[var(--card-bg)]">
                <code>{evaluation.submittedCode}</code>
              </pre>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-[var(--card-bg-solid)] shadow-sm border border-[var(--card-border)] rounded-2xl p-6 space-y-6 h-[580px] overflow-auto">
              <div className="flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider ${
                  assignedQuestion.difficulty === 'Easy' ? 'bg-green-100 text-green-700 border border-green-200' :
                  assignedQuestion.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                  'bg-red-100 text-red-700 border border-red-200'
                }`}>
                  {assignedQuestion.difficulty.toUpperCase()} CHALLENGE
                </span>
                
                <div className="flex items-center space-x-2 text-xs text-[var(--text-muted)] font-mono">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                  <span>ACTIVE SESSION: <span className="text-[var(--text-color)] font-bold">{formatTime(sandboxTimer)}</span></span>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-xl font-display font-bold text-[var(--text-color)]">{assignedQuestion.title}</h2>
                <div className="h-px bg-[var(--card-bg)] w-full" />
              </div>

              <div className="text-sm text-[var(--text-muted)] font-sans leading-relaxed whitespace-pre-wrap">
                {assignedQuestion.description}
              </div>

              <div className="bg-indigo-50 border border-indigo-200 p-4.5 rounded-xl space-y-2.5">
                <h4 className="text-xs font-mono font-bold text-indigo-700 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  INTEGRITY SANDBOX PROTOCOLS
                </h4>
                <ul className="text-xs text-indigo-900 space-y-1.5 list-disc pl-4 font-mono">
                  <li>Clipboard actions (copy/paste) are tracked server-side.</li>
                  <li>Inhuman typing speeds trigger high-risk plagiarism alarms.</li>
                  <li>Submissions are audited using semantic pattern similarity.</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl overflow-hidden flex flex-col h-[580px] relative shadow-sm">
              <div className="bg-[var(--card-bg)] px-5 py-3 border-b border-[var(--card-border)] flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <Code className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-mono text-[var(--text-color)]">sandbox_workspace.js</span>
                </div>
                <button
                  onClick={() => setCode(assignedQuestion.templateCode)}
                  className="text-xs text-[var(--text-muted)] hover:text-indigo-600 flex items-center gap-1 font-mono cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  Reset Workspace
                </button>
              </div>

              <div className="flex-grow flex relative bg-[var(--card-bg)]">
                <div className="w-12 border-r border-[var(--card-border)] flex flex-col items-center pt-4 font-mono text-[11px] text-[var(--text-muted)] select-none text-right pr-2">
                  {Array.from({ length: 25 }).map((_, i) => (
                    <span key={i} className="block h-5 leading-5">{i + 1}</span>
                  ))}
                </div>

                <textarea
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    totalCharsTyped.current += 1;
                  }}
                  onPaste={() => { copyPasteCount.current += 1; }}
                  className="flex-grow bg-transparent p-4 text-xs font-mono text-[var(--text-color)] focus:outline-none resize-none leading-5 font-medium selection:bg-indigo-500/30"
                  placeholder="// Write your technical solution here..."
                  style={{ fontFamily: '"Fira Code", "JetBrains Mono", monospace' }}
                />
              </div>

              <div className="bg-[var(--card-bg)] px-5 py-4 border-t border-[var(--card-border)] flex justify-between items-center">
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  LNs: {code.split('\n').length} • Chars: {code.length}
                </span>

                <button
                  onClick={handleSandboxSubmit}
                  disabled={isSubmittingSandbox || !code.trim()}
                  className={`font-display font-semibold text-xs text-[var(--text-color)] bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl shadow transition-all flex items-center space-x-2 cursor-pointer ${
                    (isSubmittingSandbox || !code.trim()) && 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  {isSubmittingSandbox ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Analyzing Submission...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Submit Code Challenge</span>
                    </>
                  )}
                </button>
            </div>
          </div>
        </div>
      )
    ) : (
        // ----------------------------------------------------
        // --- TAB 2: COMPREHENSIVE SECURE ASSESSMENT ---
        // ----------------------------------------------------
        assessmentStatus === 'welcome' ? (
          <div className="max-w-2xl mx-auto border border-[var(--card-border)] bg-[var(--card-bg-solid)] shadow-sm rounded-2xl p-8 space-y-6">
            <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
              <Shield className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-display font-bold text-[var(--text-color)]">Secure Professional Assessment</h2>
              <p className="text-[var(--text-muted)] text-sm leading-relaxed">
                You are about to start a secure, proctored assessment custom-generated by AegisAI based on your specific projects and skills.
              </p>
            </div>

            <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 space-y-4">
              <div className="text-xs font-mono text-[var(--text-muted)]">CONTAINER SECURITY SPECIFICATIONS:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono text-[var(--text-color)]">
                <div className="flex items-center space-x-2">
                  <Monitor className="w-4 h-4 text-indigo-500" />
                  <span>Full-Screen Lock Recommended</span>
                </div>
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span>Focus Loss Monitoring Enabled</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Cpu className="w-4 h-4 text-green-500" />
                  <span>Tailored Skill & Project Verification</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-yellow-600" />
                  <span>Interactive Multi-format Exam</span>
                </div>
              </div>
            </div>

            <div className="border-l-2 border-yellow-400 bg-yellow-50 p-4 rounded-r-xl text-xs text-yellow-800 leading-relaxed font-mono">
              <strong>ATTENTION:</strong> Switching browser tabs, minimizing the browser, opening development inspectors, or exiting full-screen mode will immediately trigger an integrity alert and log a permanent security violation in your candidate report.
            </div>

            <button
              onClick={handleStartAssessment}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-[var(--text-color)] font-semibold text-sm py-4 px-6 rounded-xl transition-all cursor-pointer shadow"
            >
              Initialize Secure Exam Protocol
            </button>
          </div>
        ) : assessmentStatus === 'active' ? (
          // ACTIVE EXAM WORKSPACE
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Sidebar question list & proctor state */}
            <div className="lg:col-span-3 space-y-5">
              <div className="bg-[var(--card-bg-solid)] shadow-sm border border-[var(--card-border)] p-5 rounded-2xl space-y-4">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--text-muted)]">EXAM TIME:</span>
                  <span className="text-[var(--text-color)] font-bold bg-[var(--card-bg)] px-2.5 py-1 rounded border border-[var(--card-border)] flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-indigo-500" />
                    {formatTime(assessmentTimer)}
                  </span>
                </div>

                <div className="h-px bg-[var(--card-bg)]" />

                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">QUESTIONS PROGRESS</div>
                  <div className="grid grid-cols-4 gap-2">
                    {questions.map((q, idx) => {
                      const isAnswered = assessmentAnswers[q.id] !== undefined && 
                        (Array.isArray(assessmentAnswers[q.id]) ? assessmentAnswers[q.id].length > 0 : String(assessmentAnswers[q.id]).trim() !== "");
                      const isActive = currentQuestionIndex === idx;

                      return (
                        <button
                          key={q.id}
                          onClick={() => setCurrentQuestionIndex(idx)}
                          className={`h-10 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                            isActive ? 'bg-indigo-600 text-[var(--text-color)] border-indigo-600' :
                            isAnswered ? 'bg-green-50 text-green-700 border-green-200' :
                            'bg-[var(--card-bg-solid)] text-[var(--text-muted)] border-[var(--card-border)] hover:border-[var(--card-border)] hover:bg-[var(--card-bg)]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-px bg-[var(--card-bg)]" />

                {/* Secure monitoring telemetry */}
                <div className="space-y-2.5 font-mono text-[11px]">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">PROCTOR MONITORING:</div>
                  <div className="flex justify-between items-center bg-[var(--card-bg)] p-2.5 rounded border border-[var(--card-border)]">
                    <span className="text-[var(--text-muted)]">CONTAINER STATS:</span>
                    <span className="text-green-600 font-bold">● ACTIVE</span>
                  </div>
                  <div className="flex justify-between items-center bg-[var(--card-bg)] p-2.5 rounded border border-[var(--card-border)]">
                    <span className="text-[var(--text-muted)]">FOCUS VIOLATIONS:</span>
                    <span className={`font-bold ${violations.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {violations.length} LOGGED
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Submit Exam */}
              <button
                onClick={handleSubmitAssessment}
                disabled={isSubmittingAssessment}
                className={`w-full bg-indigo-600 hover:bg-indigo-700 text-[var(--text-color)] font-mono text-xs font-bold py-3.5 px-4 rounded-xl shadow transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                  isSubmittingAssessment && 'opacity-65 cursor-not-allowed'
                }`}
              >
                {isSubmittingAssessment ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Grading Assessment...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Submit Exam Portfolio</span>
                  </>
                )}
              </button>
            </div>

            {/* Active Question Canvas */}
            <div className="lg:col-span-9 bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm rounded-2xl flex flex-col h-[580px] justify-between overflow-hidden">
              {/* Header */}
              <div className="bg-[var(--card-bg)] border-b border-[var(--card-border)] px-6 py-4 flex justify-between items-center font-mono">
                <span className="text-xs text-[var(--text-muted)]">
                  QUESTION {currentQuestionIndex + 1} OF {questions.length}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  questions[currentQuestionIndex]?.difficulty === 'Easy' ? 'bg-green-100 text-green-700 border border-green-200' :
                  questions[currentQuestionIndex]?.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                  'bg-red-100 text-red-700 border border-red-200'
                }`}>
                  {questions[currentQuestionIndex]?.difficulty?.toUpperCase() || 'MEDIUM'}
                </span>
              </div>

              {/* Core Content */}
              <div className="p-8 overflow-auto flex-grow space-y-6">
                <div className="space-y-2">
                  <span className="text-xs text-indigo-600 font-mono font-medium block">TOPIC: {questions[currentQuestionIndex]?.topic || 'Technical Theory'}</span>
                  <h3 className="text-lg font-display font-bold text-[var(--text-color)] leading-relaxed">
                    {questions[currentQuestionIndex]?.question}
                  </h3>
                </div>

                <div className="pt-2">
                  {/* MCQ INPUT TYPE */}
                  {questions[currentQuestionIndex]?.type === 'mcq' && (
                    <div className="space-y-3">
                      {questions[currentQuestionIndex]?.options?.map((option: string) => {
                        const isSelected = assessmentAnswers[questions[currentQuestionIndex].id] === option;
                        return (
                          <button
                            key={option}
                            onClick={() => handleMCQSelect(questions[currentQuestionIndex].id, option)}
                            className={`w-full text-left p-4 rounded-xl border font-mono text-xs transition-all flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-50 text-indigo-900 border-indigo-300 shadow-sm'
                                : 'bg-[var(--card-bg-solid)] text-[var(--text-color)] border-[var(--card-border)] hover:bg-[var(--card-bg)] hover:border-[var(--card-border)]'
                            }`}
                          >
                            <span>{option}</span>
                            <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center ${
                              isSelected ? 'border-indigo-400 bg-indigo-500 text-[var(--text-color)]' : 'border-[var(--card-border)]'
                            }`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* MSQ INPUT TYPE */}
                  {questions[currentQuestionIndex]?.type === 'msq' && (
                    <div className="space-y-3">
                      <div className="text-[10px] font-mono text-[var(--text-muted)] mb-1">SELECT ALL VALID OPTION ANSWERS:</div>
                      {questions[currentQuestionIndex]?.options?.map((option: string) => {
                        const selections = assessmentAnswers[questions[currentQuestionIndex].id] || [];
                        const isSelected = selections.includes(option);
                        return (
                          <button
                            key={option}
                            onClick={() => handleMSQToggle(questions[currentQuestionIndex].id, option)}
                            className={`w-full text-left p-4 rounded-xl border font-mono text-xs transition-all flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-50 text-indigo-900 border-indigo-300 shadow-sm'
                                : 'bg-[var(--card-bg-solid)] text-[var(--text-color)] border-[var(--card-border)] hover:bg-[var(--card-bg)] hover:border-[var(--card-border)]'
                            }`}
                          >
                            <span>{option}</span>
                            <div className={`w-4.5 h-4.5 rounded border flex items-center justify-center ${
                              isSelected ? 'border-indigo-400 bg-indigo-500 text-[var(--text-color)]' : 'border-[var(--card-border)]'
                            }`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* ONE WORD INPUT TYPE */}
                  {questions[currentQuestionIndex]?.type === 'one-word-answer' && (
                    <div className="space-y-2">
                      <div className="text-[10px] font-mono text-[var(--text-muted)] mb-1">ENTER A SINGLE WORD:</div>
                      <input
                        type="text"
                        value={assessmentAnswers[questions[currentQuestionIndex].id] || ""}
                        onChange={(e) => handleTextAnswerChange(questions[currentQuestionIndex].id, e.target.value)}
                        className="w-full bg-[var(--card-bg-solid)] border border-[var(--card-border)] focus:border-indigo-500 rounded-xl p-5 text-sm font-sans text-[var(--text-color)] focus:outline-none shadow-sm"
                        placeholder="Type one word..."
                      />
                    </div>
                  )}

                  {/* ONE SENTENCE INPUT TYPE */}
                  {questions[currentQuestionIndex]?.type === 'one-sentence-answer' && (
                    <div className="space-y-2">
                      <div className="text-[10px] font-mono text-[var(--text-muted)] mb-1">ENTER A SINGLE SENTENCE:</div>
                      <textarea
                        value={assessmentAnswers[questions[currentQuestionIndex].id] || ""}
                        onChange={(e) => handleTextAnswerChange(questions[currentQuestionIndex].id, e.target.value)}
                        className="w-full bg-[var(--card-bg-solid)] border border-[var(--card-border)] focus:border-indigo-500 rounded-xl p-5 text-sm font-sans text-[var(--text-color)] min-h-[120px] focus:outline-none resize-none leading-relaxed shadow-sm"
                        placeholder="Type a single descriptive sentence..."
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Footer */}
              <div className="bg-[var(--card-bg)] px-6 py-4 border-t border-[var(--card-border)] flex justify-between items-center">
                <button
                  onClick={() => setCurrentQuestionIndex(i => Math.max(0, i - 1))}
                  disabled={currentQuestionIndex === 0}
                  className={`px-4 py-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] text-[var(--text-color)] rounded-lg text-xs font-mono cursor-pointer hover:text-[var(--text-color)] hover:bg-[var(--card-bg)] hover:border-[var(--card-border-hover)] transition-all shadow-sm ${
                    currentQuestionIndex === 0 && 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  PREVIOUS
                </button>

                {currentQuestionIndex < questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentQuestionIndex(i => i + 1)}
                    className="px-4 py-2 bg-indigo-600 text-[var(--text-color)] rounded-lg text-xs font-mono cursor-pointer hover:bg-indigo-700 transition-all shadow-sm"
                  >
                    NEXT QUESTION
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitAssessment}
                    disabled={isSubmittingAssessment}
                    className="px-5 py-2 bg-green-600 hover:bg-green-700 text-[var(--text-color)] rounded-lg text-xs font-mono cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    SUBMIT EXAM
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          // COMPLETED ASSESSMENT REPORT REVIEW SCREEN
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Grade summary */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm p-6 rounded-2xl space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">OFFICIAL PORTFOLIO RESULT</span>
                  <span className="bg-green-100 border border-green-200 px-2.5 py-1 text-xs font-mono font-bold text-green-700 rounded">
                    EVALUATION DONE
                  </span>
                </div>

                <div className="text-center py-6 space-y-2 bg-[var(--card-bg)] rounded-xl border border-[var(--card-border)]">
                  <div className="text-4xl font-display font-black text-[var(--text-color)]">
                    {assessmentSubmission?.score ?? "N/A"}
                  </div>
                  <div className="text-[10px] font-mono text-[var(--text-muted)]">OVERALL ASSESSMENT SCORE</div>
                </div>

                <div className="space-y-3.5 font-mono text-xs border-t border-[var(--card-border)] pt-4">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Total focus incidents:</span>
                    <span className={`font-bold ${violations.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {violations.length} logged
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Trust score index:</span>
                    <span className={`font-bold ${violations.length > 5 ? 'text-red-600' : 'text-green-600'}`}>
                      {Math.max(0, 100 - (violations.length * 8))}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Violation timeline details */}
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm p-6 rounded-2xl space-y-4">
                <div className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider">PROCTOR INCIDENT FEED:</div>
                
                {violations.length === 0 ? (
                  <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl text-xs font-mono flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>Pristine session integrity. No infractions logged.</span>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[220px] overflow-auto pr-1">
                    {violations.map((v) => (
                      <div key={v.id} className="bg-red-50 border border-red-200 p-3 rounded-lg text-[11px] font-mono text-[var(--text-color)] space-y-1">
                        <div className="flex justify-between text-red-600 font-bold">
                          <span>{v.violationType.toUpperCase()}</span>
                          <span>{new Date(v.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}</span>
                        </div>
                        <p className="text-[var(--text-muted)] leading-relaxed">{v.details}</p>
                        <div className="text-[9px] text-[var(--text-muted)] uppercase border-t border-red-200 pt-1 mt-1">CONTEXT: {v.questionContext}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Question detail list */}
            <div className="lg:col-span-8 space-y-6">
              <h3 className="font-display font-bold text-lg text-[var(--text-color)]">Graded Questionnaire Breakdown</h3>
              
              <div className="space-y-4">
                {questions.map((q, idx) => {
                  const userAnswer = assessmentAnswers[q.id];
                  const grade = assessmentSubmission?.answers?.grades?.[q.id];
                  const isCorrect = grade?.score >= 70;

                  return (
                    <div key={q.id} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] shadow-sm rounded-xl p-5 space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-mono text-indigo-600">
                          QUESTION {idx + 1} ({q.type.toUpperCase()})
                        </span>
                        
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            grade?.score >= 80 ? 'bg-green-100 text-green-700 border border-green-200' :
                            grade?.score >= 50 ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                            'bg-red-100 text-red-700 border border-red-200'
                          }`}>
                            SCORE: {grade?.score ?? 0}/100
                          </span>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-[var(--text-color)] leading-relaxed">{q.question}</p>

                      <div className="bg-[var(--card-bg)] p-4 rounded-lg space-y-2.5 font-mono text-xs">
                        <div>
                          <span className="text-[var(--text-muted)]">YOUR ANSWER:</span>
                          <p className="text-[var(--text-color)] mt-0.5 whitespace-pre-wrap">
                            {Array.isArray(userAnswer) 
                              ? `[${userAnswer.join(', ')}]` 
                              : userAnswer || "(Empty Response)"
                            }
                          </p>
                        </div>

                        <div className="border-t border-[var(--card-border)] pt-2.5">
                          <span className="text-[var(--text-muted)]">EXPECTED ANSWER:</span>
                          <p className="text-[var(--text-color)] mt-0.5 whitespace-pre-wrap">
                            {Array.isArray(q.correctAnswer) 
                              ? `[${q.correctAnswer.join(', ')}]` 
                              : String(q.correctAnswer)
                            }
                          </p>
                        </div>

                        {grade?.feedback && (
                          <div className="border-t border-[var(--card-border)] pt-2.5 text-indigo-600">
                            <span className="text-[var(--text-muted)] text-[10px]">EVALUATOR FEEDBACK:</span>
                            <p className="mt-0.5 italic text-[var(--text-color)] font-sans">{grade.feedback}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
