import React, { useState, useEffect, useRef } from 'react';
import { Candidate, CandidateAnalysis, FraudFlag, GraphNode, GraphEdge } from '../types';
import { Network, Info, AlertTriangle, Shield, CheckCircle2 } from 'lucide-react';
import { TECH_RELEASES } from '../constants';
import { Network as VisNetwork, Data, Options } from 'vis-network';

interface EvidenceGraphViewProps {
  candidate: Candidate;
  analysis?: CandidateAnalysis;
}

export default function EvidenceGraphView({ candidate, analysis }: EvidenceGraphViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<VisNetwork | null>(null);
  const [selectedNodeData, setSelectedNodeData] = useState<any | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const nodes: any[] = [];
    const edges: any[] = [];

    // 1. Candidate Center Node
    nodes.push({
      id: 'candidate-node',
      label: candidate.name,
      shape: 'circle',
      color: { background: '#000000', border: '#555555', highlight: { background: '#222222', border: '#888888' } },
      font: { color: '#ffffff', face: 'Space Mono' },
      borderWidth: 1,
      size: 40,
      details: `${candidate.title} • Trust Score: ${analysis ? analysis.trustScore.overall : 100}%`
    });

    // 2. Skill Nodes
    candidate.skills.forEach((skill, idx) => {
      const skillId = `skill-${idx}`;
      nodes.push({
        id: skillId,
        label: skill,
        shape: 'box',
        color: { background: 'transparent', border: '#888888', highlight: { background: '#eeeeee', border: '#333333' } },
        font: { color: '#888888', size: 11, face: 'Space Mono' },
        borderWidth: 1,
        details: `Claimed Technical Skill: ${skill}`
      });
      edges.push({
        from: 'candidate-node',
        to: skillId,
        color: { color: '#888888', opacity: 0.3 },
        dashes: true,
      });
    });

    // 3. Experience Nodes
    candidate.experience.forEach((exp, idx) => {
      const expId = `exp-${idx}`;
      nodes.push({
        id: expId,
        label: exp.company,
        shape: 'ellipse',
        color: { background: '#0f172a', border: '#0ea5e9' },
        font: { color: '#e2e8f0', size: 14 },
        details: `${exp.role} (${exp.startDate} to ${exp.endDate})`
      });
      edges.push({
        from: 'candidate-node',
        to: expId,
        color: { color: '#0ea5e9' }
      });
    });

    // 4. Flags & Technology release connections
    if (analysis && analysis.flags) {
      analysis.flags.forEach((flag, idx) => {
        const flagId = `flag-${idx}`;
        let flagColor = '#ef4444'; // high
        if (flag.severity === 'medium') flagColor = '#f59e0b';
        if (flag.severity === 'low') flagColor = '#3b82f6';
        
        nodes.push({
          id: flagId,
          label: 'Flag: ' + flag.title,
          shape: 'diamond',
          color: { background: '#450a0a', border: flagColor },
          font: { color: '#f87171' },
          size: 25,
          details: `${flag.description} Evidence: ${flag.evidence}`
        });

        edges.push({
          from: 'candidate-node',
          to: flagId,
          color: { color: flagColor },
          dashes: true
        });

        // Map tech release mismatches
        for (const [key, info] of Object.entries(TECH_RELEASES)) {
          if (flag.title.toLowerCase().includes(key) || flag.description.toLowerCase().includes(info.name)) {
            const releaseNodeId = `release-${key}`;
            if (!nodes.some(n => n.id === releaseNodeId)) {
              nodes.push({
                id: releaseNodeId,
                label: `${info.name} (${info.year})`,
                shape: 'hexagon',
                color: { background: '#14532d', border: '#22c55e' },
                font: { color: '#86efac' },
                details: `${info.name} official release event occurred in ${info.year}.`
              });
            }
            edges.push({
              from: flagId,
              to: releaseNodeId,
              color: { color: '#ef4444' },
              label: 'mismatch',
              font: { align: 'middle', color: '#ef4444', size: 10 }
            });
          }
        }
      });
    }

    const data: Data = {
      nodes: nodes,
      edges: edges
    };

    const options: Options = {
      autoResize: true,
      nodes: {
        borderWidthSelected: 3,
      },
      edges: {
        smooth: {
          enabled: true,
          type: 'continuous',
          forceDirection: 'none',
          roundness: 0.5
        }
      },
      physics: {
        barnesHut: {
          gravitationalConstant: -2000,
          centralGravity: 0.1,
          springLength: 150,
          springConstant: 0.05,
          damping: 0.09,
        },
        stabilization: {
          iterations: 150
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
        zoomView: true,
        dragView: true
      }
    };

    const network = new VisNetwork(containerRef.current, data, options);
    networkRef.current = network;

    network.on("selectNode", (params) => {
      const nodeId = params.nodes[0];
      const node = nodes.find(n => n.id === nodeId);
      if (node) {
        setSelectedNodeData(node);
      }
    });

    network.on("deselectNode", () => {
      setSelectedNodeData(null);
    });

    return () => {
      network.destroy();
    };
  }, [candidate, analysis]);

  return (
    <div className="min-h-full px-10 py-8 space-y-6 fade-in pb-16">
      {/* Title */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-color)] flex items-center gap-2">
          Fraud Evidence Graph <Network className="w-5 h-5 text-blue-500" />
        </h1>
        <p className="text-[var(--text-muted)] text-sm">
          Interactive map of claims (resume skills, dates) vs evidence (GitHub repos, tech release timelines).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Graph Render Box */}
        <div className="lg:col-span-3 bg-[var(--bg-color)] border border-[var(--card-border)] rounded-2xl p-2 relative h-[500px]">
          <div ref={containerRef} className="w-full h-full" />
          <div className="absolute bottom-4 left-4 right-4 flex justify-between pointer-events-none">
             <div className="bg-[var(--card-bg-solid)] border border-[var(--card-border)] p-2 rounded-lg text-xs font-mono text-[var(--text-muted)]">
               Scroll to Zoom • Drag Canvas to Pan • Drag Nodes to Organize
             </div>
          </div>
        </div>

        {/* Selected Node Details Side Panel */}
        <div className="lg:col-span-1 bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-2xl p-5 sticky top-24 min-h-[500px]">
          <h2 className="text-sm font-semibold text-[var(--text-color)] font-display mb-6 flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" /> Inspection Panel
          </h2>
          
          {selectedNodeData ? (
            <div className="space-y-4 fade-in">
              <div className="bg-[var(--bg-color)] p-4 rounded-xl border border-[var(--card-border)]">
                <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider mb-1">
                  Node Type
                </span>
                <span className="inline-flex items-center space-x-1 text-xs font-medium bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20 uppercase">
                   {selectedNodeData.shape} / {selectedNodeData.id.split('-')[0]}
                </span>
              </div>

              <div>
                <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Extracted Identity / Label
                </span>
                <h3 className="text-[var(--text-color)] font-medium text-sm leading-relaxed">
                  {selectedNodeData.label}
                </h3>
              </div>
              
              <div className="pt-2 border-t border-[var(--card-border)]">
                <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Evidence Details & Explanation
                </span>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed bg-[var(--card-bg-solid)] p-3 rounded-lg border border-[var(--card-border)] shadow-inner">
                  {selectedNodeData.details}
                </p>
              </div>

              {selectedNodeData.id.startsWith('flag') && (
                <div className="mt-4 flex items-start gap-2 bg-red-500/10 border border-red-500/20 p-3 rounded-xl">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-300/90 leading-relaxed">
                    This node represents a detected anomaly. It heavily impacts the final trust score.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-center space-y-3 opacity-50">
               <Network className="w-8 h-8 text-[var(--text-muted)]" />
               <p className="text-xs text-[var(--text-muted)] font-mono">
                 Select any node on the graph to reveal its context and underlying evidence.
               </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
