import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  FileText,
  HeartHandshake,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  Shield,
  Users,
  Video,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { AdminModule, canAccessAdminModule } from '../../utils/validation.ts';

const NAV_ITEMS: { to: string; label: string; module: AdminModule; icon: React.ComponentType<any>; end?: boolean }[] = [
  { to: '/admin', label: 'Overview', module: 'overview', icon: LayoutDashboard, end: true },
  { to: '/admin/pages', label: 'Pages', module: 'pages', icon: FileText },
  { to: '/admin/sermons', label: 'Sermons', module: 'sermons', icon: Video },
  { to: '/admin/events', label: 'Events', module: 'events', icon: Calendar },
  { to: '/admin/ministries', label: 'Ministries', module: 'ministries', icon: Users },
  { to: '/admin/devotionals', label: 'Devotionals', module: 'devotionals', icon: BookOpen },
  { to: '/admin/prayer-requests', label: 'Prayer Requests', module: 'prayer_requests', icon: HeartHandshake },
  { to: '/admin/contact-messages', label: 'Messages', module: 'contact_messages', icon: MessageSquareText },
  { to: '/admin/media', label: 'Media Library', module: 'media', icon: ImageIcon },
  { to: '/admin/settings', label: 'Website Settings', module: 'settings', icon: Settings },
  { to: '/admin/users', label: 'Users & Roles', module: 'users', icon: Shield },
];

export function AdminLayout() {
  const {
    user,
    profile,
    loading,
    isConfigured,
    authError,
    signInWithGoogle,
    signInWithEmail,
    signOut,
  } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || submitting) return;
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-sm text-[#64748B]">Verifying administrator session...</div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#C8A45D] tracking-wide">
              E.C.I St. Matthew's Church
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
              Church Admin Portal
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Sign in with your authorized Supabase account to manage bilingual pages, sermons,
              events, devotionals, media, and confidential prayer requests.
            </p>
          </div>

          {!isConfigured && (
            <div
              role="alert"
              className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900"
            >
              Supabase Auth is not configured yet. Add{' '}
              <span className="font-mono font-semibold">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</span> (plus{' '}
              <span className="font-mono font-semibold">SUPABASE_URL</span> and{' '}
              <span className="font-mono font-semibold">SUPABASE_ANON_KEY</span>) in your
              environment variables.
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleEmailSignIn} className="space-y-3">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#334155] mb-1">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ecikvkkuppam@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#17365D]/30"
              />
            </div>
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#17365D]/30"
              />
            </div>
            <button
              type="submit"
              disabled={!isConfigured || submitting}
              className="w-full py-3 px-4 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] transition-colors min-h-[44px] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign in with Email'}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E2E8F0]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-[#94A3B8]">or</span>
            </div>
          </div>

          <button
            type="button"
            disabled={!isConfigured}
            onClick={() => void signInWithGoogle('/admin')}
            className="w-full py-2.5 px-4 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] text-sm font-semibold hover:bg-[#F8FAFC] transition-colors min-h-[44px] disabled:opacity-50 cursor-pointer"
          >
            Continue with Google
          </button>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <Link to="/ta" className="hover:text-[#0F172A] hover:underline">
              ← Return to Public Site
            </Link>
            <span>Supabase Auth · RBAC</span>
          </div>
        </div>
      </div>
    );
  }

  if (profile.role === 'viewer' || !profile.isActive) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-8 space-y-5 text-center">
          <Shield className="w-10 h-10 text-[#C8A45D] mx-auto" />
          <h1 className="font-display text-xl font-semibold text-[#0F172A]">
            Staff Approval Required
          </h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Signed in as <span className="font-medium text-[#0F172A]">{profile.email}</span>. Your
            current role is <span className="font-mono text-xs">{profile.role}</span>. Please ask a
            Super Admin to assign your staff role.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/ta"
              className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#0F172A]"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const permittedNav = NAV_ITEMS.filter((item) =>
    canAccessAdminModule(profile.role, item.module)
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200">
      <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
        <div className="truncate">
          <p className="font-display text-sm font-semibold text-white truncate">
            St. Matthew's CMS
          </p>
          <p className="text-[11px] text-slate-400 capitalize truncate">
            {profile.role.replace('_', ' ')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {permittedNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#17365D] text-white'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <div className="text-xs text-slate-400 truncate">{profile.email}</div>
        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E2E8F0]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#0F172A] min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#64748B]">
              E.C.I St. Matthew's Church · Admin Dashboard
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/ta"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <span>Public Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
