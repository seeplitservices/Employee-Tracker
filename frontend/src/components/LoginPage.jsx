import React, { useState } from 'react';
import { Lock, User, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import CompanyLogo from './CompanyLogo';
import { useAuth } from '../context/AuthContext';
import { isDemoMode } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1F3A] via-[#0F294A] to-[#163A66] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
        <div className="px-8 pt-8 pb-6 bg-slate-50 border-b border-slate-200">
          <CompanyLogo />
          <h2 className="mt-5 text-xl font-bold text-[#0F294A]">
            Daily Work Tracking System
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your employee username and password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. emp.project1"
                autoComplete="username"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>

          {isDemoMode() && (
            <div className="pt-3 border-t border-slate-200 text-xs text-slate-500 space-y-1">
              <div className="font-semibold text-slate-700">Demo Mode Starter Logins:</div>
              <div>MD: <code>md</code> / <code>Md@12345</code> • PD: <code>pd</code> / <code>Pd@12345</code></div>
              <div>Dept Head: <code>project.head</code> / <code>Head@123</code></div>
              <div>Employee: <code>emp.project1</code> / <code>Emp@1234</code> • Admin: <code>admin</code> / <code>Admin@123</code></div>
            </div>
          )}
        </form>
      </div>

      <p className="mt-6 text-xs text-blue-200/80 text-center">
        &copy; {new Date().getFullYear()} Saravanan Electricals &amp; Engineering Pvt. Ltd. All rights reserved.
      </p>
    </div>
  );
}
