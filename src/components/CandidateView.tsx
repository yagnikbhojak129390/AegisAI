import React, { useState } from 'react';
import { Candidate, CandidateAnalysis, FraudFlag, GeneratedInterviewQuestions, InterviewQuestion } from '../types';
import { AlertTriangle, CheckCircle2, User, Mail, Phone, Github, Calendar, BookOpen, Layers, RefreshCw, BadgeAlert, AlertCircle, Sparkles, Code, Cpu, HelpCircle, ShieldAlert, FileText, Linkedin, Globe, ChevronDown, ChevronUp } from 'lucide-react';

interface CandidateViewProps {
  candidate: Candidate;
  analysis?: CandidateAnalysis;
  onBack: () => void;
  onReaudit: () => void;
  isReauditing: boolean;
}

export default function CandidateView({
  candidate,
  analysis,
  onBack,
  onReaudit,
  isReauditing
}: CandidateViewProps) {
  const [activeTab, setActiveTab] = useState<'audit' | 'experience' | 'projects' | 'coding' | 'questions' | 'proctor'>('audit');
  
  // UI states for redesign
  const [showAllFlags, setShowAllFlags] = useState(false);
  const [expandedFlags, setExpandedFlags] = useState<Record<string, boolean>>({});

  const toggleFlagEvidence = (flagId: string) => {
    setExpandedFlags(prev => ({ ...prev, [flagId]: !prev[flagId] }));
  };

  // Interview Questions state
  const [questions, setQuestions] = useState<GeneratedInterviewQuestions | null>(null);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState<boolean>(false);
  const [isRegeneratingQuestions, setIsRegeneratingQuestions] = useState<boolean>(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  // Secure Assessment Proctoring Report state
  const [proctorReport, setProctorReport] = useState<any | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);

  React.useEffect(() => {
    if (activeTab !== 'proctor') return;

    let isMounted = true;
    const fetchReport = async () => {
      setIsLoadingReport(true);
      setReportError(null);
      try {
        const res = await fetch(`/api/assessment/${candidate.id}/report`);
        const data = await res.json();
        if (isMounted) {
          if (data.success) {
            setProctorReport(data);
          } else {
            setReportError(data.error || "Failed to load assessment report.");
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setReportError(err.message || "Network error loading assessment report.");
        }
      } finally {
        if (isMounted) {
          setIsLoadingReport(false);
        }
      }
    };

    fetchReport();
    return () => {
      isMounted = false;
    };
  }, [candidate.id, activeTab]);

  React.useEffect(() => {
    let isMounted = true;
    const loadQuestions = async () => {
      setIsLoadingQuestions(true);
      setQuestionsError(null);
      try {
        const res = await fetch(`/api/candidates/${candidate.id}/interview-questions`);
        const data = await res.json();
        if (isMounted) {
          if (data.success) {
            setQuestions(data.interviewQuestions);
          } else {
            setQuestionsError(data.error || "Failed to load interview questions.");
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setQuestionsError(err.message || "Network error loading interview questions.");
        }
      } finally {
        if (isMounted) {
          setIsLoadingQuestions(false);
        }
      }
    };

    loadQuestions();
    return () => {
      isMounted = false;
    };
  }, [candidate.id]);

  const handleRegenerateQuestions = async () => {
    setIsRegeneratingQuestions(true);
    setQuestionsError(null);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/interview-questions/regenerate`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        setQuestions(data.interviewQuestions);
      } else {
        setQuestionsError(data.error || "Failed to regenerate interview questions.");
      }
    } catch (err: any) {
      setQuestionsError(err.message || "Network error regenerating interview questions.");
    } finally {
      setIsRegeneratingQuestions(false);
    }
  };

  const score = analysis ? analysis.trustScore.overall : 100;
  const flags = analysis ? analysis.flags : [];

  // Determine styles based on risk score
  let bannerColorClass = "bg-green-500/10 border-green-500/20 text-green-400";
  let statusBadgeClass = "text-green-400 bg-green-500/10 border-green-500/30";
  let statusText = "Verified Clean / High Integrity";

  if (score < 50) {
    bannerColorClass = "bg-red-500/10 border-red-500/20 text-red-400";
    statusBadgeClass = "text-red-400 bg-red-500/10 border-red-500/30";
    statusText = "Critical Integrity Concern";
  } else if (score < 80) {
    bannerColorClass = "bg-yellow-500/10 border-yellow-500/20 text-yellow-500";
    statusBadgeClass = "text-yellow-400 bg-yellow-500/10 border-yellow-500/30";
    statusText = "Secondary Manual Vetting Required";
  }

  return (
    <div className="space-y-8 fade-in" id={`candidate-view-${candidate.id}`}>
      {/* Back & Re-audit Header - SCIFI */}
      <div className="flex items-center justify-between border-b border-indigo-500/30 pb-4 relative">
        <div className="absolute bottom-0 left-0 w-1/3 h-px bg-gradient-to-r from-indigo-500 to-transparent" />
        <button
          onClick={onBack}
          className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 transition-all cursor-pointer flex items-center gap-2 uppercase tracking-widest bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20 hover:bg-indigo-500/20"
          id="btn-back-to-workspace"
        >
          <span className="text-lg leading-none mb-0.5">&larr;</span> Terminate Uplink
        </button>

        <button
          onClick={onReaudit}
          disabled={isReauditing}
          className="inline-flex items-center justify-center space-x-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 font-bold uppercase tracking-widest text-[10px] px-6 py-2.5 rounded-full border border-indigo-500/30 cursor-pointer disabled:opacity-30 transition-all group shadow-[0_0_15px_rgba(99,102,241,0.15)] hover:shadow-[0_0_25px_rgba(99,102,241,0.3)]"
          id="btn-trigger-reaudit"
        >
          <RefreshCw className={`w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-500 ${isReauditing ? 'animate-spin' : ''}`} />
          <span>{isReauditing ? 'Executing Code Audit...' : 'Re-Initialize Core Audit'}</span>
        </button>
      </div>

      {/* Candidate Profile Header Card - SCIFI MATRIX */}
      <div className="bg-black/40 border border-indigo-500/20 rounded-3xl p-8 relative overflow-hidden backdrop-blur-2xl shadow-[0_15px_40px_-10px_rgba(0,0,0,0.7)] group hover:border-indigo-500/40 transition-colors duration-500" id="profile-card">
        {/* Cyberpunk decorative corners */}
        <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-indigo-500/50 rounded-tl-3xl opacity-50" />
        <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-indigo-500/50 rounded-br-3xl opacity-50" />
        
        {/* Ambient background glow */}
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[40rem] h-[20rem] bg-indigo-500/10 rounded-[100%] blur-[80px] pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
          <div className="flex items-start space-x-6">
            <div className="relative w-20 h-20">
               <div className="absolute inset-0 bg-indigo-500/20 rounded-2xl blur-lg group-hover:bg-indigo-400/40 transition-colors duration-700" />
               <div className="w-full h-full rounded-2xl bg-indigo-950/80 border border-indigo-500/50 text-indigo-300 flex items-center justify-center font-display font-black text-3xl shadow-inner relative z-10">
                 {candidate.name.charAt(0)}
               </div>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-3xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-indigo-200 flex items-center gap-4">
                {candidate.name}
                <span className={`text-[10px] font-mono px-3 py-1 rounded border tracking-widest bg-black/50 ${statusBadgeClass}`}>
                  {score}% SYS_TRUST
                </span>
              </h2>
              <p className="text-indigo-300/70 text-sm font-mono tracking-widest uppercase">{candidate.title}</p>

              {/* Contact Grid */}
              <div className="flex flex-wrap gap-5 pt-3 text-[10px] uppercase tracking-widest text-indigo-200/50 font-mono">
                <span className="flex items-center gap-2 hover:text-indigo-300 transition-colors">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{candidate.email}</span>
                </span>
                {candidate.phone && (
                  <span className="flex items-center gap-2 hover:text-indigo-300 transition-colors">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{candidate.phone}</span>
                  </span>
                )}
                {candidate.githubUrl && (
                  <a
                    href={candidate.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>{candidate.githubUrl.replace("https://", "")}</span>
                  </a>
                )}
                {candidate.linkedinUrl && (
                  <a
                    href={candidate.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LINKEDIN_DATA</span>
                  </a>
                )}
                {candidate.branch && (
                  <span className="flex items-center gap-2 text-amber-400/80 font-bold">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>NODE: {candidate.branch}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="text-left md:text-right space-y-2 bg-black/50 border border-white/5 p-6 rounded-2xl backdrop-blur-md relative overflow-hidden group/status">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover/status:translate-x-full transition-transform duration-1000" />
            <span className="block text-[9px] font-mono text-indigo-400/60 uppercase tracking-[0.3em]">ANALYSIS_OUTCOME</span>
            <span className={`text-sm font-black font-display tracking-wide block ${statusText.includes('Critical') ? 'text-red-400' : statusText.includes('Secondary') ? 'text-yellow-400' : 'text-emerald-400'}`}>
              {statusText.toUpperCase()}
            </span>
            <span className="text-[10px] font-mono text-indigo-300/40 block mt-2 tracking-widest uppercase">
              DETECTED {flags.length} ANOMAL{flags.length !== 1 ? 'IES' : 'Y'}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Alert Banner - SCIFI */}
      {flags.length > 0 && (
        <div className={`border rounded-2xl p-5 flex items-start gap-4 relative overflow-hidden backdrop-blur-md ${bannerColorClass} bg-black/40`} id="fraud-risk-banner">
          <div className="absolute top-0 left-0 w-1 h-full bg-current opacity-50" />
          <BadgeAlert className="w-6 h-6 flex-shrink-0 mt-0.5 animate-pulse" />
          <div>
            <p className="font-mono font-bold text-xs uppercase tracking-widest mb-1">Warning: Cryptographic Anomalies Detected</p>
            <p className="text-[11px] font-mono opacity-80 leading-relaxed uppercase tracking-wider">
              Timeline chronologies diverge from verified node registries. Immediate manual vetting authorized.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[var(--card-border)] gap-2">
        <button
          onClick={() => setActiveTab('audit')}
          className={`py-2 px-4 text-xs font-mono border-b-2 transition-all cursor-pointer ${
            activeTab === 'audit'
              ? 'border-blue-500 text-[var(--text-color)] font-semibold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-color)]'
          }`}
        >
          Audit Report
        </button>
        <button
          onClick={() => setActiveTab('experience')}
          className={`py-2 px-4 text-xs font-mono border-b-2 transition-all cursor-pointer ${
            activeTab === 'experience'
              ? 'border-blue-500 text-[var(--text-color)] font-semibold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-color)]'
          }`}
        >
          Professional Experience
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`py-2 px-4 text-xs font-mono border-b-2 transition-all cursor-pointer ${
            activeTab === 'projects'
              ? 'border-blue-500 text-[var(--text-color)] font-semibold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-color)]'
          }`}
        >
          Project Portfolio
        </button>
        <button
          onClick={() => setActiveTab('coding')}
          className={`py-2 px-4 text-xs font-mono border-b-2 transition-all cursor-pointer ${
            activeTab === 'coding'
              ? 'border-blue-500 text-[var(--text-color)] font-semibold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-color)]'
          }`}
        >
          Coding Assessment
        </button>
        <button
          onClick={() => setActiveTab('questions')}
          className={`py-2 px-4 text-xs font-mono border-b-2 transition-all cursor-pointer flex items-center gap-1 ${
            activeTab === 'questions'
              ? 'border-blue-500 text-[var(--text-color)] font-semibold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-color)]'
          }`}
        >
          <Sparkles className="w-3 h-3 text-blue-400" />
          <span>Vetting Questions</span>
        </button>
        <button
          onClick={() => setActiveTab('proctor')}
          className={`py-2 px-4 text-xs font-mono border-b-2 transition-all cursor-pointer flex items-center gap-1 ${
            activeTab === 'proctor'
              ? 'border-blue-500 text-[var(--text-color)] font-semibold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-color)]'
          }`}
        >
          <ShieldAlert className="w-3 h-3 text-red-400" />
          <span>Assessment Proctoring</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="grid grid-cols-1 gap-6">
        {/* Tab A: Audit Report */}
        {activeTab === 'audit' && (
          <div className="space-y-6 fade-in" id="panel-audit-report">
            {/* AI Technical Screening Summary */}
            <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-6 space-y-4">
              <h3 className="font-display font-semibold text-[var(--text-color)] text-md flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>Executive AI Screening Summary</span>
              </h3>
              <p className="text-sm text-[var(--text-color)] leading-relaxed font-sans whitespace-pre-wrap">
                {analysis?.summary || "No active audit summary available."}
              </p>
            </div>

            {/* Verification Diagnostics and Confidence Scores */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: Branch & Professional Footprint */}
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-5 space-y-3">
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider block">Academic & Professional Branch</span>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <span className="font-display font-semibold text-[var(--text-color)] text-sm">
                    {candidate.branch || "Non-Technical / General"}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Engineering background used to tailor practical verification tests and assess timeline consistency.
                </p>
              </div>

              {/* Card 2: AI-Generated Content Suspicion */}
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-5 space-y-3">
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider block">AI-Generated Content Suspicion</span>
                <div className="flex items-center gap-3">
                  <div className="w-full bg-[var(--card-bg)] h-2 rounded-full overflow-hidden relative">
                    <div 
                      className={`h-full rounded-full ${
                        (candidate.aiContentSuspicionScore || 0) > 70 
                          ? 'bg-red-500' 
                          : (candidate.aiContentSuspicionScore || 0) > 40 
                            ? 'bg-yellow-500' 
                            : 'bg-green-500'
                      }`}
                      style={{ width: `${candidate.aiContentSuspicionScore || 0}%` }}
                    />
                  </div>
                  <span className={`text-xs font-mono font-bold shrink-0 ${
                    (candidate.aiContentSuspicionScore || 0) > 70 
                      ? 'text-red-400' 
                      : (candidate.aiContentSuspicionScore || 0) > 40 
                        ? 'text-yellow-400' 
                        : 'text-green-400'
                  }`}>
                    {candidate.aiContentSuspicionScore || 0}% Suspicion
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                  Stylistic evaluation of resume wording for automated, synthetic phrasing and templates. <br/>
                  <span className="text-blue-400/80">Likelihood: {candidate.aiContentSuspicionScore || 0}% (±10% Confidence Band). This is a signal for human review, not a certain verdict.</span>
                </p>
              </div>

              {/* Card 3: Parser Parsing Confidence */}
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-5 space-y-3">
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider block">Parser Confidence Index</span>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[var(--bg-color)] p-1.5 rounded border border-[var(--card-border)]">
                    <span className="block text-[8px] text-[var(--text-muted)] font-mono">EMAIL</span>
                    <span className="text-xs font-bold font-mono text-[var(--text-color)]">{candidate.confidenceScores?.email || 100}%</span>
                  </div>
                  <div className="bg-[var(--bg-color)] p-1.5 rounded border border-[var(--card-border)]">
                    <span className="block text-[8px] text-[var(--text-muted)] font-mono">EXPERIENCE</span>
                    <span className="text-xs font-bold font-mono text-[var(--text-color)]">{candidate.confidenceScores?.experience || 100}%</span>
                  </div>
                  <div className="bg-[var(--bg-color)] p-1.5 rounded border border-[var(--card-border)]">
                    <span className="block text-[8px] text-[var(--text-muted)] font-mono">SKILLS</span>
                    <span className="text-xs font-bold font-mono text-[var(--text-color)]">{candidate.confidenceScores?.skills || 100}%</span>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Reliability index of automated parsing across specific resume content blocks.
                </p>
              </div>
            </div>

            {/* Parsing Explanation Accordion / Panel */}
            {analysis?.parsingExplanation && (
              <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-4">
                <h3 className="font-display font-semibold text-[var(--text-color)] text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  <span>Explainable Audit & Evidence Analysis</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[var(--card-bg-solid)] p-4 rounded-xl space-y-1">
                    <span className="font-mono text-[var(--text-muted)] uppercase text-[9px] block">Skill Matching Verification</span>
                    <p className="text-[var(--text-color)] font-sans leading-relaxed">{analysis.parsingExplanation.skillMatchQuality}</p>
                  </div>
                  <div className="bg-[var(--card-bg-solid)] p-4 rounded-xl space-y-1">
                    <span className="font-mono text-[var(--text-muted)] uppercase text-[9px] block">Project Practical Relevance</span>
                    <p className="text-[var(--text-color)] font-sans leading-relaxed">{analysis.parsingExplanation.projectRelevance}</p>
                  </div>
                  <div className="bg-[var(--card-bg-solid)] p-4 rounded-xl space-y-1">
                    <span className="font-mono text-[var(--text-muted)] uppercase text-[9px] block">Timeline & Chronology Consistency</span>
                    <p className="text-[var(--text-color)] font-sans leading-relaxed">{analysis.parsingExplanation.timelineConsistency}</p>
                  </div>
                  <div className="bg-[var(--card-bg-solid)] p-4 rounded-xl space-y-1">
                    <span className="font-mono text-[var(--text-muted)] uppercase text-[9px] block">Evidence Strength Evaluation</span>
                    <p className="text-[var(--text-color)] font-sans leading-relaxed">{analysis.parsingExplanation.evidenceStrength}</p>
                  </div>
                </div>
                {analysis.parsingExplanation.riskLevel && (
                  <div className="bg-red-950/10 border border-red-500/10 p-4 rounded-xl space-y-1 text-xs">
                    <span className="font-mono text-red-400 uppercase text-[9px] font-bold block">Consolidated Fraud Risk Evaluation</span>
                    <p className="text-[var(--text-color)] font-sans leading-relaxed">{analysis.parsingExplanation.riskLevel}</p>
                  </div>
                )}
              </div>
            )}

            {/* List of Flags */}
            <div className="space-y-4">
              <h3 className="font-display font-semibold text-[var(--text-color)] text-md">
                Detailed Anomalies & Discrepancies ({flags.length})
              </h3>

              {flags.length === 0 ? (
                <div className="bg-green-950/10 border border-green-500/20 rounded-2xl p-8 text-center text-[var(--text-muted)] space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto" />
                  <p className="font-display font-medium text-[var(--text-color)]">No Suspicious Inconsistencies Found</p>
                  <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                    AegisAI analyzed this applicant's chronological records and confirmed perfect technological sync and historical alignment.
                  </p>
                </div>
              ) : (
                <div className="space-y-4" id="candidate-flags-list">
                  {(showAllFlags ? flags : flags.slice(0, 3)).map(flag => {
                    // Severity styled tags
                    let sevClass = "bg-red-500/10 border-red-500/30 text-red-400";
                    if (flag.severity === 'medium') {
                      sevClass = "bg-yellow-500/10 border-yellow-500/30 text-yellow-500";
                    } else if (flag.severity === 'low') {
                      sevClass = "bg-blue-500/10 border-blue-500/30 text-blue-400";
                    }

                    const isExpanded = expandedFlags[flag.id];

                    return (
                      <div 
                        key={flag.id} 
                        className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-xl p-5 relative overflow-hidden flex flex-col gap-3"
                      >
                        <div className="flex flex-col md:flex-row gap-4 items-start w-full">
                          <div className={`p-2 rounded-lg border ${sevClass} mt-0.5 flex-shrink-0`}>
                            <AlertCircle className="w-5 h-5" />
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-semibold text-[var(--text-color)] text-sm">{flag.title}</span>
                              <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${sevClass}`}>
                                {flag.severity} RISK
                              </span>
                              <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">
                                CAT: {flag.category.replace("_", " ")}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-color)] leading-relaxed font-sans">{flag.description}</p>
                          </div>
                          <button 
                            onClick={() => toggleFlagEvidence(flag.id)}
                            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-color)] flex items-center gap-1 bg-[var(--card-bg-solid)] px-3 py-1.5 rounded-lg border border-[var(--card-border)] shrink-0"
                          >
                            {isExpanded ? 'Hide Evidence' : 'Show Evidence'}
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        
                        {isExpanded && (
                          <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-lg mt-1 text-xs text-[var(--text-muted)] font-mono leading-relaxed ml-0 md:ml-12 animate-in slide-in-from-top-2 fade-in duration-200">
                            <span className="font-bold text-red-400 uppercase tracking-widest block text-[10px] mb-2">EVIDENCE AUDIT LOG</span>
                            {flag.evidence}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  
                  {flags.length > 3 && (
                    <button
                      onClick={() => setShowAllFlags(!showAllFlags)}
                      className="w-full py-3 text-sm text-[var(--text-muted)] hover:text-[var(--text-color)] bg-[var(--card-bg-solid)] hover:bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl transition-colors font-medium flex items-center justify-center gap-2"
                    >
                      {showAllFlags ? 'Show Top Flags Only' : `View All ${flags.length} Flags`}
                      {showAllFlags ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {/* Display Strengths */}
            {analysis?.strengths && analysis.strengths.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-[var(--card-border)]">
                <h3 className="font-display font-semibold text-[var(--text-color)] text-md">
                  Verified Strengths & Positive Signals
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {analysis.strengths.map((strength, idx) => (
                    <div key={idx} className="bg-green-950/10 border border-green-500/20 rounded-xl p-4 flex gap-3 items-start">
                      <Sparkles className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-[var(--text-color)] font-medium leading-snug">{strength}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab B: Experience */}
        {activeTab === 'experience' && (
          <div className="space-y-4 fade-in" id="panel-work-experience">
            {candidate.experience.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] font-mono">No work history provided.</p>
            ) : (
              <div className="relative border-l border-[var(--card-border)] pl-6 ml-3 space-y-8 py-2">
                {candidate.experience.map((exp, idx) => (
                  <div key={idx} className="relative">
                    {/* Time dot */}
                    <div className="absolute top-1.5 -left-[31px] w-2.5 h-2.5 rounded-full bg-blue-500 border-4 border-[var(--card-border)]" />
                    
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display font-bold text-[var(--text-color)] text-base">{exp.role}</h4>
                          <span className="text-sm text-[var(--text-muted)]">{exp.company}</span>
                        </div>
                        <span className="inline-flex items-center space-x-1.5 text-[11px] font-mono text-[var(--text-muted)] bg-[var(--card-bg-solid)] border border-[var(--card-border)] px-2.5 py-1 rounded-full">
                          <Calendar className="w-3 h-3 text-[var(--text-muted)]" />
                          <span>{exp.startDate} &mdash; {exp.endDate}</span>
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-color)] leading-relaxed whitespace-pre-wrap font-sans bg-[var(--bg-color)] border border-[var(--card-border)] p-4 rounded-xl">
                        {exp.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab C: Projects */}
        {activeTab === 'projects' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 fade-in" id="panel-projects-list">
            {candidate.projects.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] font-mono col-span-2">No projects portfolio cataloged.</p>
            ) : (
              candidate.projects.map((proj, idx) => (
                <div key={idx} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-5 space-y-4 relative flex flex-col justify-between">
                  <div className="space-y-2">
                    <h4 className="font-display font-bold text-[var(--text-color)] text-base flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-400" />
                      <span>{proj.name}</span>
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed font-sans">
                      {proj.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2">
                    {/* Skills tags used */}
                    {proj.skillsUsed && proj.skillsUsed.length > 0 && (
                      <div className="flex flex-wrap gap-1 items-center">
                        <Layers className="w-3 h-3 text-[var(--text-muted)] mr-1" />
                        {proj.skillsUsed.map((sk, index) => (
                          <span key={index} className="bg-[var(--bg-color)] text-[var(--text-muted)] border border-[var(--card-border)] px-2 py-0.5 rounded text-[9px] font-mono">
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}

                    {proj.githubRepoUrl && (
                      <a
                        href={proj.githubRepoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 text-[10px] text-blue-400 hover:underline font-mono"
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>Code Repo Link</span>
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab D: Coding Assessment */}
        {activeTab === 'coding' && (
          <div className="space-y-6 fade-in font-sans" id="panel-coding-assessment">
            {analysis?.codingTestResult ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left panel - metrics */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-6 rounded-2xl space-y-5">
                    <h3 className="font-display font-semibold text-[var(--text-color)] text-sm flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-blue-400" />
                      <span>Submission Integrity Analysis</span>
                    </h3>

                    <div className="space-y-4 font-mono text-xs">
                      {/* Overall score */}
                      <div className="flex justify-between py-2 border-b border-[var(--card-border)]">
                        <span className="text-[var(--text-muted)]">CORRECTNESS SCORE:</span>
                        <span className="text-green-400 font-bold">{analysis.codingTestResult.score}/100</span>
                      </div>

                      {/* Originality */}
                      <div className="flex justify-between py-2 border-b border-[var(--card-border)]">
                        <span className="text-[var(--text-muted)]">ORIGINALITY INDEX:</span>
                        <span className={`font-bold ${analysis.codingTestResult.originalityScore >= 80 ? 'text-green-400' : 'text-red-400'}`}>
                          {analysis.codingTestResult.originalityScore}%
                        </span>
                      </div>

                      {/* Similarity */}
                      <div className="flex justify-between py-2 border-b border-[var(--card-border)]">
                        <span className="text-[var(--text-muted)]">REFERENCE SIMILARITY:</span>
                        <span className="text-[var(--text-color)] font-bold">{analysis.codingTestResult.similarityWithSolution}%</span>
                      </div>

                      {/* Submitted At */}
                      <div className="flex justify-between py-2 text-[10px] text-[var(--text-muted)]">
                        <span>SUBMITTED DATE:</span>
                        <span>{new Date(analysis.codingTestResult.submittedAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Telemetry signals */}
                  <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-6 rounded-2xl space-y-4">
                    <h3 className="font-display font-semibold text-[var(--text-color)] text-xs uppercase tracking-wider font-mono">
                      Telemetry Signals
                    </h3>
                    
                    {analysis.codingTestResult.suspiciousBehavior && analysis.codingTestResult.suspiciousBehavior.length > 0 ? (
                      <div className="space-y-2.5">
                        {analysis.codingTestResult.suspiciousBehavior.map((sig, i) => (
                          <div key={i} className="flex items-start space-x-2 text-xs text-yellow-400 bg-yellow-950/20 border border-yellow-500/10 p-2.5 rounded-xl font-mono">
                            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                            <span>{sig}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2 text-xs text-green-400 bg-green-950/20 border border-green-500/10 p-2.5 rounded-xl font-mono">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        <span>No suspicious telemetry behaviors logged.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right panel - source code */}
                <div className="lg:col-span-7 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl overflow-hidden flex flex-col h-[480px]">
                  <div className="bg-[var(--card-bg-solid)] px-5 py-3 border-b border-[var(--card-border)] flex justify-between items-center font-mono text-xs">
                    <span className="text-[var(--text-color)]">SUBMITTED_CODE.JS</span>
                    <span className="text-[10px] text-[var(--text-muted)] uppercase">ReadOnly Preview</span>
                  </div>
                  <pre className="p-6 overflow-auto text-xs font-mono text-green-400 leading-relaxed flex-grow whitespace-pre">
                    <code>{analysis.codingTestResult.submittedCode}</code>
                  </pre>
                </div>
              </div>
            ) : (
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-8 text-center text-[var(--text-muted)] space-y-2">
                <AlertCircle className="w-10 h-10 text-[var(--text-muted)] mx-auto animate-pulse" />
                <p className="font-display font-medium text-[var(--text-color)]">No Submission Found</p>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                  This candidate has not completed or submitted their assigned coding assessment yet.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab E: Vetting Questions */}
        {activeTab === 'questions' && (
          <div className="space-y-6 fade-in font-sans" id="panel-vetting-questions">
            {/* Context/Explanation Header Card */}
            <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <h3 className="font-display font-semibold text-[var(--text-color)] text-base flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-blue-400" />
                  <span>Targeted AI Vetting Questions</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] max-w-2xl leading-relaxed">
                  These questions are dynamically generated by AegisAI's deep-scanning parser. They are specifically engineered to target the unique claims, skills, and projects listed on this candidate's resume, helping you detect exaggerated proficiency, template copying, or outsourced experience.
                </p>
              </div>

              <button
                onClick={handleRegenerateQuestions}
                disabled={isRegeneratingQuestions || isLoadingQuestions}
                className="inline-flex items-center space-x-1.5 bg-[var(--bg-color)] hover:bg-[var(--card-bg-solid)] text-[var(--text-color)] font-medium text-xs px-4 py-2.5 rounded-xl border border-[var(--card-border)] cursor-pointer disabled:opacity-50 transition-colors shrink-0"
                id="btn-regenerate-questions"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingQuestions ? 'animate-spin' : ''}`} />
                <span>{isRegeneratingQuestions ? 'Regenerating Questions...' : 'Regenerate Questions'}</span>
              </button>
            </div>

            {isLoadingQuestions && !isRegeneratingQuestions ? (
              <div className="py-20 text-center space-y-4">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                <p className="text-xs text-[var(--text-muted)] font-mono">Parsing resume and structuring custom interview questions...</p>
              </div>
            ) : questionsError && !questions ? (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
                <p className="text-sm text-[var(--text-color)]">Failed to generate vetting questions</p>
                <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">{questionsError}</p>
                <button
                  onClick={handleRegenerateQuestions}
                  className="bg-[var(--card-bg-solid)] hover:bg-[var(--card-bg)] border border-[var(--card-border)] px-3.5 py-1.5 rounded-xl text-xs text-[var(--text-color)]"
                >
                  Retry Generation
                </button>
              </div>
            ) : questions ? (
              <div className="space-y-8">
                {/* Skills Section */}
                {questions.skills && questions.skills.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-display font-semibold text-[var(--text-color)] text-md flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-400" />
                      <span>Skill & Technology Vetting ({questions.skills.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {questions.skills.map((q, idx) => (
                        <div key={idx} className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-5 space-y-4 relative flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="bg-blue-950/40 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider">
                                {q.topic}
                              </span>
                              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                                <span className="text-[var(--text-muted)]">DIFFICULTY:</span>
                                <span className={`font-bold ${
                                  q.difficulty === 'Hard' ? 'text-red-400' : q.difficulty === 'Medium' ? 'text-yellow-400' : 'text-green-400'
                                }`}>
                                  {q.difficulty}
                                </span>
                              </div>
                            </div>

                            <p className="text-sm text-[var(--text-color)] font-medium leading-relaxed font-sans">
                              {q.question}
                            </p>

                            <div className="bg-yellow-500/5 border border-yellow-500/10 p-3 rounded-xl space-y-1">
                              <span className="font-mono font-bold text-yellow-500 uppercase tracking-widest text-[9px] block">FRAUD DETECTION GOAL</span>
                              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed font-sans">
                                {q.fraudCheckGoal}
                              </p>
                            </div>

                            {q.followUpSuggestions && q.followUpSuggestions.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <span className="font-mono font-bold text-[var(--text-muted)] uppercase tracking-widest text-[9px] block">CRITICAL FOLLOW-UP SCENARIOS & INDICATORS</span>
                                <ul className="list-disc pl-4 space-y-1 text-[11px] text-[var(--text-muted)] leading-relaxed font-sans">
                                  {q.followUpSuggestions.map((s, i) => (
                                    <li key={i}>{s}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>

                          <div className="border-t border-[var(--card-border)] pt-3 flex items-center justify-between text-[10px] font-mono">
                            <span className="text-[var(--text-muted)]">FRAUD RELEVANCE:</span>
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-[var(--card-bg-solid)] h-1.5 rounded-full overflow-hidden border border-[var(--card-border)]">
                                <div className="bg-blue-500 h-full rounded-full" style={{ width: `${q.relevanceScore}%` }} />
                              </div>
                              <span className="text-blue-400 font-bold">{q.relevanceScore}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Projects Section */}
                {questions.projects && questions.projects.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-display font-semibold text-[var(--text-color)] text-md flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-400" />
                      <span>Project Provenance & Architecture Deep-Dives ({questions.projects.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {questions.projects.map((q, idx) => (
                        <div key={idx} className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-5 space-y-4 relative flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="bg-green-950/40 text-green-400 border border-green-500/20 px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider">
                                {q.topic}
                              </span>
                              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                                <span className="text-[var(--text-muted)]">DIFFICULTY:</span>
                                <span className={`font-bold ${
                                  q.difficulty === 'Hard' ? 'text-red-400' : q.difficulty === 'Medium' ? 'text-yellow-400' : 'text-green-400'
                                }`}>
                                  {q.difficulty}
                                </span>
                              </div>
                            </div>

                            <p className="text-sm text-[var(--text-color)] font-medium leading-relaxed font-sans">
                              {q.question}
                            </p>

                            <div className="bg-blue-500/5 border border-blue-500/10 p-3 rounded-xl space-y-1">
                              <span className="font-mono font-bold text-blue-400 uppercase tracking-widest text-[9px] block">PROVENANCE VALIDATION GOAL</span>
                              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed font-sans">
                                {q.fraudCheckGoal}
                              </p>
                            </div>

                            {q.followUpSuggestions && q.followUpSuggestions.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <span className="font-mono font-bold text-[var(--text-muted)] uppercase tracking-widest text-[9px] block">CRITICAL FOLLOW-UP SCENARIOS & INDICATORS</span>
                                <ul className="list-disc pl-4 space-y-1 text-[11px] text-[var(--text-muted)] leading-relaxed font-sans">
                                  {q.followUpSuggestions.map((s, i) => (
                                    <li key={i}>{s}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>

                          <div className="border-t border-[var(--card-border)] pt-3 flex items-center justify-between text-[10px] font-mono">
                            <span className="text-[var(--text-muted)]">PROVENANCE VERIFICATION SCORE:</span>
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-[var(--card-bg-solid)] h-1.5 rounded-full overflow-hidden border border-[var(--card-border)]">
                                <div className="bg-green-500 h-full rounded-full" style={{ width: `${q.relevanceScore}%` }} />
                              </div>
                              <span className="text-green-400 font-bold">{q.relevanceScore}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-8 text-center text-[var(--text-muted)] space-y-2">
                <HelpCircle className="w-10 h-10 text-[var(--text-muted)] mx-auto animate-pulse" />
                <p className="font-display font-medium text-[var(--text-color)]">No Vetting Questions Available</p>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                  AegisAI was unable to extract skills or projects to generate custom screening questions for this candidate.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab F: Assessment Proctoring Report */}
        {activeTab === 'proctor' && (
          <div className="space-y-6 fade-in font-sans" id="panel-proctor-assessment">
            {isLoadingReport ? (
              <div className="py-20 text-center space-y-4">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                <p className="text-xs text-[var(--text-muted)] font-mono">Retrieving secure assessment data and proctor records...</p>
              </div>
            ) : reportError ? (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
                <p className="text-sm text-[var(--text-color)] font-display font-semibold">Failed to load proctoring report</p>
                <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">{reportError}</p>
              </div>
            ) : !proctorReport || !proctorReport.questions || proctorReport.questions.length === 0 ? (
              <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-8 text-center text-[var(--text-muted)] space-y-2">
                <HelpCircle className="w-10 h-10 text-[var(--text-muted)] mx-auto animate-pulse" />
                <p className="font-display font-medium text-[var(--text-color)]">No Assessment Initiated</p>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                  This candidate has not started their comprehensive secure assessment yet. You can invite them or have them complete the test via their Candidate Portal interface.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Executive Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-sans">
                  {/* Card 1: Graded Score */}
                  <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-5 rounded-2xl space-y-2">
                    <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">ASSESSMENT SCORE</span>
                    {proctorReport.submission && proctorReport.submission.status === 'completed' ? (
                      <div className="space-y-1">
                        <div className="flex items-baseline space-x-1">
                          <span className={`text-3xl font-display font-bold ${
                            proctorReport.submission.score >= 80 ? 'text-green-400' :
                            proctorReport.submission.score >= 50 ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                            {proctorReport.submission.score}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">/100</span>
                        </div>
                        <span className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/10 px-2 py-0.5 rounded-full font-mono uppercase font-bold inline-block">
                          COMPLETED
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <span className="text-xl font-display font-bold text-[var(--text-muted)] block py-1">In Progress</span>
                        <span className="text-[10px] text-yellow-400 bg-yellow-500/10 border border-yellow-500/10 px-2 py-0.5 rounded-full font-mono uppercase font-bold inline-block">
                          PENDING SUBMISSION
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card 2: Focus Lost Count */}
                  <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-5 rounded-2xl space-y-2">
                    <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">FOCUS VIOLATIONS</span>
                    <div className="space-y-1">
                      <div className="flex items-baseline space-x-1">
                        <span className={`text-3xl font-display font-bold ${
                          proctorReport.metrics.violationCount > 3 ? 'text-red-400 animate-pulse' :
                          proctorReport.metrics.violationCount > 0 ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          {proctorReport.metrics.violationCount}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">INCIDENTS</span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono uppercase font-bold inline-block ${
                        proctorReport.metrics.violationCount > 3 ? 'text-red-400 bg-red-500/10 border border-red-500/10' :
                        proctorReport.metrics.violationCount > 0 ? 'text-yellow-400 bg-yellow-500/10 border border-yellow-500/10' :
                        'text-green-400 bg-green-500/10 border border-green-500/10'
                      }`}>
                        {proctorReport.metrics.violationCount > 3 ? 'HIGH ALARM' :
                         proctorReport.metrics.violationCount > 0 ? 'WARNING FLAG' : 'SECURE SESSION'}
                      </span>
                    </div>
                  </div>

                  {/* Card 3: Proctoring Trust Impact */}
                  <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-5 rounded-2xl space-y-2">
                    <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">PORTAL INTEGRITY INDEX</span>
                    <div className="space-y-1">
                      <div className="flex items-baseline space-x-1">
                        <span className={`text-3xl font-display font-bold ${
                          (100 - proctorReport.metrics.trustScoreImpact) >= 80 ? 'text-green-400' :
                          (100 - proctorReport.metrics.trustScoreImpact) >= 60 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {Math.max(0, 100 - proctorReport.metrics.trustScoreImpact)}%
                        </span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono uppercase font-bold inline-block ${
                        (100 - proctorReport.metrics.trustScoreImpact) >= 80 ? 'text-green-400 bg-green-500/10' :
                        (100 - proctorReport.metrics.trustScoreImpact) >= 60 ? 'text-yellow-400 bg-yellow-500/10' :
                        'text-red-400 bg-red-500/10 border border-red-500/20'
                      }`}>
                        {proctorReport.metrics.trustScoreImpact > 0 ? `-${proctorReport.metrics.trustScoreImpact}% INTEGRITY IMPACT` : 'PERFECT PROTOCOL'}
                      </span>
                    </div>
                  </div>

                  {/* Card 4: Assessment Questions Quality */}
                  <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-5 rounded-2xl space-y-2">
                    <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">PROVENANCE POOL CLASSIFIER</span>
                    <div className="space-y-1">
                      <span className="text-xl font-display font-bold text-[var(--text-color)] block py-1">
                        {proctorReport.metrics.questionQuality}
                      </span>
                      <span className="text-[10px] text-blue-400 bg-blue-500/10 border border-blue-500/10 px-2 py-0.5 rounded-full font-mono uppercase font-bold inline-block">
                        RESUME EVIDENCE TIED
                      </span>
                    </div>
                  </div>
                </div>

                {/* Focus Loss Incidents Log */}
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-semibold text-[var(--text-color)] text-sm flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-red-400" />
                      <span>Security Breach & Focus Telemetry Events</span>
                    </h3>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      BLUR, TAB SWITCH, & FULLSCREEN TELEMETRY
                    </span>
                  </div>

                  {proctorReport.violations && proctorReport.violations.length > 0 ? (
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                      {proctorReport.violations.map((v: any, index: number) => (
                        <div key={v.id || index} className="bg-red-500/5 border border-red-500/15 rounded-xl p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono font-bold text-red-400 uppercase bg-red-500/10 px-2 py-0.5 rounded text-[9px]">
                                {v.violationType === 'blur' ? 'WINDOW_BLUR' : v.violationType === 'visibilitychange' ? 'TAB_SWITCHED' : 'FULLSCREEN_EXIT'}
                              </span>
                              <span className="text-[var(--text-muted)] font-mono text-[10px]">
                                {new Date(v.timestamp).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-[var(--text-color)] font-sans leading-relaxed">{v.details}</p>
                          </div>
                          <div className="text-[10px] font-mono text-[var(--text-muted)] text-right">
                            <span className="block text-[var(--text-muted)]">CONTEXT:</span>
                            <span className="text-[var(--text-muted)] block font-medium max-w-xs truncate">{v.questionContext}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-green-500/10 border border-green-500/15 rounded-xl p-4 flex items-center space-x-3 text-green-400 text-xs font-mono">
                      <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                      <div>
                        <span className="block font-bold">ALL SECURITY CHECKS SECURE</span>
                        <p className="text-[var(--text-muted)] font-sans text-xs mt-0.5">The candidate stayed locked inside the assessment window container without switching tabs or exiting full-screen mode.</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Detailed Questions Review List */}
                <div className="space-y-4">
                  <h3 className="font-display font-semibold text-[var(--text-color)] text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-400" />
                    <span>Detailed Question Pool & Response Evaluations ({proctorReport.questions.length})</span>
                  </h3>

                  <div className="space-y-6">
                    {proctorReport.questions.map((q: any, idx: number) => {
                      const userAnswer = proctorReport.submission?.answers?.answers?.[q.id];
                      const userGrade = proctorReport.submission?.answers?.grades?.[q.id];
                      const hasSubmitted = !!proctorReport.submission;

                      return (
                        <div key={q.id || idx} className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--card-border)] pb-3">
                            <div className="flex items-center space-x-2">
                              <span className="bg-blue-950/40 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider">
                                {q.topic}
                              </span>
                              <span className="text-[10px] text-[var(--text-muted)] font-mono">
                                TYPE: {q.type.toUpperCase()}
                              </span>
                            </div>

                            <div className="flex items-center space-x-3 text-xs font-mono">
                              <div className="flex items-center gap-1">
                                <span className="text-[var(--text-muted)]">DIFFICULTY:</span>
                                <span className={`font-bold ${
                                  q.difficulty === 'Hard' ? 'text-red-400' : q.difficulty === 'Medium' ? 'text-yellow-400' : 'text-green-400'
                                }`}>
                                  {q.difficulty}
                                </span>
                              </div>
                              {hasSubmitted && userGrade && (
                                <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                  userGrade.score >= 80 ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                                  userGrade.score >= 50 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                                  'bg-red-500/10 text-red-400 border border-red-500/20'
                                } border`}>
                                  {userGrade.score}/100 POINTS
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">QUESTION</span>
                            <p className="text-[var(--text-color)] text-sm leading-relaxed font-sans">{q.question}</p>
                          </div>

                          {/* Options if MCQ/MSQ */}
                          {q.options && q.options.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              {q.options.map((opt: string, i: number) => {
                                const isSelected = Array.isArray(userAnswer) 
                                  ? userAnswer.includes(opt)
                                  : userAnswer === opt;
                                const isCorrect = Array.isArray(q.correctAnswer)
                                  ? q.correctAnswer.includes(opt)
                                  : q.correctAnswer === opt;

                                return (
                                  <div key={i} className={`p-3 rounded-xl border text-xs flex justify-between items-center ${
                                    isSelected && isCorrect ? 'bg-green-500/5 border-green-500/30 text-green-300' :
                                    isSelected && !isCorrect ? 'bg-red-500/5 border-red-500/30 text-red-300' :
                                    !isSelected && isCorrect ? 'bg-green-500/5 border-green-500/15 text-[var(--text-muted)]' :
                                    'bg-[var(--card-bg-solid)] border-[var(--card-border)] text-[var(--text-muted)]'
                                  }`}>
                                    <span>{opt}</span>
                                    {isSelected && <span className="text-[9px] font-mono uppercase tracking-wider font-bold">CHOSEN</span>}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Candidate Response Section */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            {/* Submitted Answer */}
                            <div className="space-y-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-xl flex flex-col justify-between">
                              <span className="block text-[9px] font-mono text-[var(--text-muted)] uppercase tracking-widest">CANDIDATE RESPONSE</span>
                              {hasSubmitted ? (
                                q.type === 'coding' || q.type === 'descriptive' ? (
                                  <pre className="p-3 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg text-xs font-mono text-[var(--text-color)] overflow-x-auto whitespace-pre-wrap max-h-40">
                                    <code>{userAnswer || "(No Answer Entered)"}</code>
                                  </pre>
                                ) : (
                                  <div className="text-sm text-[var(--text-color)] font-sans">
                                    {Array.isArray(userAnswer) 
                                      ? `[Selected]: ${userAnswer.join(', ')}`
                                      : userAnswer ? `[Selected]: ${userAnswer}` : "(No Answer Selected)"}
                                  </div>
                                )
                              ) : (
                                <span className="text-xs text-[var(--text-muted)] italic block py-2">Assessment is currently pending submission.</span>
                              )}
                            </div>

                            {/* Correct Reference Solution */}
                            <div className="space-y-2 bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-4 rounded-xl flex flex-col justify-between">
                              <span className="block text-[9px] font-mono text-[var(--text-muted)] uppercase tracking-widest">MODEL CORRECT SOLUTION / EXPECTED</span>
                              {q.type === 'coding' || q.type === 'descriptive' ? (
                                <pre className="p-3 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg text-xs font-mono text-green-400/90 overflow-x-auto whitespace-pre-wrap max-h-40">
                                  <code>{String(q.correctAnswer)}</code>
                                </pre>
                              ) : (
                                <div className="text-sm text-green-400 font-mono">
                                  {Array.isArray(q.correctAnswer) 
                                    ? q.correctAnswer.join(', ')
                                    : String(q.correctAnswer)}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* AI Evaluation feedback block */}
                          {hasSubmitted && userGrade && (
                            <div className="bg-blue-500/5 border border-blue-500/15 p-4 rounded-xl space-y-1.5 font-sans">
                              <span className="font-mono font-bold text-blue-400 uppercase tracking-widest text-[9px] block">AEGISAI EVALUATION & FEEDBACK</span>
                              <p className="text-xs text-[var(--text-color)] leading-relaxed">
                                {userGrade.feedback || "Semantic check completed successfully."}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
