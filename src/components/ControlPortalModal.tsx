import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  Lock,
  Plus,
  Receipt,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  AGENCY_WORKERS,
  CLIENT_AVATAR_IMAGE,
  type ControlClientLead,
  type ControlInvoice,
  type ControlProject,
  type ProjectStatus,
} from '../data/agencyData';
import { ResilientImage } from './ResilientImage';

interface ControlPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToClientPortal: () => void;
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  projects: ControlProject[];
  onAddProject: (project: ControlProject) => void;
  onCycleProjectStatus: (id: string) => void;
  onAddTeamReply: (projectId: string, author: string, message: string) => void;
  clients: ControlClientLead[];
  onApproveLead: (id: string) => void;
  invoices: ControlInvoice[];
  onToggleInvoiceStatus: (id: string) => void;
}

type ControlTab = 'overview' | 'workers' | 'clients' | 'invoices';

export function ControlPortalModal({
  isOpen,
  onClose,
  onSwitchToClientPortal,
  adminToken,
  onAdminTokenChange,
  projects,
  onAddProject,
  onCycleProjectStatus,
  onAddTeamReply,
  clients,
  onApproveLead,
  invoices,
  onToggleInvoiceStatus,
}: ControlPortalModalProps) {
  const [activeTab, setActiveTab] = useState<ControlTab>('overview');
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskClient, setTaskClient] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(AGENCY_WORKERS[0].name);
  const [taskDiscipline, setTaskDiscipline] = useState('Website Design');
  const [taskValue, setTaskValue] = useState('10000');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Admin auth state
  const [authLoading, setAuthLoading] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Change password state
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');
  const [changePwError, setChangePwError] = useState('');
  const [changePwSuccess, setChangePwSuccess] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const checkAuth = async () => {
      if (!adminToken) {
        setAuthLoading(true);
      }
      setAuthError('');
      try {
        const statusRes = await fetch('/api/admin/status');
        const statusData = (await statusRes.json()) as {
          configured?: boolean;
          envConfigured?: boolean;
        };
        if (cancelled) return;
        setAuthConfigured(Boolean(statusData.configured));
        setEnvConfigured(Boolean(statusData.envConfigured));

        if (adminToken) {
          const verifyRes = await fetch('/api/admin/verify', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (!cancelled && !verifyRes.ok) {
            onAdminTokenChange(null);
          }
        }
      } catch {
        if (!cancelled) {
          setAuthError('Unable to reach authentication server.');
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    };

    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, [isOpen, adminToken, onAdminTokenChange]);

  if (!isOpen) return null;

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Failed to set admin password.');
        if (res.status === 409) setAuthConfigured(true);
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAuthConfigured(true);
      onAdminTokenChange(data.token);
    } catch {
      setAuthError('Network error while setting password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Incorrect admin password.');
        return;
      }
      setPasswordInput('');
      onAdminTokenChange(data.token);
    } catch {
      setAuthError('Network error while unlocking portal.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLockPortal = async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Clear local memory token regardless
      }
    }
    setShowChangePassword(false);
    setPasswordInput('');
    onAdminTokenChange(null);
  };

  const handleChangePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setChangePwError('');
    setChangePwSuccess('');
    if (!currentPw) {
      setChangePwError('Enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      setChangePwError('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmNewPw) {
      setChangePwError('New passwords do not match.');
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken ?? ''}`,
        },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = (await res.json()) as { token?: string; error?: string; message?: string };
      if (!res.ok || !data.token) {
        setChangePwError(data.error ?? 'Unable to update password.');
        return;
      }
      onAdminTokenChange(data.token);
      setCurrentPw('');
      setNewPw('');
      setConfirmNewPw('');
      setChangePwSuccess('Password updated.');
    } catch {
      setChangePwError('Network error updating password.');
    }
  };

  const totalClients = 242 + clients.length;
  const activeProjectsCount = projects.filter((p) => p.status !== 'Completed').length + 9;
  const paidInvoicesSum = invoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((acc, inv) => acc + inv.amountKsh, 0);
  const totalRevenueKsh = 825000 + paidInvoicesSum;

  const handleCreateProject = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskClient.trim()) return;

    const newProject: ControlProject = {
      id: `PRJ-${100 + projects.length + 1}`,
      title: taskTitle.trim(),
      client: taskClient.trim(),
      assignee: taskAssignee,
      discipline: taskDiscipline,
      dueDate: 'Dec 28, 2026',
      valueKsh: Number(taskValue) || 10000,
      status: 'In Progress',
      progress: 25,
      milestones: [
        { label: 'Discovery & Brief', done: true },
        { label: 'Concept & Design', done: false },
        { label: 'Build & Review', done: false },
        { label: 'Final Delivery', done: false },
      ],
      updates: [
        {
          id: `u-init-${Date.now()}`,
          author: taskAssignee,
          role: 'NOVIRA Team',
          message: 'Project created and assigned to specialist.',
          time: 'Just now',
        },
      ],
    };

    onAddProject(newProject);
    setTaskTitle('');
    setTaskClient('');
    setShowNewTaskForm(false);
  };

  const getStatusClasses = (status: ProjectStatus) => {
    if (status === 'Completed') return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
    if (status === 'In Review') return 'text-[#F5D77A] bg-[#D4AF37]/15 border-[#D4AF37]/40';
    return 'text-sky-300 bg-sky-500/15 border-sky-500/30';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-[4px] p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="control-portal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-[#0D0D10] border border-[#383020] rounded-xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-8 py-4 bg-[#111114] border-b border-[#262219]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-[#D4AF37] shrink-0">
              <ResilientImage
                src={CLIENT_AVATAR_IMAGE}
                alt="Washington Ouma"
                fallbackTitle="W"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#D4AF37]" />
                <h3
                  id="control-portal-title"
                  className="font-display text-lg font-extrabold text-[#F5F2EB]"
                >
                  NOVIRA Workers &amp; Control Portal
                </h3>
              </div>
              <p className="text-xs text-[#A8A29E]">
                Admin &amp; Operations Desk · Signed in as Washington Ouma
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {adminToken && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassword((prev) => !prev);
                    setChangePwError('');
                    setChangePwSuccess('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#F5F2EB] bg-[#18181C] border border-[#2C281F] hover:border-[#D4AF37] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Password</span>
                </button>
                <button
                  type="button"
                  onClick={handleLockPortal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-300 bg-[#1B150D] border border-amber-500/35 hover:border-amber-400 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock Portal</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToClientPortal();
              }}
              className="px-3.5 py-2 text-xs font-semibold text-[#D4AF37] bg-[#1B170E] border border-[#3D331E] hover:border-[#D4AF37] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Switch to Client View
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close control portal"
              className="inline-flex items-center justify-center w-10 h-10 text-[#A8A29E] hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Security Gate when Locked */}
        {!adminToken ? (
          <div className="p-6 sm:p-10 max-w-md mx-auto">
            {authLoading ? (
              <div className="py-12 text-center text-sm text-[#A8A29E]">
                Checking portal security status...
              </div>
            ) : !authConfigured ? (
              <form onSubmit={handleSetupSubmit} noValidate className="space-y-4">
                <div className="text-center space-y-2 mb-4">
                  <div className="w-12 h-12 rounded-full bg-[#1C180E] border border-[#D4AF37]/50 text-[#D4AF37] flex items-center justify-center mx-auto">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h4 className="font-display text-xl font-extrabold text-white">
                    Set Your Admin Password
                  </h4>
                  <p className="text-xs text-[#A8A29E] leading-relaxed">
                    Protect the NOVIRA Workers &amp; Control Portal with your own password before
                    managing tasks, leads, or invoices.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="admin-setup-pw"
                    className="block text-xs font-semibold text-[#D6D1C7] mb-1"
                  >
                    Create Admin Password (min. 6 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="admin-setup-pw"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter a strong password"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#141418] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-setup-confirm"
                    className="block text-xs font-semibold text-[#D6D1C7] mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#141418] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {authError && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 disabled:opacity-60 rounded-full cursor-pointer"
                >
                  {authSubmitting ? 'Securing Portal...' : 'Save Password & Unlock'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div className="text-center space-y-2 mb-4">
                  <div className="w-12 h-12 rounded-full bg-[#1C180E] border border-[#D4AF37]/50 text-[#D4AF37] flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h4 className="font-display text-xl font-extrabold text-white">
                    Workers &amp; Control Portal Locked
                  </h4>
                  <p className="text-xs text-[#A8A29E] leading-relaxed">
                    Enter your admin password to access staff assignments, client leads, and revenue
                    controls.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="admin-login-pw"
                    className="block text-xs font-semibold text-[#D6D1C7] mb-1"
                  >
                    Admin Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-pw"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#141418] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 disabled:opacity-60 rounded-full cursor-pointer"
                >
                  {authSubmitting ? 'Verifying...' : 'Unlock Workers & Control Portal'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            {/* Change Password Drawer */}
            {showChangePassword && (
              <div className="px-5 sm:px-8 py-4 bg-[#141418] border-b border-[#2C281F]">
                {envConfigured ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D6D1C7]">
                    <span>
                      Portal password is set via <span className="font-mono text-[#D4AF37]">ADMIN_CONTROL_PASSCODE</span> in Settings → Secrets.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowChangePassword(false)}
                      className="text-[#D4AF37] underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleChangePasswordSubmit}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
                  >
                    <div>
                      <label className="block text-[11px] text-[#D6D1C7] mb-1">
                        Current Password
                      </label>
                      <input
                        type="password"
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#D6D1C7] mb-1">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#D6D1C7] mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={confirmNewPw}
                        onChange={(e) => setConfirmNewPw(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="py-1.5 px-4 text-xs font-bold text-[#080809] bg-[#D4AF37] hover:brightness-110 rounded cursor-pointer"
                    >
                      Update Password
                    </button>
                    {changePwError && (
                      <div className="sm:col-span-4 text-xs text-red-400">{changePwError}</div>
                    )}
                    {changePwSuccess && (
                      <div className="sm:col-span-4 text-xs text-emerald-400">
                        {changePwSuccess}
                      </div>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="px-5 sm:px-8 pt-4 bg-[#0B0B0D] border-b border-[#222018] flex flex-wrap gap-2">
              {[
                { id: 'overview' as const, label: 'Control Overview', icon: ShieldCheck },
                { id: 'workers' as const, label: 'Workers & Tasks', icon: FolderKanban },
                { id: 'clients' as const, label: 'Clients & Inquiries', icon: Users },
                { id: 'invoices' as const, label: 'Invoices & Revenue', icon: Receipt },
              ].map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-lg border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#D4AF37] text-[#D4AF37] bg-[#141418]'
                        : 'border-transparent text-[#A8A29E] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Main Workspace Content */}
            <div className="p-5 sm:p-8 max-h-[72vh] overflow-y-auto space-y-6">
          {/* Live KPI Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[#141418] border border-[#26231D]">
              <div className="text-xs text-[#A8A29E]">Total Clients</div>
              <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
                {totalClients}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#141418] border border-[#26231D]">
              <div className="text-xs text-[#A8A29E]">Active Projects</div>
              <div className="text-2xl font-extrabold text-[#D4AF37] tabular-nums mt-1">
                {activeProjectsCount}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#141418] border border-[#26231D]">
              <div className="text-xs text-[#A8A29E]">Collected Revenue</div>
              <div className="text-2xl font-extrabold text-emerald-400 tabular-nums mt-1">
                KSh {(totalRevenueKsh / 1000).toFixed(0)}K
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#141418] border border-[#26231D]">
              <div className="text-xs text-[#A8A29E]">Studio Staff Online</div>
              <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
                {AGENCY_WORKERS.length} Specialists
              </div>
            </div>
          </div>

          {/* TAB 1: CONTROL OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Workers Roster */}
              <div className="p-5 rounded-xl bg-[#111114] border border-[#26231D] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-base font-bold text-[#F5F2EB]">
                    NOVIRA Team Roster
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab('workers')}
                    className="text-xs font-semibold text-[#D4AF37] hover:underline cursor-pointer"
                  >
                    Manage Tasks →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {AGENCY_WORKERS.map((worker) => (
                    <div
                      key={worker.id}
                      className="p-3 rounded-lg bg-[#0B0B0D] border border-[#222018] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{worker.name}</div>
                        <div className="text-xs text-[#A8A29E]">
                          {worker.role} · {worker.specialty}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-[#D4AF37] tabular-nums">
                          {worker.activeTasks} Tasks
                        </div>
                        <div className="text-[11px] text-emerald-400">{worker.availability}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Inquiries & Operations */}
              <div className="p-5 rounded-xl bg-[#111114] border border-[#26231D] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-base font-bold text-[#F5F2EB]">
                    Incoming Client Queue
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab('clients')}
                    className="text-xs font-semibold text-[#D4AF37] hover:underline cursor-pointer"
                  >
                    View All Leads →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {clients.slice(0, 3).map((client) => (
                    <div
                      key={client.id}
                      className="p-3 rounded-lg bg-[#0B0B0D] border border-[#222018] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{client.name}</div>
                        <div className="text-xs text-[#A8A29E] truncate">
                          {client.packageName} · {client.source}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#D4AF37] whitespace-nowrap">
                        {client.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: WORKERS & TASKS */}
          {activeTab === 'workers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-display text-base font-bold text-[#F5F2EB]">
                    Project Assignments &amp; Status Control
                  </h4>
                  <p className="text-xs text-[#A8A29E]">
                    Click a project status button to advance work from In Progress → In Review →
                    Completed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewTaskForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] rounded-full cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign New Project</span>
                </button>
              </div>

              {showNewTaskForm && (
                <form
                  onSubmit={handleCreateProject}
                  className="p-4 rounded-xl bg-[#141418] border border-[#D4AF37]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[11px] text-[#D6D1C7] mb-1">Project Title</label>
                    <input
                      type="text"
                      required
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="E-commerce Redesign"
                      className="w-full px-3 py-2 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#D6D1C7] mb-1">Client Name</label>
                    <input
                      type="text"
                      required
                      value={taskClient}
                      onChange={(e) => setTaskClient(e.target.value)}
                      placeholder="Nairobi Coffee"
                      className="w-full px-3 py-2 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#D6D1C7] mb-1">Assign Worker</label>
                    <select
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                    >
                      {AGENCY_WORKERS.map((w) => (
                        <option key={w.id} value={w.name}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#D6D1C7] mb-1">Discipline &amp; KSh</label>
                    <div className="flex gap-1.5">
                      <select
                        value={taskDiscipline}
                        onChange={(e) => setTaskDiscipline(e.target.value)}
                        className="w-full px-2 py-2 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white"
                      >
                        <option>Website Design</option>
                        <option>Branding</option>
                        <option>Graphic Design</option>
                        <option>Creative Media</option>
                        <option>Digital Marketing</option>
                      </select>
                      <input
                        type="number"
                        value={taskValue}
                        onChange={(e) => setTaskValue(e.target.value)}
                        className="w-20 px-2 py-2 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white tabular-nums"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="py-2 px-4 text-xs font-bold text-[#080809] bg-[#D4AF37] hover:brightness-110 rounded cursor-pointer"
                  >
                    Create Assignment
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {projects.map((project) => {
                  const latestUpdate = project.updates[project.updates.length - 1];
                  return (
                    <div
                      key={project.id}
                      className="p-4 rounded-xl bg-[#111114] border border-[#26231D] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                            <span className="font-mono text-[#D4AF37] tabular-nums">
                              {project.id}
                            </span>
                            <span>·</span>
                            <span className="font-semibold text-white">{project.client}</span>
                            <span>·</span>
                            <span>{project.discipline}</span>
                          </div>
                          <div className="text-sm font-bold text-[#F5F2EB]">{project.title}</div>
                          <div className="text-xs text-[#A8A29E]">
                            Assigned to: <span className="text-[#E6E2D8]">{project.assignee}</span>{' '}
                            · Due {project.dueDate} ·{' '}
                            <span className="text-[#D4AF37] font-semibold tabular-nums">
                              {project.progress}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
                            KSh {project.valueKsh.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCycleProjectStatus(project.id)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md border cursor-pointer transition-colors ${getStatusClasses(
                              project.status
                            )}`}
                          >
                            {project.status}
                          </button>
                        </div>
                      </div>

                      {latestUpdate && (
                        <div className="pt-2.5 border-t border-[#222018] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="text-xs text-[#B8B3A8]">
                            <span className="font-semibold text-[#D4AF37]">
                              {latestUpdate.author} ({latestUpdate.role}):
                            </span>{' '}
                            {latestUpdate.message}{' '}
                            <span className="text-[10px] text-[#78716C]">
                              · {latestUpdate.time}
                            </span>
                          </div>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const msg = (replyDrafts[project.id] ?? '').trim();
                              if (!msg) return;
                              onAddTeamReply(project.id, project.assignee, msg);
                              setReplyDrafts((prev) => ({ ...prev, [project.id]: '' }));
                            }}
                            className="flex gap-1.5 shrink-0"
                          >
                            <input
                              type="text"
                              value={replyDrafts[project.id] ?? ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [project.id]: e.target.value,
                                }))
                              }
                              placeholder="Post update to client..."
                              className="w-44 px-2.5 py-1 text-xs bg-[#0B0B0D] border border-[#2C281F] rounded text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                            />
                            <button
                              type="submit"
                              className="px-2.5 py-1 text-xs font-bold text-[#080809] bg-[#D4AF37] rounded cursor-pointer"
                            >
                              Reply
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CLIENTS & INQUIRIES */}
          {activeTab === 'clients' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-base font-bold text-[#F5F2EB]">
                  Client Directory &amp; Live Website Inquiries
                </h4>
                <span className="text-xs text-[#A8A29E] tabular-nums">
                  {clients.length} records shown
                </span>
              </div>
              {clients.map((client) => (
                <div
                  key={client.id}
                  className="p-4 rounded-xl bg-[#111114] border border-[#26231D] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                      <span className="font-mono text-[#D4AF37]">{client.id}</span>
                      <span>·</span>
                      <span>{client.email}</span>
                      <span>·</span>
                      <span>{client.source}</span>
                    </div>
                    <div className="text-sm font-bold text-white">
                      {client.name}{' '}
                      <span className="font-normal text-[#D4AF37]">({client.packageName})</span>
                    </div>
                    <p className="text-xs text-[#B8B3A8]">{client.message}</p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-semibold text-[#E6E2D8]">{client.status}</span>
                    {client.status !== 'Active Client' && (
                      <button
                        type="button"
                        onClick={() => onApproveLead(client.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#080809] bg-[#D4AF37] hover:brightness-110 rounded-md cursor-pointer"
                      >
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>Activate Client</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 4: INVOICES & REVENUE */}
          {activeTab === 'invoices' && (
            <div className="space-y-3">
              <h4 className="font-display text-base font-bold text-[#F5F2EB]">
                Invoices &amp; Payment Control
              </h4>
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-xl bg-[#111114] border border-[#26231D] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#A8A29E]">
                      <span className="font-mono text-[#D4AF37]">#{inv.id}</span>
                      <span>·</span>
                      <span>{inv.method}</span>
                      <span>·</span>
                      <span>{inv.date}</span>
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {inv.client} — {inv.description}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-extrabold text-white tabular-nums">
                      KSh {inv.amountKsh.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleInvoiceStatus(inv.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md border cursor-pointer ${
                        inv.status === 'Paid'
                          ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
                          : 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{inv.status}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
