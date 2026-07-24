import React, { useEffect, useRef } from "react";
import {
  Shield, Sparkles, AlertTriangle, GitBranch, Cpu, Award,
  CheckCircle, TrendingUp, Lock, Zap, Eye, BarChart3, ArrowRight, Star, Users, Globe
} from "lucide-react";
import gsap from "gsap";

interface LandingViewProps {
  onEnter: () => void;
  onEnterCandidatePortal: () => void;
}

// ─── 3D Holographic Shield (Canvas) ──────────────────────────────────────────
function HolographicShield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const RESOLUTION = 900;
    const LOGICAL_SIZE = 450;
    canvas.width  = RESOLUTION;
    canvas.height = RESOLUTION;
    const cx = LOGICAL_SIZE / 2, cy = LOGICAL_SIZE / 2;
    ctx.scale(RESOLUTION / LOGICAL_SIZE, RESOLUTION / LOGICAL_SIZE);

    type Particle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; r: number };
    const particles: Particle[] = Array.from({ length: 80 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const rad   = 100 + Math.random() * 110;
      return {
        x: cx + Math.cos(angle) * rad, y: cy + Math.sin(angle) * rad,
        vx: (Math.random() - 0.5) * 0.38, vy: (Math.random() - 0.5) * 0.38,
        life: Math.random(), maxLife: 0.5 + Math.random() * 0.5, r: 1 + Math.random() * 2.2,
      };
    });

    function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    function shieldPath(c: CanvasRenderingContext2D, sx: number, sy: number, s: number) {
      c.beginPath();
      c.moveTo(sx, sy - s);
      c.bezierCurveTo(sx + s*0.7, sy - s*0.8, sx + s*0.9, sy - s*0.2, sx + s*0.9, sy + s*0.2);
      c.bezierCurveTo(sx + s*0.9, sy + s*0.7, sx + s*0.4, sy + s*1.0, sx, sy + s*1.15);
      c.bezierCurveTo(sx - s*0.4, sy + s*1.0, sx - s*0.9, sy + s*0.7, sx - s*0.9, sy + s*0.2);
      c.bezierCurveTo(sx - s*0.9, sy - s*0.2, sx - s*0.7, sy - s*0.8, sx, sy - s);
      c.closePath();
    }

    function drawFrame(t: number) {
      ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
      const dark   = document.documentElement.classList.contains("dark");
      const accent = dark ? "#818cf8" : "#6366f1";
      const ag     = dark ? "rgba(129,140,248," : "rgba(99,102,241,";
      const text   = dark ? "#f1f1f5" : "#111118";
      const pulse  = Math.sin(t * 0.8) * 0.5 + 0.5;
      const rot    = t * 0.28;
      const SHIELD_S = 72;

      // Outer ambient rings
      [210, 185, 160, 140].forEach((r, i) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = ag + (0.07 - i * 0.015) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Rotating dashed orbits
      [0, 1, 2, 3].forEach(ring => {
        const rr = 118 + ring * 28;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot * (ring % 2 === 0 ? 1 : -1) + ring * 0.4);
        ctx.translate(-cx, -cy);
        const dash = 5, gap = (Math.PI * 2 * rr) / (14 + ring * 4) - dash;
        ctx.setLineDash([dash, gap]);
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = ag + (0.28 - ring * 0.05) + ")";
        ctx.lineWidth = ring === 0 ? 1.8 : 1.1;
        ctx.stroke();
        ctx.restore();
        ctx.setLineDash([]);
      });

      // Scan sweep
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 1.4);
      const scan = ctx.createLinearGradient(0, 0, 195, 0);
      scan.addColorStop(0, ag + "0)");
      scan.addColorStop(0.5, ag + "0.4)");
      scan.addColorStop(1, ag + "0.08)");
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(195, 0);
      ctx.strokeStyle = scan; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.arc(0, 0, 195, 0, 0.38, false); ctx.closePath();
      ctx.fillStyle = ag + "0.05)"; ctx.fill();
      ctx.restore();

      // Particles
      particles.forEach(p => {
        p.life += 0.004;
        if (p.life > p.maxLife) p.life = 0;
        const a = Math.sin((p.life / p.maxLife) * Math.PI) * 0.75;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(t + p.life * 8) * 3, p.y + Math.cos(t + p.life * 8) * 3, p.r, 0, Math.PI * 2);
        ctx.fillStyle = ag + a + ")";
        ctx.fill();
        p.x += p.vx; p.y += p.vy;
        const dx = p.x - cx, dy = p.y - cy;
        if (Math.hypot(dx, dy) > 200 || Math.hypot(dx, dy) < 65) { p.vx *= -1; p.vy *= -1; }
      });

      // Shield shadow depth layers
      for (let l = 6; l >= 1; l--) {
        ctx.save();
        ctx.globalAlpha = 0.07 - l * 0.008;
        shieldPath(ctx, cx + l * 0.9, cy + l * 1.3, SHIELD_S);
        ctx.fillStyle = dark ? "#0a0a14" : "#818cf8";
        ctx.fill();
        ctx.restore();
      }

      // Main shield body
      ctx.save();
      shieldPath(ctx, cx, cy, SHIELD_S);
      const bodyGrad = ctx.createLinearGradient(cx - SHIELD_S, cy - SHIELD_S, cx + SHIELD_S, cy + SHIELD_S);
      bodyGrad.addColorStop(0, dark ? "#1a1a2e" : "#eef2ff");
      bodyGrad.addColorStop(0.5, dark ? "#16213e" : "#e0e7ff");
      bodyGrad.addColorStop(1, dark ? "#0f3460" : "#c7d2fe");
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();

      // Shield inner highlight
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 58);
      ctx.bezierCurveTo(cx + 36, cy - 46, cx + 46, cy - 5, cx + 46, cy + 14);
      ctx.strokeStyle = dark ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();

      // Shield icon — larger
      ctx.save();
      ctx.font = `bold 48px sans-serif`;
      ctx.fillStyle = accent; ctx.globalAlpha = 0.92;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("⊕", cx, cy - 2);
      ctx.restore();

      // Data nodes on orbits
      [0.5, 1.9, 3.3, 4.8, 0.1, 2.6].forEach((a, i) => {
        const na = a + rot * (i % 2 === 0 ? 1 : -1.2);
        const nr = 118 + (i % 3) * 28;
        const nx = cx + Math.cos(na) * nr, ny = cy + Math.sin(na) * nr;
        const glow = Math.sin(t * 2.2 + i * 1.5) * 0.5 + 0.5;
        ctx.beginPath(); ctx.arc(nx, ny, 4 + glow * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = ag + (0.65 + glow * 0.35) + ")"; ctx.fill();
        ctx.beginPath(); ctx.arc(nx, ny, 9 + glow * 5, 0, Math.PI * 2);
        ctx.strokeStyle = ag + (0.2 * glow) + ")"; ctx.lineWidth = 1.2; ctx.stroke();
      });

      // Score readout below shield
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `bold 11px "JetBrains Mono", monospace`;
      ctx.fillStyle = accent; ctx.globalAlpha = 0.7;
      ctx.fillText("AEGISCORE", cx, cy + 100);
      ctx.font = `bold 26px "Space Grotesk", sans-serif`;
      ctx.fillStyle = text; ctx.globalAlpha = 0.9;
      ctx.fillText((95 + Math.floor(pulse * 4)).toString(), cx, cy + 128);
      ctx.restore();

      // Fraud Detected badge
      const bpulse = Math.sin(t * 1.6) * 0.12 + 0.88;
      ctx.save();
      ctx.globalAlpha = bpulse;
      ctx.fillStyle = dark ? "rgba(18,18,28,0.92)" : "rgba(255,255,255,0.94)";
      roundRect(ctx, cx + 80, cy - 170, 148, 32, 16); ctx.fill();
      ctx.strokeStyle = ag + "0.55)"; ctx.lineWidth = 1.2;
      roundRect(ctx, cx + 80, cy - 170, 148, 32, 16); ctx.stroke();
      ctx.font = `bold 10px "JetBrains Mono", monospace`;
      ctx.fillStyle = dark ? "#f87171" : "#ef4444";
      ctx.textAlign = "left";
      ctx.fillText("⚠  FRAUD DETECTED", cx + 92, cy - 154);
      ctx.restore();

      // Extra: "VERIFIED" badge on left
      const vpulse = Math.sin(t * 1.2 + 1.5) * 0.1 + 0.9;
      ctx.save();
      ctx.globalAlpha = vpulse;
      ctx.fillStyle = dark ? "rgba(6,25,18,0.92)" : "rgba(240,255,248,0.94)";
      roundRect(ctx, cx - 228, cy + 30, 130, 32, 16); ctx.fill();
      ctx.strokeStyle = "rgba(52,211,153,0.55)"; ctx.lineWidth = 1.2;
      roundRect(ctx, cx - 228, cy + 30, 130, 32, 16); ctx.stroke();
      ctx.font = `bold 10px "JetBrains Mono", monospace`;
      ctx.fillStyle = "#34d399";
      ctx.textAlign = "left";
      ctx.fillText("✓  VERIFIED", cx - 218, cy + 46);
      ctx.restore();
    }

    function loop(ts: number) {
      drawFrame(ts / 1000);
      animRef.current = requestAnimationFrame(loop);
    }
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: "100%", maxWidth: "640px", height: "auto", aspectRatio: "1",
        filter: "drop-shadow(0 0 60px rgba(99,102,241,0.4)) drop-shadow(0 0 120px rgba(99,102,241,0.15))",
      }}
    />
  );
}

