import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Candidate, CandidateAnalysis, CodingQuestion } from '../types';
import { 
  Search, AlertTriangle, CheckCircle2, User, Filter, Trash2, 
  ArrowRight, Shield, UserCheck, Plus, Sparkles, ChevronDown, 
  ChevronUp, Award, FileText, Check, ExternalLink, Lock, X, Code, LayoutDashboard
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface DashboardViewProps {
  candidates: Candidate[];
  analyses: Record<string, CandidateAnalysis>;
  onSelectCandidate: (id: string) => void;
  onNavigateToUpload: () => void;
  onDeleteCandidate: (id: string) => void;
  onReloadData?: () => void;
}

export default function DashboardView({
  candidates,
  analyses,
  onSelectCandidate,
  onNavigateToUpload,
  onDeleteCandidate,
  onReloadData
}: DashboardViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRisk, setFilterRisk] = useState<'all' | 'high_trust' | 'medium_risk' | 'low_trust' | 'challenges'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      const ctx = gsap.context(() => {
        gsap.fromTo('.glass-card', 
          { y: 50, opacity: 0 }, 
          { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'power3.out' }
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [filterRisk, candidates]);

  // Cohort Analytics
  const [isCohortOpen, setIsCohortOpen] = useState(false);

  const cohortAnalytics = React.useMemo(() => {
    const totalCandidates = candidates.length;
    if (totalCandidates === 0) {
      return {
        totalCandidates: 0,
        averageTrustScore: 0,
        plagiarismIncidents: 0,
        timelineContradictions: 0,
        branchBreakdown: { "CSE": 0 },
        frequentContradictions: {},
        topCandidates: []
      };
    }

    let totalScore = 0;
    let plagiarismIncidents = 0;
    let timelineContradictions = 0;
    const branchBreakdown: Record<string, number> = {};
    const frequentContradictions: Record<string, number> = {};
    let topCands: any[] = [];

    candidates.forEach(c => {
      // Aggregate branch
      const branch = c.branch || "Unknown";
      branchBreakdown[branch] = (branchBreakdown[branch] || 0) + 1;

      const a = analyses[c.id];
      if (a) {
        totalScore += a.trustScore.overall;
        
        if (a.trustScore.overall < 50) plagiarismIncidents++;
        if (a.trustScore.timelineIntegrity < 60) timelineContradictions++;
        
        if (a.trustScore.overall >= 85) {
          topCands.push({ id: c.id, name: c.name, score: a.trustScore.overall });
        }

        if (a.flags && Array.isArray(a.flags)) {
          a.flags.forEach(f => {
            const category = f.category || "General";
            frequentContradictions[category] = (frequentContradictions[category] || 0) + 1;
          });
        }
      }
    });

    const averageTrustScore = (totalScore / totalCandidates).toFixed(1);
    topCands = topCands.sort((a, b) => b.score - a.score).slice(0, 5);

    return {
      totalCandidates,
      averageTrustScore,
      plagiarismIncidents,
      timelineContradictions,
      branchBreakdown,
      frequentContradictions,
      topCandidates: topCands
    };
  }, [candidates, analyses]);

  // Coding Challenges list & management
  const [questions, setQuestions] = useState<CodingQuestion[]>([]);
  const [isCreatingQuestion, setIsCreatingQuestion] = useState(false);
  const [newQuestionTitle, setNewQuestionTitle] = useState('');
  const [newQuestionDesc, setNewQuestionDesc] = useState('');
  const [newQuestionDiff, setNewQuestionDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');
  const [newQuestionTemplate, setNewQuestionTemplate] = useState('');
  const [newQuestionSolution, setNewQuestionSolution] = useState('');

  // Expandable rows state
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Fetch coding questions on load
  const loadQuestions = async () => {
    try {
      const res = await fetch('/api/coding-questions');
      const data = await res.json();
      if (data.success && data.questions) {
        setQuestions(data.questions);
      }
    } catch (err) {
      console.error('Failed to load coding questions:', err);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const toggleRow = (candId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [candId]: !prev[candId]
    }));
  };

  const handleAssignQuestion = async (candId: string, qId: string) => {
    if (!qId) return;
    try {
      const res = await fetch(`/api/candidates/${candId}/assign-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: qId })
      });
      const data = await res.json();
      if (data.success) {
        if (onReloadData) onReloadData();
      } else {
        alert('Failed to assign coding test');
      }
    } catch (err) {
      console.error('Error assigning coding question:', err);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionTitle || !newQuestionDesc) return;

    try {
      const res = await fetch('/api/coding-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newQuestionTitle,
          description: newQuestionDesc,
          difficulty: newQuestionDiff,
          templateCode: newQuestionTemplate || `function solution() {\n  // Write your code here\n}`,
          sampleSolution: newQuestionSolution || `function solution() {\n  // Write your code here\n}`
        })
      });

      const data = await res.json();
      if (data.success) {
        loadQuestions();
        setIsCreatingQuestion(false);
        // Reset form
        setNewQuestionTitle('');
        setNewQuestionDesc('');
        setNewQuestionDiff('Easy');
        setNewQuestionTemplate('');
        setNewQuestionSolution('');
      } else {
        alert('Failed to create coding question');
      }
    } catch (err) {
      console.error('Error creating question:', err);
    }
  };

  // Search & Filter Logic
  const filteredCandidates = candidates.filter(candidate => {
    const matchesSearch = 
      candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (candidate.skills && candidate.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase())));

    const analysis = analyses[candidate.id];
    const score = analysis ? analysis.trustScore.overall : 100;

    let matchesFilter = true;
    if (filterRisk === 'high_trust') matchesFilter = score >= 80;
    else if (filterRisk === 'medium_risk') matchesFilter = score >= 50 && score < 80;
    else if (filterRisk === 'low_trust') matchesFilter = score < 50;
    else if (filterRisk === 'challenges') matchesFilter = false; // separate tab view

    return matchesSearch && matchesFilter;
  });

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterRisk]);

  const totalFilteredCount = filteredCandidates.length;
  const totalPages = Math.ceil(totalFilteredCount / pageSize) || 1;
  const paginatedCandidates = filteredCandidates.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Calculate statistics
  const totalCount = candidates.length;
  const lowTrustCount = Object.values(analyses).filter(a => a.trustScore.overall < 50).length;
  const highTrustCount = Object.values(analyses).filter(a => a.trustScore.overall >= 80).length;
  const mediumTrustCount = Object.values(analyses).filter(a => a.trustScore.overall >= 50 && a.trustScore.overall < 80).length;

  const mockChartData = [
    { name: '0-20', count: filteredCandidates.filter(c => (analyses[c.id]?.trustScore.overall || 0) <= 20).length },
    { name: '21-40', count: filteredCandidates.filter(c => { const s = analyses[c.id]?.trustScore.overall || 0; return s > 20 && s <= 40; }).length },
    { name: '41-60', count: filteredCandidates.filter(c => { const s = analyses[c.id]?.trustScore.overall || 0; return s > 40 && s <= 60; }).length },
    { name: '61-80', count: filteredCandidates.filter(c => { const s = analyses[c.id]?.trustScore.overall || 0; return s > 60 && s <= 80; }).length },
    { name: '81-100', count: filteredCandidates.filter(c => (analyses[c.id]?.trustScore.overall || 0) > 80).length },
  ];

  return (
    <div ref={containerRef} className="min-h-full fade-in" id="dashboard-container">

      {/* Full-width Page Header */}
      <div className="px-10 py-8 border-b flex flex-col md:flex-row md:items-end md:justify-between gap-4" style={{ borderColor: 'var(--card-border)' }} id="dashboard-header">
        <div className="flex items-center gap-5">
          <div style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }} className="p-3.5 rounded-2xl shadow-lg">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] opacity-40 mb-2" style={{ color: 'var(--text-color)' }}>// Recruiter Platform</p>
            <h1 className="font-display text-5xl font-bold uppercase tracking-tighter leading-none" style={{ color: 'var(--text-color)' }}>
              Workspace
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setFilterRisk('challenges')}
            style={{
              backgroundColor: filterRisk === 'challenges' ? 'var(--text-color)' : 'transparent',
              color: filterRisk === 'challenges' ? 'var(--bg-color)' : 'var(--text-color)',
              border: '1px solid var(--card-border)',
              opacity: filterRisk === 'challenges' ? 1 : 0.7,
            }}
            className="inline-flex items-center justify-center gap-2 font-mono text-sm px-5 py-3 rounded-xl transition-all cursor-pointer hover:opacity-100"
            id="btn-manage-challenges"
          >
            <Code className="w-4 h-4" />
            <span>Question Bank</span>
          </button>

          <button
            onClick={onNavigateToUpload}
            style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }}
            className="inline-flex items-center justify-center gap-2 font-mono text-sm px-5 py-3 rounded-xl cursor-pointer transition-all hover:opacity-90 hover:scale-105 hover:shadow-lg"
            id="btn-add-candidate"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Resume</span>
          </button>
        </div>
      </div>

      {/* Body Content */}
      <div className="px-10 py-8 space-y-8">

      {/* KPI Stat Cards (Only show if not in challenges tab) */}
      {filterRisk !== 'challenges' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="dashboard-stats-grid">
          {/* Total Candidates */}
          <div className="glass-card p-5 rounded-2xl relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest block mb-1 opacity-50" style={{ color: 'var(--text-color)' }}>TOTAL PIPELINE</span>
                <span className="text-3xl font-display font-bold" style={{ color: 'var(--text-color)' }}>{totalCount}</span>
              </div>
              <div className="p-2.5 rounded-xl" style={{ backgroundColor: 'var(--card-border)' }}>
                <User className="w-5 h-5" style={{ color: 'var(--text-color)' }} />
              </div>
            </div>
            <span className="block text-[11px] mt-3 font-mono opacity-50" style={{ color: 'var(--text-color)' }}>Verified applicants cataloged</span>
          </div>

          {/* High Trust */}
          <div className="glass-card p-5 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-full blur-2xl" />
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest block mb-1 opacity-50" style={{ color: 'var(--text-color)' }}>VERIFIED</span>
                <span className="text-3xl font-display font-bold text-green-400">{highTrustCount}</span>
              </div>
              <div className="p-2.5 bg-green-500/10 text-green-400 rounded-xl border border-green-500/20">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>
            <span className="block text-[11px] text-green-500/80 mt-3 font-mono" style={{ color: 'var(--text-color)' }}>Trust Score &ge; 80% • Verified</span>
          </div>

          <div className="glass-card p-5 rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest block mb-1 opacity-50" style={{ color: 'var(--text-color)' }}>HIGH / LOW RISK</span>
                <span className="text-3xl font-display font-bold text-red-500">{lowTrustCount}</span>
              </div>
              <div className="p-2.5 bg-red-500/10 text-red-500 rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
            <span className="block text-[11px] text-red-500/80 mt-3 font-mono">Critical timeline / identity gaps</span>
          </div>

          <div className="glass-card p-5 rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest block mb-1 opacity-50" style={{ color: 'var(--text-color)' }}>NEEDS REVIEW</span>
                <span className="text-3xl font-display font-bold text-yellow-500">{mediumTrustCount}</span>
              </div>
              <div className="p-2.5 bg-yellow-500/10 text-yellow-500 rounded-xl">
                <Filter className="w-5 h-5" />
              </div>
            </div>
            <span className="block text-[11px] text-yellow-500/80 mt-3 font-mono">Needs secondary interview vetting</span>
          </div>
        </div>
      )}

      {filterRisk !== 'challenges' && filteredCandidates.length > 0 && (
        <div
          className="glass-card rounded-2xl p-5"
          style={{ height: '220px' }}
        >
          <h3 className="text-xs font-mono uppercase tracking-widest mb-4 opacity-50" style={{ color: 'var(--text-color)' }}>Pipeline Integrity Distribution</h3>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mockChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="currentColor" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="currentColor" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.1)" vertical={false} />
              <XAxis dataKey="name" stroke="rgba(128,128,128,0.4)" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="rgba(128,128,128,0.4)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', borderRadius: '12px', fontSize: '12px', color: 'var(--text-color)' }}
              />
              <Area type="monotone" dataKey="count" stroke="var(--text-color)" strokeWidth={1.5} strokeOpacity={0.8} fillOpacity={1} fill="url(#colorCount)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Campus Placement Cohort Analytics Collapsible Panel */}
      {filterRisk !== 'challenges' && cohortAnalytics && (
        <div className="glass-card rounded-2xl overflow-hidden transition-all duration-300">
          <button
            onClick={() => setIsCohortOpen(!isCohortOpen)}
            className="w-full flex items-center justify-between p-5 text-left cursor-pointer transition-colors hover:bg-[var(--accent-soft)]"
          >
            <div className="flex items-center gap-2.5">
              <Award className="w-4.5 h-4.5" style={{ color: 'var(--accent-color)' }} />
              <div>
                <h3 className="text-sm font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--text-color)' }}>Campus Placement Drive: Cohort Analytics</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Aggregate recruitment health, branch distribution, plagiarism benchmarks, and critical flags.</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="badge badge-accent">Drive Metrics</span>
              {isCohortOpen ? <ChevronUp className="w-4 h-4" style={{ color: 'var(--text-muted)' }} /> : <ChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
            </div>
          </button>

          {isCohortOpen && (
            <div className="p-5 border-t space-y-6" style={{ borderColor: 'var(--card-border)' }}>
              
              {/* Stat sub-grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl text-center border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
                  <span className="text-[10px] font-mono block mb-1" style={{ color: 'var(--text-muted)' }}>TOTAL VETTED</span>
                  <span className="text-xl font-display font-bold" style={{ color: 'var(--text-color)' }}>{cohortAnalytics.totalCandidates}</span>
                </div>
                <div className="p-4 rounded-xl text-center border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
                  <span className="text-[10px] font-mono block mb-1" style={{ color: 'var(--text-muted)' }}>AVG TRUST SCORE</span>
                  <span className="text-xl font-display font-bold" style={{ color: 'var(--accent-color)' }}>{cohortAnalytics.averageTrustScore}%</span>
                </div>
                <div className="p-4 rounded-xl text-center border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
                  <span className="text-[10px] font-mono block mb-1" style={{ color: 'var(--text-muted)' }}>PLAGIARISM WARNINGS</span>
                  <span className="text-xl font-display font-bold" style={{ color: 'var(--danger-color)' }}>{cohortAnalytics.plagiarismIncidents}</span>
                </div>
                <div className="p-4 rounded-xl text-center border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
                  <span className="text-[10px] font-mono block mb-1" style={{ color: 'var(--text-muted)' }}>CRITICAL GAPS</span>
                  <span className="text-xl font-display font-bold" style={{ color: 'var(--warning-color)' }}>{cohortAnalytics.timelineContradictions}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                {/* Branch Breakdown */}
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-xl p-4">
                  <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block mb-3">APPLICANTS BY STREAM:</span>
                  <div className="space-y-2.5">
                    {Object.entries(cohortAnalytics.branchBreakdown).map(([branch, count]: any) => (
                      <div key={branch} className="flex justify-between items-center text-xs font-mono">
                        <span className="text-[var(--text-muted)]">{branch}</span>
                        <span className="text-[var(--text-color)] font-bold bg-[var(--card-bg-solid)] border border-[var(--card-border)] px-2 py-0.5 rounded">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Common Contradictions */}
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-xl p-4">
                  <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block mb-3">MOST FREQUENT CONTRADICTIONS:</span>
                  <div className="space-y-2.5">
                    {Object.entries(cohortAnalytics.frequentContradictions).map(([field, count]: any) => (
                      <div key={field} className="flex justify-between items-center text-xs font-mono">
                        <span className="text-[var(--text-muted)] truncate max-w-[150px]" title={field}>{field}</span>
                        <span className="text-red-400 font-bold bg-red-500/5 border border-red-500/10 px-2 py-0.5 rounded">{count} flagged</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Performers */}
                <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-xl p-4">
                  <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block mb-3">ELITE PERFORMERS (TRUST &ge; 85%):</span>
                  <div className="space-y-2">
                    {cohortAnalytics.topCandidates.map((c: any) => (
                      <div key={c.id} className="flex justify-between items-center text-xs">
                        <span className="text-[var(--text-color)] font-medium truncate max-w-[150px]">{c.name}</span>
                        <span className="text-green-400 font-mono font-bold bg-green-500/5 border border-green-500/10 px-2 py-0.5 rounded">{c.score}% score</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      )}

      {/* Conditional Rendering based on selected tab */}
      {filterRisk === 'challenges' ? (
        // Coding Challenges Bank Workspace
        <div className="bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-6 space-y-6 fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-display font-bold text-[var(--text-color)]">Coding Question Library</h2>
              <p className="text-xs text-[var(--text-muted)] font-sans">Manage technical assessments, sample answers, and code templates.</p>
            </div>
            
            <button
              onClick={() => setIsCreatingQuestion(!isCreatingQuestion)}
              className="px-4 py-2 bg-blue-600/10 text-blue-400 border border-blue-500/30 hover:bg-blue-600/20 transition-all text-xs font-mono font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              {isCreatingQuestion ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isCreatingQuestion ? "Cancel" : "Create New Challenge"}</span>
            </button>
          </div>

          {isCreatingQuestion && (
            <form onSubmit={handleCreateQuestion} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-5 rounded-xl space-y-4 fade-in">
              <h3 className="text-sm font-mono font-bold text-[var(--text-color)] uppercase tracking-wider">New Challenge Parameters</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-[var(--text-muted)]">CHALLENGE TITLE:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FizzBuzz or Binary Tree Max Depth"
                    value={newQuestionTitle}
                    onChange={(e) => setNewQuestionTitle(e.target.value)}
                    className="w-full bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg px-3 py-2 text-sm text-[var(--text-color)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-[var(--text-muted)]">DIFFICULTY LEVEL:</label>
                  <select
                    value={newQuestionDiff}
                    onChange={(e: any) => setNewQuestionDiff(e.target.value)}
                    className="w-full bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg px-3 py-2 text-sm text-[var(--text-color)] focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-[var(--text-muted)]">DESCRIPTION & CONSTRAINTS:</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Detail the question specifications, inputs, outputs, and examples..."
                  value={newQuestionDesc}
                  onChange={(e) => setNewQuestionDesc(e.target.value)}
                  className="w-full bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg p-3 text-xs text-[var(--text-color)] focus:outline-none focus:border-blue-500 font-sans leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-[var(--text-muted)]">BOILERPLATE TEMPLATE CODE:</label>
                  <textarea
                    rows={6}
                    placeholder="function solution(args) {\n  // write code here\n}"
                    value={newQuestionTemplate}
                    onChange={(e) => setNewQuestionTemplate(e.target.value)}
                    className="w-full bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg p-3 text-xs text-green-400 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-[var(--text-muted)]">REFERENCE SOLUTION (FOR SIMILARITY TESTS):</label>
                  <textarea
                    rows={6}
                    placeholder="function solution(args) {\n  return correct_val;\n}"
                    value={newQuestionSolution}
                    onChange={(e) => setNewQuestionSolution(e.target.value)}
                    className="w-full bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg p-3 text-xs text-blue-400 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-[var(--text-color)] font-medium text-xs rounded-lg shadow-lg cursor-pointer transition-all"
                >
                  Create and Save Challenge
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {questions.map(q => (
              <div key={q.id} className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-xl p-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-display font-semibold text-[var(--text-color)]">{q.title}</h4>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                      q.difficulty === 'Easy' ? 'bg-green-500/10 text-green-400' :
                      q.difficulty === 'Medium' ? 'bg-yellow-500/10 text-yellow-500' :
                      'bg-red-500/10 text-red-400'
                    }`}>
                      {q.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] line-clamp-4 font-sans leading-relaxed">{q.description}</p>
                </div>

                <div className="pt-3 border-t border-[var(--card-border)] flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                  <span>ID: {q.id}</span>
                  <span className="text-blue-400 cursor-help" title={q.sampleSolution ? "Solution registered" : "No solution code"}>
                    {q.sampleSolution ? "• REFERENCE REGISTERED" : "• NO SOLUTION"}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="flex justify-start">
            <button
              onClick={() => setFilterRisk('all')}
              className="text-xs text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1 cursor-pointer"
            >
              &larr; Return to Candidate Dashboard
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-6 space-y-6" id="dashboard-search-panel">
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
            {/* Search bar */}
            <div className="relative flex-grow max-w-lg">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" style={{ color: 'var(--text-color)' }} />
              <input
                type="text"
                placeholder="Search by candidate name, role, or skill..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)', color: 'var(--text-color)' }}
                className="w-full rounded-xl pl-11 pr-4 py-2.5 text-sm font-mono focus:outline-none transition-colors"
              />
            </div>

            <div className="flex flex-wrap gap-2" id="risk-filters">
              {[
                { key: 'all', label: `All Applicants (${totalCount})`, activeStyle: { backgroundColor: 'var(--text-color)', color: 'var(--bg-color)' } },
                { key: 'high_trust', label: `Verified (${highTrustCount})`, activeStyle: { backgroundColor: 'rgba(16,185,129,0.15)', color: '#10b981', borderColor: 'rgba(16,185,129,0.4)' } },
                { key: 'medium_risk', label: `Needs Review (${mediumTrustCount})`, activeStyle: { backgroundColor: 'rgba(234,179,8,0.15)', color: '#eab308', borderColor: 'rgba(234,179,8,0.4)' } },
                { key: 'low_trust', label: `High Risk (${lowTrustCount})`, activeStyle: { backgroundColor: 'rgba(239,68,68,0.15)', color: '#ef4444', borderColor: 'rgba(239,68,68,0.4)' } },
              ].map(({ key, label, activeStyle }) => (
                <button
                  key={key}
                  onClick={() => setFilterRisk(key as any)}
                  className="px-4 py-2 text-xs font-mono rounded-xl border transition-all cursor-pointer"
                  style={filterRisk === key
                    ? activeStyle
                    : { backgroundColor: 'transparent', color: 'var(--text-color)', borderColor: 'var(--card-border)', opacity: 0.7 }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredCandidates.length === 0 ? (
            <div className="py-16 text-center border-t space-y-3" style={{ borderColor: 'var(--card-border)' }} id="empty-search-state">
              <Shield className="w-10 h-10 mx-auto opacity-30" style={{ color: 'var(--text-color)' }} />
              <p className="font-display font-medium text-lg" style={{ color: 'var(--text-color)' }}>No candidates found</p>
              <p className="text-sm opacity-50 max-w-md mx-auto" style={{ color: 'var(--text-color)' }}>
                Try adjusting your search query, selecting another risk filter, or uploading a new applicant profile.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto" id="dashboard-table-wrapper">
              <table className="w-full text-left border-collapse" id="dashboard-table">
                <thead>
                  <tr className="border-b text-xs font-mono uppercase tracking-wider opacity-50" style={{ borderColor: 'var(--card-border)', color: 'var(--text-color)' }}>
                    <th className="py-4 px-4 font-normal">Candidate Name</th>
                    <th className="py-4 px-4 font-normal">Verifications</th>
                    <th className="py-4 px-4 font-normal">Coding Test Status</th>
                    <th className="py-4 px-4 font-normal text-center">Audit Verdict</th>
                    <th className="py-4 px-4 font-normal text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--card-border)' }}>
                  {paginatedCandidates.map(cand => {
                    const analysis = analyses[cand.id];
                    const isExpanded = !!expandedRows[cand.id];
                    
                    // Final label resolving
                    let labelText = "Verified";
                    let badgeColor = "text-green-400 bg-green-500/10 border-green-500/30";
                    let score = 100;
                    
                    if (analysis) {
                      score = analysis.trustScore.overall;
                      if (analysis.finalDecision) {
                        labelText = analysis.finalDecision;
                      } else {
                        if (score >= 80) labelText = 'Verified';
                        else if (score >= 65) labelText = 'Needs Review';
                        else if (score >= 50) labelText = 'Medium Risk';
                        else if (score >= 30) labelText = 'Low Risk';
                        else labelText = 'High Risk';
                      }
                    }

                    if (labelText === 'Verified') {
                      badgeColor = "text-green-400 bg-green-500/10 border-green-500/30";
                    } else if (labelText === 'Needs Review') {
                      badgeColor = "text-yellow-400 bg-yellow-500/10 border-yellow-500/30";
                    } else if (labelText === 'Medium Risk' || labelText === 'Low Risk') {
                      badgeColor = "text-orange-400 bg-orange-500/10 border-orange-500/30";
                    } else if (labelText === 'High Risk') {
                      badgeColor = "text-red-400 bg-red-500/10 border-red-500/30";
                    }

                    // Top 3 strengths computed/extracted
                    const strengthsToDisplay = analysis?.strengths?.slice(0, 3) || [
                      "Chronological timeline integrity",
                      "Substantial technical career length",
                      "Consistent project descriptions"
                    ];

                    // Top 3 flags
                    const topFlags = analysis?.flags?.slice(0, 3) || [];

                    // Coding test evaluation short string
                    let codingTextStatus = "Not Assigned";
                    let codingColor = "text-[var(--text-muted)]";
                    
                    if (analysis?.codingTestResult) {
                      codingTextStatus = `Score: ${analysis.codingTestResult.score}/100`;
                      codingColor = "text-green-400 bg-green-500/5 px-2 py-0.5 rounded border border-green-500/15";
                      if (analysis.codingTestResult.originalityScore < 60) {
                        codingTextStatus = `Plagiarism Warn (${analysis.codingTestResult.score})`;
                        codingColor = "text-red-400 bg-red-500/5 px-2 py-0.5 rounded border border-red-500/15 animate-pulse font-bold";
                      }
                    } else if (cand.assignedQuestionId) {
                      const qName = questions.find(q => q.id === cand.assignedQuestionId)?.title || "Assigned";
                      codingTextStatus = `Assigned (${qName})`;
                      codingColor = "text-blue-400 bg-blue-500/5 px-2 py-0.5 rounded border border-blue-500/15";
                    }

                    return (
                      <React.Fragment key={cand.id}>
                        <tr 
                          className={`hover:bg-[var(--card-bg-solid)] group transition-colors cursor-pointer ${
                            isExpanded ? 'bg-[var(--card-bg-solid)]' : ''
                          }`}
                          id={`row-${cand.id}`}
                          onClick={() => toggleRow(cand.id)}
                        >
                          {/* Name & Title */}
                          <td className="py-4.5 px-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8.5 h-8.5 rounded-full bg-[var(--card-bg-solid)] border border-[var(--card-border)] flex items-center justify-center text-[var(--text-color)] font-medium font-display text-xs">
                                {cand.name.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center space-x-1.5">
                                  <span className="text-sm font-semibold text-[var(--text-color)] group-hover:text-blue-400 transition-colors">
                                    {cand.name}
                                  </span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-all" />
                                  )}
                                </div>
                                <span className="text-xs text-[var(--text-muted)] font-sans block mt-0.5">{cand.title}</span>
                              </div>
                            </div>
                          </td>

                          {/* Primary Verification Signals */}
                          <td className="py-4.5 px-4">
                            <div className="flex items-center space-x-2">
                              {topFlags.length === 0 ? (
                                <span className="inline-flex items-center gap-1 text-[11px] text-green-400 font-mono">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Timeline OK
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] text-red-400 font-mono">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  {topFlags.length} Fraud Risk{topFlags.length > 1 ? 's' : ''}
                                </span>
                              )}
                              
                              {cand.githubUrl && (
                                <span className="text-[10px] text-[var(--text-muted)] font-mono uppercase bg-[var(--card-bg-solid)] px-1.5 py-0.5 border border-[var(--card-border)] rounded">
                                  GitHub
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Coding Test Status */}
                          <td className="py-4.5 px-4 font-mono text-xs">
                            <span className={codingColor}>{codingTextStatus}</span>
                          </td>

                          {/* Overall Verdict Badge */}
                          <td className="py-4.5 px-4 text-center">
                            <div className="inline-flex flex-col items-center">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border tracking-wider uppercase ${badgeColor}`}>
                                {labelText} ({score}%)
                              </span>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-4.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => onSelectCandidate(cand.id)}
                                className="p-1.5 bg-[var(--card-bg-solid)] border border-[var(--card-border)] text-[var(--text-color)] rounded-lg hover:text-blue-400 hover:border-blue-500/40 transition-all cursor-pointer"
                                title="Inspect Detailed Audits"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); onDeleteCandidate(cand.id); }}
                                className="p-1.5 bg-[var(--card-bg-solid)] border border-[var(--card-border)] text-[var(--text-muted)] rounded-lg hover:text-red-400 hover:border-red-500/40 transition-all cursor-pointer"
                                title="Delete Record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expandable Scannable Section */}
                        {isExpanded && (
                          <tr className="bg-[var(--bg-color)]" id={`expanded-${cand.id}`}>
                            <td colSpan={5} className="py-6 px-8 border-l border-r border-blue-500/20">
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 text-[var(--text-color)]">
                                {/* Left Column: Verdict summary & Strengths */}
                                <div className="md:col-span-7 space-y-5">
                                  {/* Scannable Brief Verdict */}
                                  <div className="space-y-1.5">
                                    <h4 className="text-xs font-mono font-semibold text-[var(--text-muted)] uppercase tracking-widest flex items-center gap-1">
                                      <Award className="w-3.5 h-3.5 text-blue-500" />
                                      Brief Audited Verdict
                                    </h4>
                                    <p className="text-sm text-[var(--text-color)] font-sans leading-relaxed font-light">
                                      {analysis?.summary || "Audit in progress. Run a fresh re-audit if results aren't shown."}
                                    </p>
                                  </div>

                                  {/* Top 3 Verified Strengths */}
                                  <div className="space-y-2">
                                    <h4 className="text-xs font-mono font-semibold text-[var(--text-muted)] uppercase tracking-widest">
                                      Verified Strengths (Max 3)
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      {strengthsToDisplay.map((st, idx) => (
                                        <div key={idx} className="bg-green-500/5 border border-green-500/10 p-2.5 rounded-xl flex items-start gap-1.5 text-xs text-green-400 font-mono">
                                          <Check className="w-3.5 h-3.5 flex-shrink-0 text-green-500 mt-0.5" />
                                          <span>{st}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Top 3 Suspicious Flags */}
                                  {topFlags.length > 0 && (
                                    <div className="space-y-2">
                                      <h4 className="text-xs font-mono font-semibold text-[var(--text-muted)] uppercase tracking-widest">
                                        Suspicious Signals Identified (Max 3)
                                      </h4>
                                      <div className="space-y-2">
                                        {topFlags.map((flag, idx) => (
                                          <div key={idx} className="bg-red-500/5 border border-red-500/10 p-3 rounded-xl flex items-start gap-2.5 text-xs text-red-400 font-mono">
                                            <AlertTriangle className="w-4 h-4 flex-shrink-0 text-red-500 mt-0.5" />
                                            <div>
                                              <span className="font-bold block">{flag.title}</span>
                                              <p className="text-red-300/80 text-[11px] mt-1 font-sans leading-relaxed">{flag.description}</p>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Right Column: Coding Test Management */}
                                <div className="md:col-span-5 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-5 space-y-4">
                                  <div className="flex items-center space-x-2 pb-3 border-b border-[var(--card-border)]">
                                    <Code className="w-4 h-4 text-blue-400" />
                                    <span className="text-xs font-mono text-[var(--text-color)] uppercase tracking-wider font-semibold">Integrity Coding Sandbox</span>
                                  </div>

                                  {analysis?.codingTestResult ? (
                                    // Display Submission Details
                                    <div className="space-y-3.5">
                                      <div className="flex justify-between text-xs font-mono">
                                        <span className="text-[var(--text-muted)]">CORRECTNESS SCORE:</span>
                                        <span className="text-[var(--text-color)] font-bold">{analysis.codingTestResult.score}/100</span>
                                      </div>
                                      
                                      <div className="flex justify-between text-xs font-mono">
                                        <span className="text-[var(--text-muted)]">ORIGINALITY INDEX:</span>
                                        <span className={`font-bold ${analysis.codingTestResult.originalityScore >= 80 ? 'text-green-400' : 'text-red-400'}`}>
                                          {analysis.codingTestResult.originalityScore}%
                                        </span>
                                      </div>

                                      <div className="flex justify-between text-xs font-mono">
                                        <span className="text-[var(--text-muted)]">TEMPLATE CONGRUENCE:</span>
                                        <span className="text-[var(--text-color)] font-bold">{analysis.codingTestResult.similarityWithSolution}%</span>
                                      </div>

                                      {analysis.codingTestResult.suspiciousBehavior && analysis.codingTestResult.suspiciousBehavior.length > 0 && (
                                        <div className="bg-yellow-500/5 border border-yellow-500/10 p-3 rounded-xl space-y-1">
                                          <span className="block text-[10px] font-mono font-bold text-yellow-400 uppercase tracking-wider flex items-center gap-1">
                                            <AlertTriangle className="w-3 h-3" /> Telemetry Warnings
                                          </span>
                                          <ul className="list-disc pl-3 text-[10px] text-yellow-300 font-mono space-y-1 leading-relaxed">
                                            {analysis.codingTestResult.suspiciousBehavior.slice(0, 2).map((b, i) => (
                                              <li key={i}>{b}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}

                                      <div className="pt-2">
                                        <button
                                          onClick={() => {
                                            // Toggle subView of the application to show detailed code
                                            onSelectCandidate(cand.id);
                                          }}
                                          className="w-full text-center py-2 bg-[var(--card-bg-solid)] hover:bg-[var(--card-bg)] text-[var(--text-color)] hover:text-[var(--text-color)] border border-[var(--card-border)] rounded-lg text-xs font-mono cursor-pointer transition-colors"
                                        >
                                          Review Source Code submission &rarr;
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    // Let Recruiter Assign Coding Test
                                    <div className="space-y-4 text-xs font-mono">
                                      <div className="text-[var(--text-muted)] flex items-center gap-1">
                                        <Lock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                        <span>No test code submission received yet.</span>
                                      </div>

                                      <div className="space-y-2">
                                        <span className="text-[var(--text-muted)] text-[10px]">ASSIGN CHALLENGE FROM REPOSITORY:</span>
                                        <select
                                          value={cand.assignedQuestionId || ''}
                                          onChange={(e) => handleAssignQuestion(cand.id, e.target.value)}
                                          className="w-full bg-[var(--bg-color)] border border-[var(--card-border)] rounded-lg p-2 text-xs text-[var(--text-color)] focus:outline-none focus:border-blue-500 cursor-pointer"
                                        >
                                          <option value="">-- Choose Coding Challenge --</option>
                                          {questions.map(q => (
                                            <option key={q.id} value={q.id}>
                                              {q.title} ({q.difficulty})
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      <p className="text-[10px] text-[var(--text-muted)] font-sans leading-relaxed">
                                        Assigning a challenge allows candidates to access it, write their solution in the Candidate Coding Arena sandbox, and updates the Recruiters Trust report.
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Accordion link to Detailed Profile analysis view */}
                              <div className="mt-5 pt-4 border-t border-[var(--card-border)] flex items-center justify-between">
                                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">
                                  ID: {cand.id} • Registered: {new Date(cand.createdAt).toLocaleDateString()}
                                </span>
                                
                                <button
                                  onClick={() => onSelectCandidate(cand.id)}
                                  className="text-xs text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span>Launch full evidentiary audit dashboard</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>

              {/* Elegant Pagination Control Footer */}
              <div className="border-t border-[var(--card-border)] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 font-mono text-xs text-[var(--text-muted)] bg-[var(--bg-color)]">
                <div className="flex items-center gap-2">
                  <span>Showing</span>
                  <span className="text-[var(--text-color)] font-semibold">
                    {totalFilteredCount > 0 ? (currentPage - 1) * pageSize + 1 : 0}
                  </span>
                  <span>to</span>
                  <span className="text-[var(--text-color)] font-semibold">
                    {Math.min(currentPage * pageSize, totalFilteredCount)}
                  </span>
                  <span>of</span>
                  <span className="text-[var(--text-color)] font-semibold">{totalFilteredCount}</span>
                  <span>candidates</span>
                </div>

                <div className="flex items-center gap-4">
                  {/* Page Size Selector */}
                  <div className="flex items-center space-x-2">
                    <span className="text-[var(--text-muted)]">Per page:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded px-2 py-1 text-[var(--text-color)] focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {[5, 10, 20, 50].map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Navigation Buttons */}
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        currentPage === 1
                          ? "bg-transparent border-[var(--card-border)] text-[var(--text-muted)] cursor-not-allowed"
                          : "bg-[var(--card-bg-solid)] border-[var(--card-border)] text-[var(--text-color)] hover:text-[var(--text-color)] hover:border-[var(--card-border)]"
                      }`}
                    >
                      Prev
                    </button>
                    <span className="px-3 py-1.5 text-[var(--text-muted)]">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        currentPage === totalPages
                          ? "bg-transparent border-[var(--card-border)] text-[var(--text-muted)] cursor-not-allowed"
                          : "bg-[var(--card-bg-solid)] border-[var(--card-border)] text-[var(--text-color)] hover:text-[var(--text-color)] hover:border-[var(--card-border)]"
                      }`}
                    >
                      Next
                    </button>
                  </div>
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
