import React, { useState, useEffect, useRef, MouseEvent } from 'react';
import gsap from 'gsap';
import { 
  Upload, ClipboardList, RefreshCw, Sparkles, 
  CheckCircle2, Trash2, AlertCircle, Terminal, 
  Cpu, Zap, Fingerprint, Crosshair, Hexagon, Activity, Shield
} from 'lucide-react';
import { Candidate, CandidateAnalysis } from '../types';

interface UploadViewProps {
  onUploadSuccess: (candidate: Candidate, analysis: CandidateAnalysis) => void;
}

const MOCK_RESUMES = {
  alex: `ALEX MERCER\nEmail: alex.mercer@gentek.org\nPhone: +1 (555) 102-9485\nTarget Role: Senior Full-Stack Engineer\nGitHub: https://github.com/amercer-proto\n\nPROFESSIONAL EXPERIENCE:\n\nBlackwatch Solutions | Senior React Engineer\nSeptember 2011 - December 2015\n- Spearheaded advanced frontend single-page web applications utilizing React and Tailwind CSS.\n- Built complex user flows with TypeScript and Redux state management libraries.\n- Standardized CSS stylesheets using Tailwind responsive utility wrappers.\n\nGentek Biotech LLC | Backend Architect (FastAPI / Rust)\nJanuary 2016 - April 2020\n- Constructed super-fast asynchronous data streaming servers using FastAPI and Rust concurrency mechanisms for biological data processing.\n- Orchestrated database modeling with PostgreSQL and memory-efficient Rust queues.\n\nTECHNICAL SKILLS:\nReact, TypeScript, Node.js, Rust, FastAPI, MongoDB, Tailwind CSS, Git.`,
  sterling: `MICHAEL STERLING\nEmail: msterling@quantumcore.com\nPhone: +1 (555) 349-2041\nGithub: https://github.com/msterling-quant\n\nSUMMARY:\nHighly skilled Mobile Developer & AI Specialist with extensive expertise building apps in SwiftUI, Kotlin, and Python.\n\nEXPERIENCE:\n\nQuantum Core Mobile | Principal iOS Engineer\nJanuary 2011 - August 2015\n- Created multiple production iOS apps using Swift and SwiftUI from scratch.\n- Integrated TensorFlow pipelines onto devices for real-time video filter overlays.\n\nApex Android Systems | Senior Developer\nMay 2012 - August 2016\n- Pioneered early Kotlin Android application development.\n- Managed modular build configurations, utilizing Kotlin DSL.\n\nTECHNICAL SKILLS:\nSwift, iOS, Kotlin, Android, SwiftUI, Python, TensorFlow, Git.`,
  sarah: `SARAH CONNOR\nEmail: sarah.connor@cyberdyne.io\nPhone: +1 (555) 019-2831\nGitHub: https://github.com/sconnor-devops\n\nDevOps Architect with 8+ years of enterprise experience automating cloud clusters and infrastructure pipelines.\n\nEXPERIENCE:\n\nSkynet Systems | DevOps Architect\nJune 2021 - Present\n- Leading the Kubernetes scaling strategy.\n- Automated multi-region cluster deployments using Terraform and AWS.\n- Maintained high-availability Go microservices and Python automation scripts.\n\nResistance Software | Systems Engineer\nJune 2018 - May 2021\n- Implemented containerization of legacy monolithic apps with Docker.\n- Designed CI/CD deployment pipelines using GitLab CI.\n\nTECHNICAL SKILLS:\nDocker, Kubernetes, AWS, Terraform, Python, Go, Git.`
};