// ─── Live Stats ticker ────────────────────────────────────────────────────────
function StatsTicker() {
  const stats = [
    "12,840+ Resumes Screened",
    "97.3% Fraud Detection Rate",
    "< 15s Average Audit Time",
    "4,200+ Companies Protected",
    "99.9% Uptime SLA",
    "Zero False Negatives Policy",
  ];
  return (
    <div
      style={{
        background: "var(--accent-color)",
        overflow: "hidden",
        whiteSpace: "nowrap",
        padding: "10px 0",
      }}
    >
      <div
        style={{
          display: "inline-block",
          animation: "ticker 30s linear infinite",
        }}
      >
        {[...stats, ...stats].map((s, i) => (
          <span
            key={i}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "11px",
              fontWeight: 700,
              color: "#fff",
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              marginRight: "80px",
            }}
          >
            ● {s}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── How It Works Step ────────────────────────────────────────────────────────
function HowItWorksStep({ num, title, desc, icon: Icon }: { num: string; title: string; desc: string; icon: React.ElementType }) {
  return (
    <div style={{ display: "flex", gap: "24px", alignItems: "flex-start" }}>
      <div
        style={{
          minWidth: "56px", height: "56px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, var(--accent-color), #a78bfa)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "18px", fontWeight: 900, color: "#fff",
          fontFamily: "var(--font-display)",
          boxShadow: "0 0 24px rgba(99,102,241,0.4)",
          flexShrink: 0,
        }}
      >
        {num}
      </div>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
          <Icon size={16} style={{ color: "var(--accent-color)" }} />
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "18px", color: "var(--text-color)" }}>
            {title}
          </span>
        </div>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.7, margin: 0 }}>
          {desc}
        </p>
      </div>
    </div>
  );
}

