import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Mail, Lock, Eye, EyeOff, Loader2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://client-management-system-api.onrender.com/api').replace(/\/api\/?$/, '');

export default function Login() {
  const { login, verifyOtp, loading, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@demo.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPw, setShowPw] = useState(false);
  const [brand, setBrand] = useState({ company_name: 'Nexus CRM', company_logo: null });

  // Set once login() reports requiresOtp â€” switches the form to the OTP step.
  const [otpUserId, setOtpUserId] = useState(null);
  const [otpCode, setOtpCode] = useState('');

  useEffect(() => {
    api.get('/settings/public').then(({ data }) => setBrand(data.data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(email, password);
    if (result.ok && result.requiresOtp) setOtpUserId(result.userId);
    else if (result.ok) navigate('/');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const ok = await verifyOtp(otpUserId, otpCode);
    if (ok) navigate('/');
  };

  const demoLogins = [
    { role: 'Admin', email: 'admin@demo.com', password: 'Admin@123' },
    { role: 'Manager', email: 'manager@demo.com', password: 'Manager@123' },
    { role: 'Sales Executive', email: 'sales@demo.com', password: 'Sales@123' },
  ];

  const companyName = brand.company_name || 'Nexus CRM';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-accent-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 rounded-3xl overflow-hidden shadow-2xl">
        {/* Left brand panel */}
        <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-primary-600 to-accent-700 p-10 text-white">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur overflow-hidden">
              {brand.company_logo ? (
                <img src={`${API_ORIGIN}${brand.company_logo}`} alt={companyName} className="w-full h-full object-cover" />
              ) : (
                <Rocket size={20} />
              )}
            </div>
            <span className="text-xl font-bold">{companyName}</span>
          </div>
          <div>
            <h2 className="text-3xl font-bold leading-tight mb-3">Manage every client relationship in one place.</h2>
            <p className="text-white/80 text-sm">Leads, deals, invoices, tasks and support â€” a complete CRM running on your own local stack.</p>
          </div>
          <p className="text-xs text-white/60">Â© {new Date().getFullYear()} {companyName}. All rights reserved.</p>
        </div>

        {/* Right form panel */}
        <div className="bg-white dark:bg-slate-900 p-8 sm:p-10">
          {!otpUserId ? (
            <>
              <h2 className="text-2xl font-bold mb-1">Welcome back</h2>
              <p className="text-sm text-slate-500 mb-6">Sign in to your CRM dashboard.</p>

              {error && (
                <div className="mb-4 text-sm bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 px-4 py-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Email Address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-9" placeholder="you@company.com" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between">
                    <label className="label">Password</label>
                    <button type="button" onClick={() => alert('Local install: ask an Admin to reset your password (Employees page) or update it in the database.')} className="text-xs text-primary-600 hover:underline">Forgot password?</button>
                  </div>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type={showPw ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="input pl-9 pr-9" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" />
                    <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : 'Sign In'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-400 mb-2 uppercase tracking-wide font-medium">Demo credentials</p>
                <div className="space-y-1.5">
                  {demoLogins.map((d) => (
                    <button
                      key={d.email}
                      onClick={() => { setEmail(d.email); setPassword(d.password); }}
                      className="w-full text-left text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex justify-between"
                    >
                      <span className="font-medium text-slate-600 dark:text-slate-300">{d.role}</span>
                      <span className="text-slate-400">{d.email} / {d.password}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <button onClick={() => setOtpUserId(null)} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 mb-4">
                <ArrowLeft size={14} /> Back to login
              </button>
              <div className="w-12 h-12 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center mb-4">
                <ShieldCheck size={22} className="text-primary-600" />
              </div>
              <h2 className="text-2xl font-bold mb-1">Verify it's you</h2>
              <p className="text-sm text-slate-500 mb-6">
                A one-time 6-digit code was sent to your email. If SMTP isn't configured, check the backend terminal's console output for the code.
              </p>

              {error && (
                <div className="mb-4 text-sm bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 px-4 py-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="label">6-Digit Code</label>
                  <input
                    required maxLength={6} inputMode="numeric" autoFocus
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="input text-center text-2xl font-bold tracking-[0.5em]"
                    placeholder="------"
                  />
                </div>
                <button type="submit" disabled={loading || otpCode.length !== 6} className="btn-primary w-full py-2.5">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : 'Verify & Sign In'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