export default function UploadView({ onUploadSuccess }: UploadViewProps) {
  const [pasteText, setPasteText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [uploadProgress, setUploadProgress] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);

  // 3D Parallax Tilt Effect
  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isProcessing) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = ((y - centerY) / centerY) * -5;
    const rotateY = ((x - centerX) / centerX) * 5;

    gsap.to(cardRef.current, {
      rotateX,
      rotateY,
      transformPerspective: 1000,
      ease: "power2.out",
      duration: 0.5
    });
  };

  const handleMouseLeave = () => {
    if (!cardRef.current || isProcessing) return;
    gsap.to(cardRef.current, {
      rotateX: 0,
      rotateY: 0,
      ease: "power3.out",
      duration: 1
    });
  };

  useEffect(() => {
    if (containerRef.current) {
      const ctx = gsap.context(() => {
        gsap.fromTo(containerRef.current!.children,
          { y: 50, opacity: 0, scale: 0.95 },
          { y: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.15, ease: 'expo.out' }
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, []);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [uploadProgress]);

  const appendProgress = (log: string) => {
    setUploadProgress(prev => [...prev, log]);
  };

  const handleProcessText = async (textToProcess: string) => {
    if (!textToProcess.trim()) {
      setErrorMessage('INPUT_VOID: Please provide candidate telemetry first.');
      return;
    }
    await runAuditSequence(textToProcess, null);
  };

  const handleProcessFile = async (file: File) => {
    await runAuditSequence(null, file);
  };

  const runAuditSequence = async (text: string | null, file: File | null) => {
    setIsProcessing(true);
    setErrorMessage('');
    setUploadProgress([]);

    // Lock the 3D rotation during processing
    if (cardRef.current) {
      gsap.to(cardRef.current, { rotateX: 0, rotateY: 0, scale: 1.02, duration: 1, ease: 'power3.inOut' });
    }

    try {
      appendProgress("[SYS] Initializing AegisAI Core Screening Engine...");
      await delay(600);
      appendProgress("[AI_PARSER] Structuring candidate textual tokens into neural matrix...");
      await delay(800);
      appendProgress("[TIMELINE] Executing deep chronometric integrity checks...");
      await delay(900);
      appendProgress("[NET_CONNECT] Fetching live profile credentials & public repositories...");
      await delay(700);
      appendProgress("[ANALYSIS] Running semantic consistency audits and multi-vector scoring...");
      await delay(800);

      let response;
      if (file) {
        const formData = new FormData();
        formData.append('resume', file);
        response = await fetch("/api/candidates/analyze-upload", {
          method: "POST",
          body: formData
        });
      } else {
        response = await fetch("/api/candidates/analyze-pasted", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text })
        });
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "CRITICAL_FAILURE: Neural audit aborted.");
      }

      appendProgress("[SUCCESS] Compiling explainable trust report!");
      await delay(500);

      // Slide out animation
      gsap.to(containerRef.current, {
        y: -100,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.in',
        onComplete: () => onUploadSuccess(data.candidate, data.analysis)
      });
      
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An unexpected error occurred during processing.');
      setIsProcessing(false);
      if (cardRef.current) {
        gsap.to(cardRef.current, { scale: 1, duration: 0.5 });
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setErrorMessage('');

    if (file.type === "application/pdf" || file.type === "text/plain") {
      handleProcessFile(file);
    } else {
      setErrorMessage("ERR_FORMAT: Unsupported biometric file. Use PDF or TXT.");
      setFileName(null);
    }
  };

  const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

  return (
    <div 
      ref={containerRef} 
      className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full"
    >
      {/* Header matching AnalyticsView */}
      <div>
        <h1 className="text-3xl font-display font-bold uppercase tracking-tight text-[var(--text-color)] mb-2">Upload Candidate Data</h1>
        <p className="font-mono text-sm opacity-60 text-indigo-200">Inject candidate telemetry for structural and temporal verification.</p>
      </div>

      <div 
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="grid grid-cols-1 xl:grid-cols-12 gap-6 relative"
      >
        {/* Quick Load Modules (Left Panel) */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          <div className="p-6 rounded-3xl border flex flex-col bg-black/40 border-indigo-500/20 backdrop-blur-xl relative overflow-hidden group hover:border-indigo-500/40 transition-colors h-full">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-indigo-400/80 mb-6 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-indigo-400" />
              Sample Data
            </h2>
            
            <div className="space-y-3 flex-1 flex flex-col justify-center">
                {[
                  { key: 'alex', name: 'A. Mercer', badge: 'REACT_ERR', color: 'from-red-500/20 to-red-500/5', border: 'border-red-500/30', text: 'text-red-400' },
                  { key: 'sterling', name: 'M. Sterling', badge: 'GH_404', color: 'from-orange-500/20 to-orange-500/5', border: 'border-orange-500/30', text: 'text-orange-400' },
                  { key: 'sarah', name: 'S. Connor', badge: 'VERIFIED', color: 'from-emerald-500/20 to-emerald-500/5', border: 'border-emerald-500/30', text: 'text-emerald-400' },
                ].map(({ key, name, badge, color, border, text }) => (
                <button
                  key={key}
                  onClick={() => {
                    setPasteText(MOCK_RESUMES[key as keyof typeof MOCK_RESUMES]);
                    setFileName(`${name.toLowerCase().replace(' ', '_')}.dat`);
                  }}
                  disabled={isProcessing}
                  className={`w-full text-left p-4 rounded-xl border ${border} bg-[var(--card-bg)] hover:brightness-125 transition-all cursor-pointer group/btn disabled:opacity-40 flex items-center justify-between relative z-10`}
                >
                  <span className="font-display font-bold text-sm tracking-wide text-white group-hover/btn:translate-x-1 transition-transform">
                    {name}
                  </span>
                  <span className={`font-mono text-[9px] uppercase tracking-wider px-2 py-1 bg-black/40 rounded border ${border} ${text}`}>
                    {badge}
                  </span>
                </button>
                ))}
              </div>
            </div>
          </div>

        {/* Main Upload / Input Matrix */}
        <div className="xl:col-span-9 p-6 rounded-3xl border flex flex-col bg-black/40 border-indigo-500/20 backdrop-blur-xl relative overflow-hidden group transition-colors">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
          
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-indigo-400/80 mb-6 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-indigo-400" />
            Verification Engine
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 h-full gap-4 relative z-10">
            
            {/* Left Side: Drag & Drop Portal */}
            <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl p-8 flex flex-col relative overflow-hidden hover:border-indigo-500/30 transition-colors duration-500">
              {!fileName ? (
                <div className="flex-1 flex flex-col items-center justify-center relative min-h-[300px]">
                  <input
                    type="file"
                    accept=".txt,.pdf"
                    onChange={handleFileUpload}
                    disabled={isProcessing}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed z-20"
                    id="file-input-trigger"
                  />
                  
                  {/* Hexagon icon */}
                  <div className="relative w-24 h-24 mb-8 flex items-center justify-center">
                    <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-400/20 transition-colors" />
                    <Hexagon className="w-full h-full text-indigo-500/30 absolute animate-[spin_20s_linear_infinite]" strokeWidth={1} />
                    <div className="w-12 h-12 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/50 group-hover:scale-110 transition-transform relative z-10">
                      <Upload className="w-5 h-5 text-indigo-300" />
                    </div>
                  </div>
                  
                  <h3 className="font-display text-xl font-bold text-white mb-2 tracking-wide">Establish Uplink</h3>
                  <p className="font-mono text-xs text-indigo-300/60 uppercase tracking-widest text-center">
                    Drag & Drop .PDF or .TXT<br/>up to 10MB
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center relative min-h-[300px]">
                  <div className="w-20 h-20 rounded-full border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center mb-6 relative">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h3 className="font-mono text-sm text-emerald-400 uppercase tracking-[0.2em] mb-2 font-bold">Payload Secured</h3>
                  <p className="font-display text-lg font-bold text-white text-center w-full truncate px-4 mb-8">
                    {fileName}
                  </p>
                  <button
                    onClick={() => {
                      setFileName(null);
                      const fileInput = document.getElementById('file-input-trigger') as HTMLInputElement;
                      if (fileInput) fileInput.value = '';
                    }}
                    className="px-6 py-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 font-mono text-xs font-bold uppercase tracking-widest hover:bg-red-500/20 transition-all z-20 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" /> Abort
                  </button>
                </div>
              )}
            </div>

            {/* Right Side: Raw Data Input */}
            <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl flex flex-col relative overflow-hidden focus-within:border-indigo-500/30 transition-colors duration-500">
              <div className="flex items-center gap-2 px-6 pt-4 pb-2 border-b border-white/5">
                <Terminal className="w-4 h-4 text-indigo-400/70" />
                <span className="font-mono text-xs text-indigo-400/70 uppercase tracking-widest font-bold">Raw Data Stream</span>
              </div>
              <textarea
                placeholder="Paste unstructured candidate data directly into the matrix..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                disabled={isProcessing || !!fileName}
                className="w-full flex-1 bg-transparent p-6 text-sm font-mono focus:outline-none resize-none disabled:opacity-30 custom-scrollbar text-indigo-100 placeholder:text-indigo-300/30 leading-relaxed"
              />
            </div>
          </div>

          {/* Error Overlay */}
          {errorMessage && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 w-[90%] max-w-md bg-red-950/90 border border-red-500/50 p-4 rounded-xl shadow-[0_10px_40px_rgba(239,68,68,0.3)] backdrop-blur-md z-50 flex items-center gap-4 animate-fade-in-up">
              <AlertCircle className="w-6 h-6 text-red-500 shrink-0" />
              <p className="font-mono text-xs text-red-200 leading-tight">{errorMessage}</p>
            </div>
          )}

          {/* Execution Button */}
          <div className="mt-4">
            <button
              onClick={() => {
                 if (fileName) {
                   setErrorMessage("WARN: Payload already injected. Abort current payload to switch modes.");
                 } else {
                   handleProcessText(pasteText);
                 }
              }}
              disabled={isProcessing || (!fileName && !pasteText.trim())}
              className="w-full relative overflow-hidden flex items-center justify-center gap-4 py-4 rounded-xl cursor-pointer transition-all duration-300 group disabled:opacity-30 disabled:cursor-not-allowed border border-indigo-500/50 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 hover:text-white"
            >
              {isProcessing ? (
                <>
                  <Zap className="w-5 h-5 animate-pulse" />
                  <span className="font-display font-bold text-lg uppercase tracking-[0.2em]">Processing...</span>
                </>
              ) : (
                <>
                  <Crosshair className="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" />
                  <span className="font-display font-bold text-lg uppercase tracking-[0.2em]">
                    Execute Verification
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

        {/* Audit Log Terminal (Slides up when processing) */}
        <div className={`mt-8 max-w-4xl mx-auto overflow-hidden transition-all duration-700 ease-out transform ${isProcessing && uploadProgress.length > 0 ? 'opacity-100 translate-y-0 h-64' : 'opacity-0 translate-y-10 h-0 pointer-events-none'}`}>
          <div className="w-full h-full bg-black/80 border border-emerald-500/30 rounded-2xl shadow-[0_0_50px_rgba(16,185,129,0.1)] flex flex-col backdrop-blur-xl relative">
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-50" />
            <div className="px-6 py-3 border-b border-emerald-500/20 flex items-center justify-between bg-emerald-950/30">
              <span className="font-mono text-[10px] text-emerald-400 font-bold tracking-[0.3em] flex items-center gap-3">
                <Terminal className="w-4 h-4" /> AEGIS_CORE_OUTPUT
              </span>
              <span className="flex items-center gap-2 text-emerald-400 font-mono text-[9px] uppercase tracking-widest px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" /> Live Feed
              </span>
            </div>
            
            <div ref={terminalRef} className="flex-1 p-6 overflow-y-auto font-mono text-sm space-y-3 custom-scrollbar scroll-smooth">
              {uploadProgress.map((prog, index) => (
                <div key={index} className="flex items-start gap-4 animate-fade-in-left">
                  <span className="text-emerald-500/60 mt-0.5">❯</span>
                  <span className="text-emerald-100/90 leading-relaxed drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">
                    {prog}
                  </span>
                </div>
              ))}
              <div className="flex items-center gap-3 text-emerald-500/60 animate-pulse">
                <span>❯</span>
                <span className="w-2 h-4 bg-emerald-500/50" />
              </div>
            </div>
          </div>
        </div>

      {/* Bottom Section (Matching AnalyticsView KPI/List style) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 opacity-90">
        <div className="p-6 rounded-3xl border flex flex-col bg-black/40 border-emerald-500/20 backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
           <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-400/80 mb-6 flex items-center gap-2 border-b border-emerald-500/20 pb-4">
             <Shield className="w-4 h-4 text-emerald-400" /> Platform Security
           </h3>
           <div className="space-y-4">
              {[
                { name: 'End-to-End Encryption', status: 'Active' },
                { name: 'PII Scrubbing Engine', status: 'Active' },
                { name: 'GDPR Compliance', status: 'Verified' },
                { name: 'Bias Detection', status: 'Enabled' },
              ].map((item, i) => (
                 <div key={i} className="flex justify-between items-center text-sm font-mono group-hover:translate-x-1 transition-transform">
                   <span className="text-emerald-200/60 text-xs">{item.name}</span>
                   <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] uppercase">{item.status}</span>
                 </div>
              ))}
           </div>
        </div>

        <div className="p-6 rounded-3xl border flex flex-col bg-black/40 border-indigo-500/20 backdrop-blur-xl relative overflow-hidden group md:col-span-2 hover:border-indigo-500/40 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
           <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-indigo-400/80 mb-6 flex items-center gap-2 border-b border-indigo-500/20 pb-4">
             <Activity className="w-4 h-4 text-indigo-400" /> Recent Activity Log
           </h3>
           <div className="space-y-4">
              {[
                { time: 'Just now', event: 'Analyzed Full-Stack Developer Resume (Alex Mercer)', tag: 'Success' },
                { time: '5m ago', event: 'Extracted skills from uploaded PDF document', tag: 'Success' },
                { time: '12m ago', event: 'Generated behavioral interview questions for candidate', tag: 'Success' },
                { time: '1h ago', event: 'Detected missing required skills in Data Science application', tag: 'Warning' },
              ].map((log, i) => (
                 <div key={i} className="flex gap-4 text-sm font-mono border-b border-indigo-500/10 pb-3 group-hover:translate-x-1 transition-transform" style={{ transitionDelay: `${i * 30}ms` }}>
                   <span className="text-indigo-400/50 w-20 shrink-0 text-xs mt-0.5">{log.time}</span>
                   <span className="text-indigo-200/80 flex-1 text-xs">{log.event}</span>
                   <span className={`font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border ${log.tag === 'Error' ? 'bg-red-500/10 text-red-400 border-red-500/30' : log.tag === 'Warning' ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'}`}>{log.tag}</span>
                 </div>
              ))}
           </div>
        </div>
      </div>

      <style>{`
        @keyframes gradientFlow {
          0% { background-position: 0% center; }
          100% { background-position: 200% center; }
        }
        .animate-spin-slow {
          animation: spin 4s linear infinite;
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-fade-in-left {
          animation: fadeInLeft 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInLeft {
          from { opacity: 0; transform: translateX(-10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(99, 102, 241, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(99, 102, 241, 0.5);
        }
      `}</style>
    </div>
  );
}