// ─── Landing Page ─────────────────────────────────────────────────────────────
export default function LandingView({ onEnter, onEnterCandidatePortal }: LandingViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const headingRef   = useRef<HTMLHeadingElement>(null);
  const subRef       = useRef<HTMLParagraphElement>(null);
  const metricsRef   = useRef<HTMLDivElement>(null);
  const btnsRef      = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        [headingRef.current, subRef.current, metricsRef.current, btnsRef.current],
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, ease: "power4.out", stagger: 0.12 }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <>
      <style>{`
        @keyframes ticker {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-12px); }
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.6; }
          50%       { opacity: 1; }
        }
      `}</style>

      <div
        ref={containerRef}
        className="tech-grid min-h-screen flex flex-col overflow-x-hidden"
        id="landing-container"
        style={{ overflowY: "auto" }}
      >
        {/* ── Header ── */}
        <header
          className="border-b border-black/5 dark:border-white/5 backdrop-blur-xl px-6 py-4 z-30 sticky top-0"
          style={{ backgroundColor: "var(--nav-bg)" }}
          id="landing-header"
        >
          <div className="w-full px-6 md:px-10 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-current text-(--bg-color) p-2 rounded-xl">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <span className="font-display font-bold text-xl tracking-tight uppercase">
                  Aegis<span className="opacity-50">AI</span>
                </span>
                <span className="block text-[9px] font-mono opacity-50 uppercase tracking-[0.2em]">Recruitment</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onEnterCandidatePortal}
                style={{ borderColor: "var(--text-color)", color: "var(--text-color)" }}
                className="font-mono text-xs uppercase tracking-wider font-bold border hover:scale-105 transition-transform duration-300 px-5 py-2.5 rounded-full cursor-pointer hidden md:block opacity-60 hover:opacity-100"
              >
                Candidate Arena
              </button>
              <button
                onClick={onEnter}
                style={{ backgroundColor: "var(--text-color)", color: "var(--bg-color)" }}
                className="font-mono text-xs uppercase tracking-wider font-bold hover:scale-105 transition-transform duration-300 px-6 py-3 rounded-full cursor-pointer shadow-2xl hidden sm:block"
              >
                Launch Platform
              </button>
            </div>
          </div>
        </header>

        {/* ── HERO ── */}
        <main
          className="w-full px-6 md:px-16 pt-20 pb-28 min-h-screen flex items-center z-10 flex-none"
          id="landing-main"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-center">
            {/* Left */}
            <div className="lg:col-span-6 space-y-8">
              <div className="inline-flex items-center space-x-2 bg-current text-(--bg-color) px-3 py-1.5 rounded-full text-[10px] uppercase tracking-widest font-mono">
                <Sparkles className="w-3 h-3" />
                <span>AI-Powered Recruitment Shield</span>
              </div>

              <h1
                ref={headingRef}
                className="font-display font-bold tracking-tighter leading-[0.88] uppercase"
                style={{ fontSize: "clamp(3.5rem, 8vw, 7rem)" }}
              >
                Detect <br />
                <span className="opacity-35 italic">Technical</span><br />
                Fraud.
              </h1>

              <p ref={subRef} className="text-lg md:text-xl max-w-lg font-mono opacity-65 leading-relaxed font-light">
                Safeguard your engineering pipeline. AegisAI audits timeline integrity, semantic project validation,
                and checks live GitHub activities — all in under 15 seconds.
              </p>

              {/* KPI metrics */}
              <div ref={metricsRef} className="grid grid-cols-3 gap-6 pt-6 border-t border-black/10 dark:border-white/10 max-w-lg">
                <div>
                  <span className="block text-4xl md:text-5xl font-display font-bold">100%</span>
                  <span className="text-[9px] opacity-50 uppercase tracking-widest font-mono mt-1 block">Timeline Audit</span>
                </div>
                <div>
                  <span className="block text-4xl md:text-5xl font-display font-bold italic opacity-70">&lt; 15s</span>
                  <span className="text-[9px] opacity-50 uppercase tracking-widest font-mono mt-1 block">Audit Duration</span>
                </div>
                <div>
                  <span className="block text-4xl md:text-5xl font-display font-bold">Zero</span>
                  <span className="text-[9px] opacity-50 uppercase tracking-widest font-mono mt-1 block">Assumptions</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div ref={btnsRef} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <button
                  id="landing-btn-workspace"
                  onClick={onEnter}
                  style={{ backgroundColor: "var(--text-color)", color: "var(--bg-color)" }}
                  className="font-mono text-sm uppercase tracking-widest font-bold hover:scale-105 transition-all duration-300 px-10 py-5 rounded-full flex items-center justify-center space-x-3 cursor-pointer group"
                >
                  <span>Workspace</span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" />
                </button>
                <button
                  id="landing-btn-arena"
                  onClick={onEnterCandidatePortal}
                  style={{ borderColor: "var(--text-color)", color: "var(--text-color)" }}
                  className="font-mono text-sm uppercase tracking-widest font-bold border opacity-70 hover:opacity-100 hover:scale-105 transition-all duration-300 px-10 py-5 rounded-full flex items-center justify-center space-x-3 cursor-pointer group"
                >
                  <span>Arena</span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" />
                </button>
              </div>

              {/* Trust indicators */}
              <div className="flex items-center gap-6 pt-2 opacity-50">
                {[
                  { icon: Lock, label: "SOC 2 Ready" },
                  { icon: Globe, label: "GDPR Compliant" },
                  { icon: Star, label: "4.9/5 Rating" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-mono uppercase tracking-wider">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: 3D Shield — LARGE */}
            <div
              className="lg:col-span-6 relative flex justify-center items-center"
              style={{ animation: "float 5s ease-in-out infinite" }}
            >
              <HolographicShield />
            </div>
          </div>
        </main>

        {/* ── STATS TICKER ── */}
        <StatsTicker />

        {/* ── FEATURES ── */}
        <section
          className="border-t border-black/10 dark:border-white/10 backdrop-blur-xl py-28 px-6 z-10 relative"
          style={{ backgroundColor: "var(--nav-bg)" }}
          id="landing-features"
        >
          <div className="w-full px-6 md:px-16 max-w-7xl mx-auto">
            <div className="flex flex-col items-center mb-20">
              <div
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-[10px] uppercase tracking-widest mb-6"
                style={{ background: "var(--accent-soft)", color: "var(--accent-color)", border: "1px solid var(--tag-border)" }}
              >
                <Zap className="w-3 h-3" />
                Core Capabilities
              </div>
              <h2 className="text-center font-display text-4xl md:text-5xl font-bold tracking-tighter uppercase mb-4">
                Engineered For <span className="opacity-40 italic">Modern</span> Recruitment
              </h2>
              <p className="text-center font-mono opacity-50 max-w-xl text-sm leading-relaxed">
                Four intelligent detection engines working in parallel to deliver a comprehensive trust verdict on every candidate.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { Icon: AlertTriangle, title: "Timeline", desc: "Cross-checks experience histories against actual software release dates to catch impossible claims.", color: "#f59e0b" },
                { Icon: GitBranch, title: "GitHub", desc: "Queries public profiles to audit account creation date, contribution authenticity and commit authorship.", color: "#34d399" },
                { Icon: Cpu, title: "Semantic", desc: "Verifies if projects actually demonstrate claimed keywords using advanced NLP similarity models.", color: "#818cf8" },
                { Icon: Award, title: "Trust Score", desc: "Computes a custom 0–100 composite score with explicit, transparent written reasoning for every flag.", color: "#f87171" },
              ].map(({ Icon, title, desc, color }) => (
                <div key={title} className="glass-card p-8 rounded-3xl flex flex-col space-y-6 group cursor-default">
                  <div
                    className="p-4 rounded-2xl w-fit shadow-lg transition-all duration-300 group-hover:scale-110"
                    style={{ background: color + "22", border: `1px solid ${color}44` }}
                  >
                    <Icon className="w-7 h-7" style={{ color }} />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-bold uppercase tracking-tight mb-3">{title}</h3>
                    <p className="text-xs font-mono opacity-60 leading-relaxed">{desc}</p>
                  </div>
                  <div
                    className="mt-auto inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color }}
                  >
                    Learn more <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ── */}
        <section className="py-28 px-6 z-10 relative" id="landing-how">
          <div className="w-full px-6 md:px-16 max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
              {/* Left: steps */}
              <div>
                <div
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-[10px] uppercase tracking-widest mb-8"
                  style={{ background: "var(--accent-soft)", color: "var(--accent-color)", border: "1px solid var(--tag-border)" }}
                >
                  <Eye className="w-3 h-3" />
                  How It Works
                </div>
                <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tighter uppercase mb-12">
                  From Resume<br /><span className="opacity-35 italic">To Verdict.</span>
                </h2>
                <div className="space-y-10">
                  <HowItWorksStep num="01" icon={Shield} title="Upload Resume"
                    desc="Drop a PDF or paste raw text. AegisAI extracts all structured data including skills, timelines, GitHub links, and project claims in seconds." />
                  <HowItWorksStep num="02" icon={Cpu} title="AI Cross-Validation"
                    desc="Our four detection engines run in parallel — checking GitHub activity, verifying software release dates, and semantically analyzing project descriptions." />
                  <HowItWorksStep num="03" icon={BarChart3} title="Trust Score Computed"
                    desc="A composite 0–100 AegisScore is generated along with explicit written flags, verified strengths, and a final hiring recommendation." />
                  <HowItWorksStep num="04" icon={CheckCircle} title="Hire with Confidence"
                    desc="Review the full evidence graph, adaptive screening questions, and pathway recommendations — all in one clean dashboard." />
                </div>
              </div>
              {/* Right: mock score card */}
              <div
                className="glass-card p-10 rounded-3xl"
                style={{ border: "1px solid var(--card-border)" }}
              >
                <div className="flex items-center justify-between mb-8">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-50">Live Audit Preview</span>
                  <span
                    className="font-mono text-[10px] uppercase tracking-widest px-3 py-1 rounded-full"
                    style={{ background: "rgba(52,211,153,0.1)", color: "#34d399", border: "1px solid rgba(52,211,153,0.3)" }}
                  >
                    ● Processing
                  </span>
                </div>
                {/* score ring */}
                <div className="flex flex-col items-center py-6">
                  <div
                    style={{
                      width: "140px", height: "140px", borderRadius: "50%",
                      background: "conic-gradient(#6366f1 0% 88%, rgba(99,102,241,0.1) 88% 100%)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      boxShadow: "0 0 40px rgba(99,102,241,0.3)",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        width: "110px", height: "110px", borderRadius: "50%",
                        background: "var(--card-bg-solid)",
                        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                      }}
                    >
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "36px", color: "var(--text-color)" }}>88</span>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: "9px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>AegisScore</span>
                    </div>
                  </div>
                </div>
                {/* sub-scores */}
                <div className="space-y-3 mt-4">
                  {[
                    { label: "Timeline Integrity", val: 92, color: "#34d399" },
                    { label: "GitHub Authenticity", val: 85, color: "#818cf8" },
                    { label: "Skills Consistency", val: 88, color: "#60a5fa" },
                    { label: "Identity Verification", val: 78, color: "#f59e0b" },
                  ].map(({ label, val, color }) => (
                    <div key={label}>
                      <div className="flex justify-between mb-1">
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color, fontWeight: 700 }}>{val}</span>
                      </div>
                      <div style={{ height: "4px", borderRadius: "99px", background: "var(--card-border)" }}>
                        <div style={{ height: "100%", borderRadius: "99px", background: color, width: `${val}%`, transition: "width 1s ease" }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div
                  className="mt-6 p-3 rounded-xl"
                  style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)" }}
                >
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "#f87171", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    ⚠ 1 Flag: LinkedIn experience claimed React 2018 — library released 2013. Low risk.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── METRICS BAND ── */}
        <section
          style={{ background: "linear-gradient(135deg, var(--accent-color) 0%, #7c3aed 100%)", padding: "80px 24px" }}
          id="landing-metrics"
        >
          <div className="max-w-7xl mx-auto px-6 md:px-16">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { val: "12K+", label: "Resumes Audited", icon: Users },
                { val: "97.3%", label: "Detection Accuracy", icon: TrendingUp },
                { val: "< 15s", label: "Audit Duration", icon: Zap },
                { val: "4,200+", label: "Companies Trust Us", icon: Globe },
              ].map(({ val, label, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center gap-3">
                  <Icon className="w-7 h-7 opacity-70" style={{ color: "#fff" }} />
                  <span style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2rem,5vw,3.5rem)", fontWeight: 900, color: "#fff", lineHeight: 1 }}>{val}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "rgba(255,255,255,0.65)", textTransform: "uppercase", letterSpacing: "0.15em" }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── TESTIMONIALS ── */}
        <section className="py-28 px-6 z-10 relative" id="landing-testimonials">
          <div className="max-w-7xl mx-auto px-6 md:px-16">
            <div className="flex flex-col items-center mb-16">
              <div
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-[10px] uppercase tracking-widest mb-6"
                style={{ background: "var(--accent-soft)", color: "var(--accent-color)", border: "1px solid var(--tag-border)" }}
              >
                <Star className="w-3 h-3" />
                Testimonials
              </div>
              <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tighter uppercase text-center">
                Trusted By <span className="opacity-35 italic">Recruiters</span><br />Worldwide.
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote: "AegisAI caught a candidate who claimed 3 years of experience in a framework that hadn't existed for 3 years yet. Game changer.",
                  author: "Sarah Chen",
                  role: "Head of Engineering, TechCorp",
                  stars: 5,
                },
                {
                  quote: "We've reduced our technical interview-to-hire ratio by 40%. AegisAI screens out fraud before it ever reaches our engineers.",
                  author: "Marcus Williams",
                  role: "CTO, StartupXYZ",
                  stars: 5,
                },
                {
                  quote: "The GitHub authenticity check alone saved us from hiring someone whose entire portfolio was AI-generated over a weekend.",
                  author: "Priya Sharma",
                  role: "Lead Recruiter, FinanceAI",
                  stars: 5,
                },
              ].map(({ quote, author, role, stars }) => (
                <div key={author} className="glass-card p-8 rounded-3xl flex flex-col gap-6">
                  <div className="flex gap-1">
                    {Array.from({ length: stars }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" style={{ color: "#f59e0b" }} />
                    ))}
                  </div>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text-color)", opacity: 0.8, lineHeight: 1.8, margin: 0 }}>
                    "{quote}"
                  </p>
                  <div className="mt-auto border-t pt-4" style={{ borderColor: "var(--card-border)" }}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "14px", color: "var(--text-color)", display: "block" }}>{author}</span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{role}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA FINAL ── */}
        <section
          className="py-28 px-6 z-10 relative border-t border-black/10 dark:border-white/10"
          style={{ backgroundColor: "var(--nav-bg)" }}
          id="landing-cta"
        >
          <div className="max-w-4xl mx-auto px-6 md:px-16 text-center flex flex-col items-center gap-10">
            <div
              className="p-6 rounded-3xl"
              style={{ background: "var(--accent-soft)", border: "1px solid var(--tag-border)" }}
            >
              <Shield className="w-14 h-14" style={{ color: "var(--accent-color)" }} />
            </div>
            <h2 className="font-display font-bold tracking-tighter uppercase leading-[0.9]" style={{ fontSize: "clamp(2.5rem,6vw,5rem)" }}>
              Start Protecting<br /><span className="opacity-35 italic">Your Pipeline.</span>
            </h2>
            <p className="font-mono opacity-60 max-w-lg text-base leading-relaxed">
              Join thousands of companies using AegisAI to build trustworthy engineering teams. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
              <button
                onClick={onEnter}
                style={{ backgroundColor: "var(--text-color)", color: "var(--bg-color)" }}
                className="font-mono text-sm uppercase tracking-widest font-bold hover:scale-105 transition-all duration-300 px-12 py-6 rounded-full flex items-center justify-center gap-3 cursor-pointer group"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" />
              </button>
              <button
                onClick={onEnterCandidatePortal}
                style={{ borderColor: "var(--text-color)", color: "var(--text-color)" }}
                className="font-mono text-sm uppercase tracking-widest font-bold border opacity-70 hover:opacity-100 hover:scale-105 transition-all duration-300 px-12 py-6 rounded-full flex items-center justify-center gap-3 cursor-pointer group"
              >
                <span>Candidate Arena</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer
          className="border-t px-6 py-8"
          style={{ borderColor: "var(--card-border)", backgroundColor: "var(--bg-color)" }}
        >
          <div className="max-w-7xl mx-auto px-6 md:px-16 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-current text-(--bg-color) p-1.5 rounded-lg">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-sm uppercase tracking-tight">
                Aegis<span className="opacity-40">AI</span>
              </span>
            </div>
            <span className="font-mono text-[10px] opacity-40 uppercase tracking-wider">
              © 2025 AegisAI Recruitment Shield. All rights reserved.
            </span>
            <div className="flex items-center gap-4 opacity-40">
              {["Privacy", "Terms", "Security"].map((link) => (
                <span key={link} className="font-mono text-[10px] uppercase tracking-wider cursor-pointer hover:opacity-100 transition-opacity">
                  {link}
                </span>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
