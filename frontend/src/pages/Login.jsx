import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, ArrowRight, User, Lock } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { appleSpring } from '../utils/motion';

const InputField = ({ icon: Icon, type, placeholder, value, onChange, rightElement }) => (
  <div className="relative">
    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
      <Icon size={16} />
    </div>
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      required
      className="w-full pl-10 pr-10 py-3 rounded-xl border border-white/15 bg-white/95 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/80 focus:bg-white transition"
    />
    {rightElement && (
      <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightElement}</div>
    )}
  </div>
);

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({
    username: '', email: '', password: '', companyName: '', role: 'admin',
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.username, form.password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const eyeBtn = (
    <button
      type="button"
      onClick={() => setShowPass((v) => !v)}
      aria-label={showPass ? 'Hide password' : 'Show password'}
      className="text-slate-400 hover:text-slate-700 p-1 rounded-lg apple-press"
    >
      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#0B0C10] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Calm ambient lighting */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 20%, rgba(141, 198, 63, 0.16), transparent 42%), radial-gradient(circle at 82% 80%, rgba(30, 136, 229, 0.16), transparent 44%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={appleSpring}
        className="w-full max-w-[410px] relative z-10"
      >
        <div className="text-center mb-7">
          <BrandLogo className="h-[4.25rem] w-auto max-w-[360px] mx-auto mb-3.5" />
          <p className="text-slate-400 text-[13.5px] font-medium">
            Work, chat, and delivery — in one place
          </p>
        </div>

        {/* Frosted glass card with bright top-edge highlight */}
        <div className="bg-white/[0.08] backdrop-blur-2xl border border-white/[0.15] rounded-[26px] shadow-[0_24px_64px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] p-7 sm:p-8">
          <h1 className="text-center text-white text-[19px] font-semibold apple-heading mb-6">
            Sign in to Supporticon
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300/90 mb-1.5 uppercase apple-label">
                Username
              </label>
              <InputField
                icon={User}
                type="text"
                placeholder="Enter your username"
                value={form.username}
                onChange={set('username')}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300/90 mb-1.5 uppercase apple-label">
                Password
              </label>
              <InputField
                icon={Lock}
                type={showPass ? 'text' : 'password'}
                placeholder="Enter your password"
                value={form.password}
                onChange={set('password')}
                rightElement={eyeBtn}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-green hover:bg-brand-greenDark text-brand-ink font-semibold py-3 rounded-xl flex items-center justify-center gap-2 apple-press shadow-[0_8px_24px_rgba(141,198,63,0.25)] disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-brand-ink/30 border-t-brand-ink rounded-full animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="text-[12px] text-slate-400/90 text-center mt-5 leading-relaxed">
            This workspace is for Supporticon only. Ask your admin to create your account.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
