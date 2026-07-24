import React, { useState, useEffect, useRef } from 'react';
import { Shield, Lock, User, AlertCircle, Github, Linkedin, Phone, Calendar, GraduationCap, Briefcase, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import gsap from 'gsap';

const EDUCATION_OPTIONS = [
  'High School / 12th',
  'Diploma',
  'BCA',
  'B.Sc (Computer Science)',
  'B.Sc (IT)',
  'B.Tech / B.E.',
  'BBA',
  'B.Com',
  'B.A.',
  'MCA',
  'M.Sc (Computer Science)',
  'M.Tech / M.E.',
  'MBA',
  'M.Com',
  'M.A.',
  'Ph.D.',
  'Other',
];

const EXPERIENCE_OPTIONS = [
  'No Experience (Fresher)',
  '6 Months',
  '1 Year',
  '2 Years',
  '3 Years',
  '4 Years',
  '5 Years',
  '6+ Years',
  '10+ Years',
];

function calculateAge(dob: string): number {
  if (!dob) return 0;
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

const inputStyle: React.CSSProperties = {
  backgroundColor: 'var(--card-bg)',
  border: '1px solid var(--card-border)',
  color: 'var(--text-color)',
};
const inputCls = 'w-full text-sm rounded-2xl block px-4 py-3.5 outline-none transition-all focus:ring-2 focus:ring-current/20 font-mono';
const labelCls = 'block font-mono text-[10px] uppercase tracking-[0.2em] opacity-60 mb-1.5';

export default function LoginView({ onLoginSuccess, onBack }: { onLoginSuccess: () => void, onBack?: () => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<'recruiter' | 'candidate'>('candidate');

  // Shared
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Register only
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [education, setEducation] = useState('');
  const [passingYear, setPassingYear] = useState('');
  const [experience, setExperience] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const age = dob ? calculateAge(dob) : 0;

  const { login } = useAuth();
  const leftRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(leftRef.current, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 1.2, ease: 'power4.out' });
      gsap.fromTo(formRef.current, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 1.2, ease: 'power4.out', delay: 0.15 });
    });
    return () => ctx.revert();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isRegister) {
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter.');
        return;
      }
      if (role === 'candidate' && age < 16) {
        setError('You must be at least 16 years old to register.');
        return;
      }
    }

    setIsLoading(true);
    try {
      if (isRegister) {
        const payload: any = {
          email,
          password,
          full_name: fullName,
          role: role,
        };
        
        if (role === 'candidate') {
          Object.assign(payload, {
            dob,
            age: age ? Number(age) : null,
            education,
            passing_year: passingYear,
            experience,
            phone,
            github_url: githubUrl,
            linkedin_url: linkedinUrl,
          });
        }
        const regRes = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!regRes.ok) {
          const errData = await regRes.json().catch(() => ({}));
          throw new Error(errData.detail || 'Registration failed.');
        }

        setSuccessMsg('Account created! Logging you in...');
      }

      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const response = await fetch('/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      });

      if (!response.ok) throw new Error('Invalid credentials. Please try again.');

      const data = await response.json();
      await login(data.access_token);
      onLoginSuccess();
    } catch (err: any) {
      setError(err.message || (isRegister ? 'Registration failed.' : 'Login failed.'));
    } finally {
      setIsLoading(false);
    }
  };

  const currentYear = new Date().getFullYear();
  const passingYears = Array.from({ length: 40 }, (_, i) => currentYear + 5 - i);

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}>

      {/* Left Panel */}
      <div
        ref={leftRef}
        className="hidden lg:flex lg:w-1/2 flex-col justify-center gap-32 p-16 border-r"
        style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--bg-color)' }}
      >
        <div className="flex items-center gap-4">
          <div style={{ background: 'linear-gradient(135deg, var(--accent-color), #a78bfa)', color: '#fff' }} className="p-2.5 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-lg uppercase tracking-tight">AegisAI</span>
            <span className="block text-[9px] font-mono uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>Recruitment Integrity</span>
          </div>
        </div>

        <div className="space-y-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] opacity-40">// System Access</p>
          <h1 className="font-display text-7xl xl:text-8xl font-bold leading-[0.85] uppercase tracking-tighter">
            {role === 'recruiter' ? 'Recruiter' : 'Candidate'}<br/>
            <span className="opacity-30 italic">Command</span><br/>
            Hub.
          </h1>
          <p className="font-mono text-sm opacity-60 max-w-sm leading-relaxed">
            {role === 'recruiter' 
              ? 'AI-powered candidate intelligence. Timeline audits, code verification, fraud detection — all in one place.'
              : 'Secure candidate assessment portal. Complete tests, verify your credentials, and track your progress.'}
          </p>
        </div>

        <div className="flex items-center gap-6 font-mono text-[10px] uppercase tracking-widest opacity-40">
          <span>v2.0.0</span>
          <span>·</span>
          <span>Secure Connection</span>
          <span>·</span>
          <span>AES-256</span>
        </div>
      </div>

      {/* Right Panel */}
      <div
        ref={formRef}
        className="w-full lg:w-1/2 flex flex-col justify-center px-8 md:px-16 xl:px-20 py-10 overflow-y-auto"
        style={{ backgroundColor: 'var(--bg-color)' }}
      >
        {/* Mobile Logo */}
        <div className="flex items-center gap-3 mb-10 lg:hidden">
          <div style={{ backgroundColor: 'var(--text-color)', color: 'var(--bg-color)' }} className="p-2 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-xl uppercase">AegisAI</span>
        </div>

        <div className="w-full max-w-lg mx-auto">
          {onBack && (
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-xs font-mono mb-8 opacity-60 hover:opacity-100 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
          )}

          <div className="flex items-center justify-between mb-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] opacity-50">
              {isRegister ? 'New Account' : 'Restricted Access'}
            </p>
            {isRegister && (
              <div className="flex gap-2">
                <button 
                  onClick={() => setRole('recruiter')}
                  className={`text-[10px] font-mono px-2 py-1 rounded transition-colors ${role === 'recruiter' ? 'bg-indigo-500/20 text-indigo-400' : 'text-[var(--text-muted)] hover:bg-[var(--card-bg)]'}`}
                >
                  RECRUITER
                </button>
                <button 
                  onClick={() => setRole('candidate')}
                  className={`text-[10px] font-mono px-2 py-1 rounded transition-colors ${role === 'candidate' ? 'bg-indigo-500/20 text-indigo-400' : 'text-[var(--text-muted)] hover:bg-[var(--card-bg)]'}`}
                >
                  CANDIDATE
                </button>
              </div>
            )}
          </div>
          <h2 className="font-display text-4xl font-bold uppercase tracking-tight mb-8">
            {isRegister ? 'Create Account' : 'Sign In'}
          </h2>

          {error && (
            <div className="mb-6 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm font-mono"
              style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
              <AlertCircle className="w-4 h-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {successMsg && (
            <div className="mb-6 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm font-mono"
              style={{ backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e' }}>
              <Shield className="w-4 h-4 shrink-0" />
              <p>{successMsg}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ---- REGISTER ONLY FIELDS ---- */}
            {isRegister && (
              <>
                {/* Full Name */}
                <div>
                  <label className={labelCls}>Full Name *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><User className="w-4 h-4" /></div>
                    <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
                      style={inputStyle} className={`${inputCls} pl-12`} placeholder="Jane Doe" />
                  </div>
                </div>

                {role === 'candidate' && (
                  <>

                {/* Phone */}
                <div>
                  <label className={labelCls}>Phone Number *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Phone className="w-4 h-4" /></div>
                    <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)}
                      style={inputStyle} className={`${inputCls} pl-12`} placeholder="+91 9876543210"
                      pattern="[+]?[0-9\s\-]{7,15}" title="Enter a valid phone number" />
                  </div>
                </div>

                {/* DOB + Age */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Date of Birth *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Calendar className="w-4 h-4" /></div>
                      <input type="date" required value={dob} onChange={e => setDob(e.target.value)}
                        max={`${currentYear - 16}-12-31`}
                        style={inputStyle} className={`${inputCls} pl-12`} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Age (Auto)</label>
                    <input type="number" readOnly value={age || ''}
                      style={{ ...inputStyle, opacity: 0.7 }}
                      className={inputCls} placeholder="—" />
                  </div>
                </div>

                {/* Education */}
                <div>
                  <label className={labelCls}>Highest Education *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><GraduationCap className="w-4 h-4" /></div>
                    <select required value={education} onChange={e => setEducation(e.target.value)}
                      style={inputStyle} className={`${inputCls} pl-12 appearance-none cursor-pointer`}>
                      <option value="" disabled>Select Degree</option>
                      {EDUCATION_OPTIONS.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Passing Year */}
                <div>
                  <label className={labelCls}>Passing Year of Last Degree *</label>
                  <select required value={passingYear} onChange={e => setPassingYear(e.target.value)}
                    style={inputStyle} className={`${inputCls} appearance-none cursor-pointer`}>
                    <option value="" disabled>Select Year</option>
                    {passingYears.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                {/* Experience */}
                <div>
                  <label className={labelCls}>Years of Experience *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Briefcase className="w-4 h-4" /></div>
                    <select required value={experience} onChange={e => setExperience(e.target.value)}
                      style={inputStyle} className={`${inputCls} pl-12 appearance-none cursor-pointer`}>
                      <option value="" disabled>Select Experience</option>
                      {EXPERIENCE_OPTIONS.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* GitHub + LinkedIn */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>GitHub URL *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Github className="w-4 h-4" /></div>
                      <input type="url" required value={githubUrl} onChange={e => setGithubUrl(e.target.value)}
                        style={inputStyle} className={`${inputCls} pl-12`} placeholder="https://github.com/..." />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>LinkedIn URL *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Linkedin className="w-4 h-4" /></div>
                      <input type="url" required value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)}
                        style={inputStyle} className={`${inputCls} pl-12`} placeholder="https://linkedin.com/in/..." />
                    </div>
                  </div>
                </div>
                  </>
                )}
              </>
            )}

            {/* ---- SHARED FIELDS ---- */}
            {/* Email */}
            <div>
              <label className={labelCls}>Email Address *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><User className="w-4 h-4" /></div>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  style={inputStyle} className={`${inputCls} pl-12`} placeholder="name@company.com" />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className={labelCls}>Password *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Lock className="w-4 h-4" /></div>
                <input type="password" required value={password}
                  onChange={e => setPassword(e.target.value)}
                  onPaste={e => e.preventDefault()}
                  onCopy={e => e.preventDefault()}
                  style={inputStyle} className={`${inputCls} pl-12`} placeholder="••••••••"
                  minLength={8} title="Password must be at least 8 characters" />
              </div>
            </div>

            {/* Confirm Password (Register only) */}
            {isRegister && (
              <div>
                <label className={labelCls}>Confirm Password *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none opacity-40"><Lock className="w-4 h-4" /></div>
                  <input type="password" required value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    onPaste={e => e.preventDefault()}
                    onCopy={e => e.preventDefault()}
                    style={{
                      ...inputStyle,
                      borderColor: confirmPassword && confirmPassword !== password ? '#ef4444' : 'var(--card-border)',
                    }}
                    className={`${inputCls} pl-12`}
                    placeholder="••••••••"
                    minLength={8} />
                  {confirmPassword && confirmPassword !== password && (
                    <p className="text-[10px] mt-1.5 font-mono" style={{ color: '#ef4444' }}>Passwords do not match</p>
                  )}
                </div>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 px-6 rounded-2xl text-sm font-bold uppercase tracking-wider transition-all disabled:opacity-50 font-mono flex items-center justify-center gap-2 hover:scale-[0.99] active:scale-[0.97] cursor-pointer mt-2"
              style={{ backgroundColor: 'var(--text-color)', color: 'var(--bg-color)' }}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                isRegister ? 'Create Account →' : 'Authenticate →'
              )}
            </button>

            {/* Toggle */}
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => { setIsRegister(!isRegister); setError(''); setSuccessMsg(''); }}
                className="text-xs font-mono opacity-60 hover:opacity-100 transition-opacity underline cursor-pointer"
              >
                {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
              </button>
            </div>
          </form>

          <p className="mt-8 font-mono text-[10px] uppercase tracking-widest opacity-30 text-center">
            Authorized Personnel Only
          </p>
        </div>
      </div>
    </div>
  );
}
