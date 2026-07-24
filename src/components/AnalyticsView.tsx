import React, { useEffect, useRef, useState } from 'react';
import { Candidate, CandidateAnalysis } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, ComposedChart
} from 'recharts';
import { Network } from 'vis-network';
import { DataSet } from 'vis-data';
import { Activity, AlertTriangle, ShieldCheck, TrendingUp, Users } from 'lucide-react';

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'];

const pipelineData = [
  { name: 'Sourced', candidates: 1200 },
  { name: 'Applied', candidates: 850 },
  { name: 'Screened', candidates: 600 },
  { name: 'Interviewed', candidates: 200 },
  { name: 'Offered', candidates: 50 },
];

const fraudDetectionData = [
  { month: 'Jan', resumes: 140, detected: 12 },
  { month: 'Feb', resumes: 220, detected: 28 },
  { month: 'Mar', resumes: 180, detected: 15 },
  { month: 'Apr', resumes: 310, detected: 45 },
  { month: 'May', resumes: 280, detected: 32 },
  { month: 'Jun', resumes: 350, detected: 60 },
];

const consistencyData = [
  { name: 'Consistent', value: 75 },
  { name: 'Minor Flag', value: 15 },
  { name: 'Major Fraud', value: 10 },
];

export default function AnalyticsView({ candidates = [], analyses = {} }: { candidates?: Candidate[], analyses?: Record<string, CandidateAnalysis> }) {
  const networkRef = useRef<HTMLDivElement>(null);
  const [network, setNetwork] = useState<Network | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');

  // Empty state graph
  const emptyNodes = [
    { id: 'empty', label: 'No candidates uploaded yet.\nUpload a resume to generate\nthe fraud evidence graph.', shape: 'box', color: '#1f2937', font: { color: 'white' } }
  ];
  const emptyEdges: any[] = [];

  useEffect(() => {
    if (!networkRef.current) return;

    let nodesArray: any[] = [];
    let edgesArray: any[] = [];

    const activeCandidate = candidates.find(c => c.id === selectedCandidateId);
    const activeAnalysis = selectedCandidateId ? analyses[selectedCandidateId] : null;

    if (activeCandidate && activeAnalysis) {
      nodesArray.push({ id: 'root', label: `Candidate:\n${activeCandidate.name}`, shape: 'circle', color: '#4f46e5', font: { color: 'white' } });

      activeAnalysis.flags.forEach((flag, index) => {
        const flagNodeId = `flag_${index}`;
        const evidenceNodeId = `evidence_${index}`;

        nodesArray.push({
          id: flagNodeId,
          label: `${flag.category.toUpperCase()}:\n${flag.title}`,
          shape: 'box',
          color: flag.severity === 'high' ? '#fee2e2' : (flag.severity === 'medium' ? '#fef3c7' : '#e0f2fe'),
          font: { color: flag.severity === 'high' ? '#991b1b' : (flag.severity === 'medium' ? '#92400e' : '#075985') }
        });

        edgesArray.push({ from: 'root', to: flagNodeId, label: 'flagged for', color: { color: '#ef4444' }, dashes: true });

        if (flag.evidence) {
          // Break evidence text into multiple lines for vis-network readability
          const wrappedEvidence = flag.evidence.replace(/(.{1,30})(?:\s|$)/g, '$1\n');
          nodesArray.push({
            id: evidenceNodeId,
            label: `Evidence:\n${wrappedEvidence}`,
            shape: 'box',
            color: '#e5e7eb'
          });
          edgesArray.push({ from: flagNodeId, to: evidenceNodeId, label: 'supported by' });
        }
      });
      
      if (activeAnalysis.flags.length === 0) {
        nodesArray.push({ id: 'verified', label: 'All claims verified\nNo inconsistencies', shape: 'box', color: '#d1fae5', font: { color: '#065f46' } });
        edgesArray.push({ from: 'root', to: 'verified', label: 'status' });
      }
    } else if (candidates.length > 0) {
      nodesArray = [{ id: 'empty', label: 'Select a candidate\nfrom the dropdown\nto view their evidence graph.', shape: 'box', color: '#1f2937', font: { color: 'white' } }];
    } else {
      nodesArray = [...emptyNodes];
      edgesArray = [...emptyEdges];
    }

    const nodes = new DataSet(nodesArray);
    const edges = new DataSet(edgesArray);


    const data = { nodes, edges };
    const options = {
      nodes: {
        borderWidth: 1,
        shadow: true,
      },
      edges: {
        width: 2,
        shadow: true,
        font: { align: 'middle', size: 10, color: '#6b7280' },
        arrows: 'to',
      },
      physics: {
        barnesHut: {
          gravitationalConstant: -2000,
          springLength: 150,
          springConstant: 0.04
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
      }
    };

    const newNetwork = new Network(networkRef.current, data, options);
    setNetwork(newNetwork);

    return () => {
      newNetwork.destroy();
    };
  }, [selectedCandidateId, candidates, analyses]);

  // Compute metrics from actual data if available, else show zeros
  const hasRealData = candidates.length > 0;
  const totalScanned = hasRealData ? candidates.length : 0;
  const fraudPrevented = hasRealData ? Object.values(analyses).filter(a => a.finalDecision === 'High Risk' || a.finalDecision === 'Medium Risk').length : 0;
  const activeFlags = hasRealData ? Object.values(analyses).reduce((acc, a) => acc + a.flags.length, 0) : 0;
  const timeSaved = hasRealData ? (candidates.length * 0.2).toFixed(1) + ' hrs' : '0 hrs';

  const currentPipelineData = hasRealData ? [
    { name: 'Sourced', candidates: candidates.length },
    { name: 'Applied', candidates: candidates.length },
    { name: 'Screened', candidates: candidates.length },
    { name: 'Interviewed', candidates: 0 },
    { name: 'Offered', candidates: 0 },
  ] : [
    { name: 'Sourced', candidates: 0 },
    { name: 'Applied', candidates: 0 },
    { name: 'Screened', candidates: 0 },
    { name: 'Interviewed', candidates: 0 },
    { name: 'Offered', candidates: 0 },
  ];

  const currentFraudData = hasRealData ? [
    { month: new Date().toLocaleString('default', { month: 'short' }), resumes: candidates.length, detected: fraudPrevented }
  ] : [
    { month: 'Jan', resumes: 0, detected: 0 },
    { month: 'Feb', resumes: 0, detected: 0 },
    { month: 'Mar', resumes: 0, detected: 0 },
    { month: 'Apr', resumes: 0, detected: 0 },
    { month: 'May', resumes: 0, detected: 0 },
    { month: 'Jun', resumes: 0, detected: 0 },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold uppercase tracking-tight text-[var(--text-color)] mb-2">Platform Analytics</h1>
        <p className="font-mono text-sm opacity-60 text-indigo-200">System-wide recruitment fraud detection and ATS metrics.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Scanned', value: totalScanned, icon: Users, color: 'text-blue-400' },
          { label: 'Fraud Prevented', value: fraudPrevented, icon: ShieldCheck, color: 'text-emerald-400' },
          { label: 'Active Flags', value: activeFlags, icon: AlertTriangle, color: 'text-amber-400' },
          { label: 'Avg Time Saved', value: timeSaved, icon: Activity, color: 'text-indigo-400' },
        ].map((stat, i) => (
          <div key={i} className="p-6 rounded-2xl border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
            <div className="flex justify-between items-start mb-4">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <TrendingUp className="w-4 h-4 text-emerald-400 opacity-50" />
            </div>
            <p className="text-3xl font-display font-bold text-[var(--text-color)] mb-1">{stat.value}</p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Detection Trend */}
        <div className="p-6 rounded-3xl border flex flex-col bg-black/40 border-indigo-500/20 backdrop-blur-xl relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-indigo-400/80 mb-6 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            Anomaly Detection Vector
          </h2>
          <div className="flex-1 min-h-[300px] relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={currentFraudData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorResumesBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99, 102, 241, 0.1)" vertical={false} />
                <XAxis dataKey="month" stroke="rgba(165, 180, 252, 0.5)" tick={{ fill: 'rgba(165, 180, 252, 0.8)', fontSize: 10, fontFamily: 'monospace' }} axisLine={false} tickLine={false} />
                <YAxis stroke="rgba(165, 180, 252, 0.5)" tick={{ fill: 'rgba(165, 180, 252, 0.8)', fontSize: 10, fontFamily: 'monospace' }} axisLine={false} tickLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'rgba(5, 5, 15, 0.9)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '12px', color: '#e0e7ff', fontFamily: 'monospace', fontSize: '11px', backdropFilter: 'blur(10px)' }}
                  itemStyle={{ color: '#e0e7ff' }}
                  cursor={{ fill: 'rgba(129, 140, 248, 0.1)' }}
                />
                <Legend wrapperStyle={{ fontFamily: 'monospace', fontSize: '10px', paddingTop: '10px', opacity: 0.8 }} iconType="circle" />
                <Bar dataKey="resumes" name="Sys_Processed" fill="url(#colorResumesBar)" barSize={20} radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="detected" name="Anomalies_Detected" stroke="#f87171" strokeWidth={3} dot={{ r: 4, fill: '#050510', stroke: '#f87171', strokeWidth: 2 }} activeDot={{ r: 7, fill: '#f87171', stroke: '#fff', strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pipeline Funnel / Conversion */}
        <div className="p-6 rounded-3xl border flex flex-col bg-black/40 border-emerald-500/20 backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-400/80 mb-6 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            Recruitment Funnel Metrics
          </h2>
          <div className="flex-1 min-h-[300px] relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={currentPipelineData} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPipeline" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.6}/>
                    <stop offset="100%" stopColor="#34d399" stopOpacity={1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.1)" horizontal={false} />
                <XAxis type="number" stroke="rgba(52, 211, 153, 0.5)" tick={{ fill: 'rgba(52, 211, 153, 0.8)', fontSize: 10, fontFamily: 'monospace' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="rgba(52, 211, 153, 0.5)" tick={{ fill: 'rgba(52, 211, 153, 0.8)', fontSize: 10, fontFamily: 'monospace' }} axisLine={false} tickLine={false} />
                <RechartsTooltip 
                  cursor={{ fill: 'rgba(16, 185, 129, 0.05)' }}
                  contentStyle={{ backgroundColor: 'rgba(5, 5, 15, 0.9)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '12px', color: '#ecfdf5', fontFamily: 'monospace', fontSize: '11px', backdropFilter: 'blur(10px)' }}
                />
                <Bar dataKey="candidates" name="Candidates" fill="url(#colorPipeline)" radius={[0, 8, 8, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Fraud Evidence Graph Visualisation */}
      <div className="p-6 rounded-2xl border flex flex-col" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">Fraud Evidence Graph Visualisation</h2>
          
          <div className="flex items-center gap-3">
            {hasRealData && (
              <select
                value={selectedCandidateId}
                onChange={e => setSelectedCandidateId(e.target.value)}
                className="bg-[var(--card-bg)] text-xs font-mono text-[var(--text-color)] px-3 py-1.5 rounded-lg border border-[var(--card-border-hover)] outline-none"
              >
                <option value="">-- Select Candidate --</option>
                {candidates.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
            <span className="px-2 py-1 rounded bg-indigo-500/20 text-indigo-400 text-[10px] font-mono uppercase">Interactive</span>
          </div>
        </div>
        <p className="text-sm text-[var(--text-muted)] mb-4 max-w-3xl">
          This cross-round consistency engine dynamically connects candidate claims to external verifiable evidence 
          (e.g., GitHub, Semantic Skill Verification, Temporal Plausibility) to form an auditable network of truth.
        </p>
        
        {/* Network Container */}
        <div 
          ref={networkRef} 
          className="w-full rounded-xl overflow-hidden border border-[var(--card-border)] bg-[var(--card-bg-solid)]" 
          style={{ height: '450px' }} 
        />
        
      </div>

    </div>
  );
}
